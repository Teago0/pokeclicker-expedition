// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { rouletteUnlocked } from '../../src/core/economy';
import type { GameState } from '../../src/core/types';
import { useGameStore } from '../../src/store/gameStore';

/** Fase 4.5 — regressões do playtest e game feel. */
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
      team: [{ speciesId: 6, level: 80, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      megaActiveStone: null,
      megaActiveSpeciesId: 0,
      megaActiveUntil: 0,
      synchronyUntil: 0,
      synchronyMeter: 0,
      totalClicks: 0,
      badges: ['a', 'b', 'c', 'd'],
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

describe('Fase 4.5 — alma do v1 + limpeza do v2', () => {
  it('Poké-Roleta continua aberta e gira grátis após o Rebirth na Rota 1', () => {
    seed({
      stage: 25,
      maxStageUnlocked: 27,
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      leagueWins: 1,
      runLeagueWon: true,
      runLifetimeMoney: 2_000_000,
      roulette: { freeReadyAt: 0, extrasToday: 0, extrasDay: '' },
    });
    render(<App />);

    act(() => useGameStore.getState().rebirth());
    const reborn = useGameStore.getState().state;
    expect(reborn.stage).toBe(1);
    expect(reborn.maxStageUnlocked).toBe(1);
    expect(rouletteUnlocked(reborn)).toBe(true);

    const tab = screen.getByRole('button', { name: /Roleta/ });
    fireEvent.click(tab);
    expect(tab.getAttribute('aria-pressed')).toBe('true');
    const freeSpin = screen.getByRole('button', { name: 'Giro grátis!' });
    expect((freeSpin as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(freeSpin);
    expect(useGameStore.getState().state.roulette.freeReadyAt).toBeGreaterThan(Date.now());
  });

  it('comandos têm hierarquia semântica e Mega pronta pulsa por classe', () => {
    seed({
      keyStone: true,
      fujiClaimed: true,
      megaStones: ['charizardite-x'],
      selectedMegaStone: 'charizardite-x',
      megaMeter: 100,
      battleId: 10,
      megaUsedBattleId: -1,
    });
    render(<App />);
    expect(screen.getByRole('button', { name: /Atacar.*de dano/ }).className).toContain('command-attack');
    expect(screen.getByRole('button', { name: /Capturar/ }).className).toContain('command-capture');
    const mega = screen.getByRole('button', { name: /Mega Evoluir/ });
    expect(mega.className).toContain('command-mega');
    expect(mega.className).toContain('is-ready');
  });

  it('ataque gera dano flutuante e reação física no inimigo', () => {
    seed({});
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Atacar.*de dano/ }));
    expect(container.querySelector('.floating-number')?.textContent).toMatch(/\d/);
    expect(container.querySelector('.enemy-shake')).toBeTruthy();
  });

  it('Mega revela sem anel azul, com raios e contorno em campo/card', () => {
    seed({
      keyStone: true,
      fujiClaimed: true,
      megaStones: ['charizardite-x'],
      selectedMegaStone: 'charizardite-x',
      megaMeter: 100,
      battleId: 10,
      megaUsedBattleId: -1,
      seenMegaAnimation: true,
    });
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
    expect(container.querySelector('.mega-charge-ring')).toBeNull();
    expect(container.querySelectorAll('.mega-ray')).toHaveLength(10);
    expect(container.querySelector('.mega-reveal .mega-contour-glow')).toBeTruthy();
    act(() => vi.advanceTimersByTime(3400));
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    expect(container.querySelector('.partner-sprite.mega-contour-glow')).toBeTruthy();
    // Unslop item 2: a coluna lateral saiu; o Mega se lê no rótulo do parceiro no palco.
    expect(container.querySelector('.team-column')).toBeNull();
    expect(container.querySelector('.partner-label')?.textContent).toContain('Mega Charizard X');
  });

  it('placa da rota mostra nome e subtítulo completos sem ellipsis', () => {
    seed({ stage: 2 });
    const { container } = render(<App />);
    const card = container.querySelector('.stage-route-card');
    expect(card?.textContent).toContain('Rota 2');
    expect(card?.textContent).toContain('Floresta de Viridian — Bosque denso cheio de insetos');
  });
});
