// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Lote pequeno da fila de playthrough (23/12/2026):
 * 1. Progresso/talentos pausa a batalha (timer de chefe não corre lendo).
 * 2. Botão Capturar mostra a bola do fallback, não "sem bolas" mentiroso.
 * 3. Pós-Campeão tem CTA guiado para Progresso/Rebirth.
 */
function seed(overrides: Record<string, unknown> = {}) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    uiPaused: false,
    uiPauseOwners: {},
    state: {
      ...base,
      started: true,
      stage: 1,
      maxStageUnlocked: 1,
      clearedStages: [],
      badges: ['rocha'],
      team: [{ speciesId: 25, level: 10, xp: 0, shiny: false }],
      partnerIndex: 0,
      selectedBall: 'poke-ball',
      inventory: { 'poke-ball': 15 },
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 3, boss: false },
      boss: null,
      ...overrides,
    } as typeof base,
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
  seed();
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('lote pequeno 23/12/2026', () => {
  it('abrir Progresso pausa a batalha e sair retoma', () => {
    render(<App />);
    expect(useGameStore.getState().uiPaused).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /Progresso/ }));
    expect(useGameStore.getState().uiPaused).toBe(true);
    expect(useGameStore.getState().uiPauseOwners).toHaveProperty('progresso');
    fireEvent.click(screen.getByRole('tab', { name: /Equipe/ }));
    expect(useGameStore.getState().uiPaused).toBe(false);
    expect(useGameStore.getState().uiPauseOwners).not.toHaveProperty('progresso');
  });

  it('selecionada zerada com Great em estoque: botão mostra o fallback e lança Great', () => {
    seed({ inventory: { 'poke-ball': 0, 'great-ball': 3 } });
    render(<App />);
    const button = screen.getByRole('button', { name: /Capturar com Great Ball, 3 no estoque/ });
    expect(button.textContent).toContain('zerada — fallback');
    expect(button.textContent).not.toContain('sem bolas');
    fireEvent.click(button);
    expect(useGameStore.getState().state.inventory['great-ball']).toBe(2);
  });

  it('sem nenhuma bola comum (só Master): botão diz sem bolas comuns', () => {
    seed({ inventory: { 'poke-ball': 0, 'master-ball': 1 } });
    render(<App />);
    const button = screen.getByRole('button', { name: /Capturar/ });
    expect(button.textContent).toContain('sem bolas comuns');
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });

  it('pós-Campeão: CTA leva ao Progresso/Rebirth', () => {
    seed({
      stage: 25,
      maxStageUnlocked: 27,
      clearedStages: [25],
      badges: ['rocha', 'cascata', 'trovao', 'arco-iris', 'alma', 'pantano', 'vulcao', 'terra'],
      leagueWins: 1,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Liga vencida! Progresso: talentos e Rebirth/ }));
    expect(useGameStore.getState().uiPauseOwners).toHaveProperty('progresso');
  });
});
