// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { spriteAnchorOffset, SPRITE_BOUNDS_BACK, SPRITE_BOUNDS_FRONT } from '../../src/data/spriteBounds';
import { useGameStore } from '../../src/store/gameStore';
import { SPRITE_DATA } from '../../src/data/spriteData';
import type { GameState } from '../../src/core/types';

function seed(overrides: Partial<GameState>) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 3,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      // Geodude: base do conteúdo em y=59 de 96 — o caso clássico de "voando".
      enemy: { speciesId: 74, hp: 100000, maxHp: 100000, shiny: false, level: 9, boss: false },
      team: [{ speciesId: 4, level: 12, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      megaActiveStone: null,
      megaActiveSpeciesId: 0,
      megaActiveUntil: 0,
      synchronyUntil: 0,
      synchronyMeter: 0,
      totalClicks: 0,
      badges: [],
      masterPoints: 0,
      talents: [],
      activeKeystone: null,
      betweenRuns: false,
      ...overrides,
    },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ancoragem dos sprites na plataforma', () => {
  it('bounds cobrem frente e costas de todas as formas da arena', () => {
    expect(Object.keys(SPRITE_BOUNDS_FRONT).length).toBeGreaterThanOrEqual(170);
    expect(Object.keys(SPRITE_BOUNDS_BACK).length).toBeGreaterThanOrEqual(170);
    for (const bounds of [...Object.values(SPRITE_BOUNDS_FRONT), ...Object.values(SPRITE_BOUNDS_BACK)]) {
      const [left, top, right, bottom] = bounds;
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(right).toBeGreaterThan(left);
      expect(bottom).toBeGreaterThan(top);
      expect(right).toBeLessThanOrEqual(96);
      expect(bottom).toBeLessThanOrEqual(96);
    }
  });

  it('offset desce os pés até a borda inferior e centra o conteúdo', () => {
    // Geodude frontal: [21, 35, 77, 59] → desce 37/96 da caixa, centro x=49.
    const geodude = spriteAnchorOffset(74, false);
    expect(geodude.dyPercent).toBeCloseTo(((96 - 59) / 96) * 100, 5);
    expect(geodude.dxPercent).toBeCloseTo(((48 - 49) / 96) * 100, 5);
    // Charmander de costas: [24, 30, 64, 71] → desce 25/96, centro x=44.
    const charmanderBack = spriteAnchorOffset(4, true);
    expect(charmanderBack.dyPercent).toBeCloseTo(((96 - 71) / 96) * 100, 5);
    expect(charmanderBack.dxPercent).toBeCloseTo(((48 - 44) / 96) * 100, 5);
    // Depois do offset, a base do conteúdo cai exatamente em 96 (borda).
    for (const [id, back] of [[74, false], [25, false], [6, true], [10033, false]] as const) {
      const bounds = (back ? SPRITE_BOUNDS_BACK : SPRITE_BOUNDS_FRONT)[id];
      const { dyPercent } = spriteAnchorOffset(id, back);
      expect(bounds[3] + (dyPercent / 100) * 96).toBeCloseTo(96, 5);
    }
  });

  it('arena renderiza inimigo e parceiro ancorados', () => {
    seed({});
    const { container } = render(<App />);
    const enemyAnchor = container.querySelector('.enemy-sprite .sprite-anchor');
    const partnerAnchor = container.querySelector('.partner-stand .sprite-anchor');
    expect(enemyAnchor).not.toBeNull();
    expect(partnerAnchor).not.toBeNull();
    // Arena usa GIF animado Gen V recortado no conteúdo: pés já na base
    // da caixa, deslocamento zero (o offset do PNG continua testado acima).
    expect(Number(enemyAnchor?.getAttribute('data-anchor-dy'))).toBe(0);
    expect(Number(partnerAnchor?.getAttribute('data-anchor-dy'))).toBe(0);
    // Sem fetch do GIF no jsdom, cai para o PNG embutido (sem hotlink);
    // o GIF animado em si é buscado em anim/*.txt no deploy /v2/.
    expect(enemyAnchor?.querySelector('img')?.getAttribute('src')).toBe(SPRITE_DATA['sprites/pokemon/74.png']);
    expect(partnerAnchor?.querySelector('img')?.getAttribute('src')).toBe(SPRITE_DATA['sprites/pokemon/back/4.png']);
    expect(container.querySelector('.enemy-platform')).not.toBeNull();
    expect(container.querySelector('.partner-platform')).not.toBeNull();
  });

  it('mobile: plataformas menores e sem cruzamento (geometria do CSS)', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const section = css.slice(css.indexOf('Ancoragem dos sprites na plataforma'));
    const mobile = section.slice(section.indexOf('@media (max-width: 760px)'));
    const enemyWidth = Number(/\.enemy-platform \{ width: (\d+)px/.exec(mobile)?.[1]);
    const partnerWidth = Number(/\.partner-platform \{ width: (\d+)px/.exec(mobile)?.[1]);
    expect(enemyWidth).toBeLessThanOrEqual(160);
    expect(partnerWidth).toBeLessThanOrEqual(170);
    // Palco mobile ~370px: parceiro centrado ~90px, inimigo ~258px.
    // Elipses [centro ± largura/2] não podem se intersectar.
    const partnerRight = 90 + partnerWidth / 2;
    const enemyLeft = 258 - enemyWidth / 2;
    expect(partnerRight).toBeLessThan(enemyLeft);
  });
});
