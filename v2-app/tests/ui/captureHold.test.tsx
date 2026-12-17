// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Regressão Marco 2.5.1: interação real de UI/eventos.
 * O botão de bola só trocava a bola selecionada (inclusive para bolas
 * com estoque zero) e a captura automática no KO silenciava sem bola —
 * para o jogador, "clicar para capturar" não lançava Pokébola nenhuma.
 */
function seedBattle() {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state: {
      ...base,
      started: true,
      stage: 1,
      maxStageUnlocked: 1,
      team: [{ speciesId: 25, level: 10, xp: 0, shiny: false }],
      partnerIndex: 0,
      selectedBall: 'poke-ball',
      inventory: { 'poke-ball': 15 },
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 3, boss: false },
      boss: null,
      totalClicks: 0,
      totalCaptures: 0,
      totalKos: 0,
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
  seedBattle();
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('captura + hold (regressão Marco 2.5.1)', () => {
  it('Teste 1: clicar em Capturar sem segurar ataque lança a Pokébola e consome o estoque', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Capturar/ }));
    const state = useGameStore.getState().state;
    expect(state.inventory['poke-ball']).toBe(14);
    expect(
      useGameStore.getState().events.some((e) => e.event.type === 'captureAttempt'),
    ).toBe(true);
    // Resultado só após a bola pousar (auditoria Lote 2).
    expect(screen.queryByText(/Gotcha!|escapou da bola/)).toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getAllByText(/Gotcha!|escapou da bola/).length).toBeGreaterThan(0);
  });

  it('Teste 2: segurar ataque → lançar Pokébola → captura dispara E ataque contínuo para', () => {
    render(<App />);
    const enemy = screen.getByRole('button', { name: /Atacar Pidgey/ });
    fireEvent.pointerDown(enemy);
    act(() => vi.advanceTimersByTime(720));
    const clicksWhileHolding = useGameStore.getState().state.totalClicks;
    expect(clicksWhileHolding).toBeGreaterThan(1);

    fireEvent.click(screen.getByRole('button', { name: /Capturar/ }));
    expect(useGameStore.getState().state.inventory['poke-ball']).toBe(14);
    const clicksAtThrow = useGameStore.getState().state.totalClicks;

    act(() => vi.advanceTimersByTime(2000));
    expect(useGameStore.getState().state.totalClicks).toBe(clicksAtThrow);
  });

  it('Teste 3: soltar, sair do sprite, blur e abrir modal param o hold', () => {
    render(<App />);
    const enemy = screen.getByRole('button', { name: /Atacar Pidgey/ });

    const stops: (() => void)[] = [
      () => fireEvent.pointerUp(window),
      () => fireEvent.pointerLeave(enemy),
      () => fireEvent.blur(window),
      // Abrir modal: troca de aba/modal usa o mesmo stop determinístico;
      // aqui o gatilho observável é o clique num comando que abre painel.
      () => fireEvent.click(screen.getByRole('tab', { name: 'Mochila' })),
    ];

    for (const stop of stops) {
      fireEvent.pointerDown(enemy);
      act(() => vi.advanceTimersByTime(480));
      stop();
      const clicks = useGameStore.getState().state.totalClicks;
      act(() => vi.advanceTimersByTime(1500));
      expect(useGameStore.getState().state.totalClicks).toBe(clicks);
    }
  });
});
