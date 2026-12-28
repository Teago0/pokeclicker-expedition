// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import type { GameState } from '../../src/core/types';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Unslop item 2: o time aparecia 3x no desktop (coluna lateral read-only +
 * dock de troca rápida + painel Equipe). A coluna saiu; ficam o dock
 * (função única: trocar parceiro) e o TeamPanel canônico, que herdou os
 * ovos — único dado que só a coluna mostrava.
 */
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
      stage: 2,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 15, hp: 100000, maxHp: 100000, shiny: false, level: 7, boss: false },
      team: [
        { speciesId: 6, level: 42, xp: 10, shiny: true },
        { speciesId: 25, level: 40, xp: 0, shiny: false },
        { speciesId: 151, level: 45, xp: 0, shiny: true },
      ],
      slotsUnlocked: 4,
      eggs: [{ speciesId: 133, shiny: false, stepsDone: 40, stepsNeeded: 100 }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      megaActiveStone: null,
      megaActiveSpeciesId: 0,
      megaActiveUntil: 0,
      synchronyUntil: 0,
      synchronyMeter: 0,
      totalClicks: 0,
      badges: ['a', 'b', 'c', 'd'],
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

describe('Unslop item 2 — equipe sem renderização triplicada', () => {
  it('sem coluna lateral nem dock sob o palco; time só no painel Equipe', () => {
    seed({});
    const { container } = render(<App />);

    expect(container.querySelector('.team-column')).toBeNull();
    expect(container.querySelectorAll('.team-mini')).toHaveLength(0);
    // Rev34: dock de troca rápida sob o palco removido (apertava a gameplay).
    expect(container.querySelector('.party-overlay')).toBeNull();

    const cards = container.querySelectorAll('.member-card:not(.is-empty-slot)');
    expect(cards).toHaveLength(3);
    expect(cards[0].textContent).toContain('Charizard');
    // Troca de parceiro segue pelo botão Parceiro do painel.
    expect(screen.getAllByRole('button', { name: /Tornar .* o parceiro/ }).length).toBeGreaterThan(0);
  });

  it('ovos migraram da coluna para o painel Equipe com progresso acessível', () => {
    seed({});
    const { container } = render(<App />);

    const eggs = container.querySelector('.panel .egg-mini-list');
    expect(eggs).toBeTruthy();
    expect(eggs?.textContent).toContain('Ovos');
    expect(eggs?.textContent).toContain('40/100');
    expect(
      screen.getByRole('group', { name: 'Ovo, 40 de 100 passos para chocar' }),
    ).toBeTruthy();
  });

  it('sem ovos, nenhuma lista de ovos vazia aparece', () => {
    seed({ eggs: [] });
    const { container } = render(<App />);
    expect(container.querySelector('.egg-mini-list')).toBeNull();
  });
});
