// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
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

describe('rodada visual 5 — fan game', () => {
  it('databox de HP dos jogos: inimigo com capturado, parceiro com EXP no ginásio', () => {
    seed({});
    const { container } = render(<App />);
    const plates = container.querySelectorAll('.hp-plate.databox');
    expect(plates.length).toBe(2);
    expect(plates[0].textContent).toContain('Geodude');
    expect(plates[0].querySelector('.plate-caught')).not.toBeNull();
    expect(plates[0].querySelector('.plate-hp-bar.is-mid')).not.toBeNull();
    expect(plates[1].textContent).toContain('Charizard');
    expect(plates[1].querySelector('.plate-exp-bar')).not.toBeNull();
    // Sprites reais Gen III vendorizados (pret/pokeemerald), sem skew/itálico.
    // Revisão 23: databox/hp-bar embutidos no bundle (ausentes na raiz
    // publicada, davam 404 em /v2/).
    expect(plates[0].querySelector('img.databox-sprite')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    expect(plates[1].querySelector('img.databox-sprite')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    expect(plates[0].querySelector('img.plate-hp-fill-img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    const css = readFileSync('src/styles/app.css', 'utf8');
    expect(css).toMatch(/\.hp-plate\.databox \{[^}]*transform: none;/s);
  });
  it('abas angulares com ícone sprite e degrau de canto da bíblia (rev35)', () => {
    seed({});
    const { container } = render(<App />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Equipe', 'Mochila', 'Pokédex', 'Jornada', 'Menu']);
    expect(container.querySelectorAll('.angular-tab .tab-icon').length).toBe(5);
    const css = readFileSync('src/styles/app.css', 'utf8') + readFileSync('src/styles/tokens.css', 'utf8');
    expect(css).toMatch(/\.angular-tab \{[^}]*clip-path: polygon\(8px 0/s);
    expect(css).toMatch(/\.tabs \{ grid-template-columns: none; \}/);
    expect(css).toMatch(/\.bottom-nav \{[^}]*grid-auto-columns: minmax\(0, 1fr\)/s);
  });
});
