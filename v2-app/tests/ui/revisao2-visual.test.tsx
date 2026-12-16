// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';
import type { GameState } from '../../src/core/types';

function seed(overrides: Partial<GameState>) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false, events: [], offlineReport: null, legacyOffer: null, toast: null,
    state: {
      ...base, started: true, starterId: 4, stage: 0, maxStageUnlocked: 27, partnerIndex: 0, boss: null,
      enemy: { speciesId: 16, hp: 12, maxHp: 14, shiny: false, level: 5, boss: false },
      team: [{ speciesId: 4, level: 5, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      dexCaught: [], megaActiveStone: null, megaActiveSpeciesId: 0, megaActiveUntil: 0,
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

describe('revisão 2 — ")" solto e respiro no topo (feedback do Thiago)', () => {
  it('sem cursor de diálogo solto na Próxima Meta (o ")" flutuando)', () => {
    seed({});
    const { container } = render(<App />);
    expect(container.querySelector('.goal-strip')).not.toBeNull();
    expect(container.querySelector('.dialogue-cursor')).toBeNull();
    expect(container.querySelector('img[src*="arrow-cursor"]')).toBeNull();
  });

  it('respiro superior: carcaça, HUD, placas e painéis descolados do topo', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const revisao = css.slice(css.indexOf('Revisão 2'));
    expect(revisao).toMatch(/\.game-shell \{ margin-top: 24px; padding: 24px 18px 16px; gap: 18px; \}/);
    expect(revisao).toMatch(/\.hud \{ padding: 14px 18px; \}/);
    expect(revisao).toMatch(/\.enemy-plate \{ top: 24px; left: 22px; \}/);
    expect(revisao).toMatch(/\.stage-route-card \{ top: 24px; right: 22px; \}/);
    expect(revisao).toMatch(/\.panel \{ padding: 22px 20px 20px; \}/);
    // Mobile também respira, sem voltar a colar.
    expect(revisao).toMatch(/\.enemy-plate \{ top: 18px; left: 14px; \}/);
    expect(revisao).toMatch(/\.game-shell \{ margin: 14px 8px 8px; padding: 20px 12px/);
  });

  it('selo da meta fora do texto e EXP contida na placa', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const revisao = css.slice(css.indexOf('Revisão 2'));
    expect(revisao).toMatch(/\.goal-seal \{ top: -16px; right: 14px; \}/);
    expect(revisao).toMatch(/\.plate-exp-clip \{ bottom: 6px; height: 5px; \}/);
  });
});
