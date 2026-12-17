// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';
import type { GameState } from '../../src/core/types';
import { SPRITE_DATA } from '../../src/data/spriteData';
import { EMBEDDED_SPRITES } from '../../src/data/embeddedSprites';

function pngDataUri(path: string) {
  return `data:image/png;base64,${readFileSync(path).toString('base64')}`;
}

function seed(overrides: Partial<GameState>) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false, events: [], offlineReport: null, legacyOffer: null, toast: null,
    state: {
      ...base, started: true, starterId: 4, stage: 3, maxStageUnlocked: 27, partnerIndex: 0, boss: null,
      enemy: { speciesId: 74, hp: 10, maxHp: 27, shiny: false, level: 9, boss: false },
      team: [{ speciesId: 6, level: 45, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      dexCaught: [74], megaActiveStone: null, megaActiveSpeciesId: 0, megaActiveUntil: 0,
      synchronyUntil: 0, synchronyMeter: 0, badges: [], masterPoints: 0, talents: [],
      activeKeystone: null, betweenRuns: false, ...overrides,
    },
  });
}
beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: false, media: q, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
});
afterEach(() => { cleanup(); vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('grande revisão visual — feedback do Thiago', () => {
  it('sem setinha no menu direito (abas e parceiro da Equipe)', () => {
    seed({});
    const { container } = render(<App />);
    expect(container.querySelector('.tab-cursor')).toBeNull();
    expect(container.querySelector('.member-cursor')).toBeNull();
  });

  it('databox: números em linha própria dentro da placa, barra flexível', () => {
    seed({});
    const { container } = render(<App />);
    const plates = container.querySelectorAll('.hp-plate.databox');
    expect(plates.length).toBe(2);
    for (const plate of plates) {
      const numbers = plate.querySelector('.databox-content > .plate-hp-text');
      expect(numbers).not.toBeNull();
      expect(numbers?.textContent).toMatch(/\d+ \/ \d+/);
      // Números fora da linha da barra: nada compete por largura com ela.
      expect(plate.querySelector('.plate-hp-row .plate-hp-text')).toBeNull();
    }
    const css = readFileSync('src/styles/app.css', 'utf8');
    const revisao = css.slice(css.indexOf('Grande revisão visual'));
    expect(revisao).toMatch(/\.plate-hp-bar \{[^}]*flex: 1 1 auto; width: auto; min-width: 0;/s);
    expect(revisao).toMatch(/\.plate-hp-fill-img \{ width: 100cqw; \}/);
    expect(revisao).toMatch(/\.hp-plate\.databox \{ width: min\(252px, 64vw\); \}/);
  });

  it('palco limpo: plataformas reais por bioma, sem pontinhos/linhas CSS', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const revisao = css.slice(css.indexOf('Grande revisão visual'));
    expect(revisao).toMatch(/\.stage-scenery \.scenery-far,[\s\S]*?display: none;/);
    for (const theme of ['grass', 'forest', 'cave', 'water', 'city', 'gym', 'tower', 'elite']) {
      // O CSS-fonte referencia o arquivo; o Vite embute como data URI no
      // build (assetsInlineLimit), então o arquivo precisa estar versionado
      // em src/assets/ — sem ele, clone limpo gera url() não resolvida (404).
      expect(revisao).toContain(`url('../assets/battle/platform-${theme}.png')`);
      expect(existsSync(`src/assets/battle/platform-${theme}.png`)).toBe(true);
      // Igualdade de bytes, não só formato: trocar/corromper o PNG
      // versionado sem atualizar o SPRITE_DATA tem que quebrar o teste.
      expect(
        SPRITE_DATA[`sprites/battle/platform-${theme}.png`],
        `platform-${theme}.png`,
      ).toBe(pngDataUri(`src/assets/battle/platform-${theme}.png`));
    }
    expect(css).toContain("url('../assets/ui/window-frame.png')");
    expect(existsSync('src/assets/ui/window-frame.png')).toBe(true);
    const windowFrame = pngDataUri('src/assets/ui/window-frame.png');
    expect(SPRITE_DATA['sprites/ui/window-frame.png']).toBe(windowFrame);
    expect(EMBEDDED_SPRITES['ui/window-frame.png']).toBe(windowFrame);
  });

  it('Pokébola cai reta e balança (wobble), sem girar torta', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const revisao = css.slice(css.indexOf('Grande revisão visual'));
    expect(revisao).toContain('@keyframes ball-drop-wobble');
    expect(revisao).toMatch(/animation: ball-drop-wobble 1\.7s/);
    expect(revisao).not.toMatch(/rotate\(2\d\ddeg\)/);
    expect(revisao).toMatch(/transform-origin: 50% 88%;/);
  });
});
