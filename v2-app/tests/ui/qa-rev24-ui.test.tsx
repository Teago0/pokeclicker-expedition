// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';
import type { GameState } from '../../src/core/types';

function seed(overrides: Partial<GameState> = {}) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    uiPaused: false,
    uiPauseOwners: {},
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 1,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      stageKos: 50,
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 3, boss: false },
      team: [{ speciesId: 4, level: 15, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 0, 'great-ball': 0, 'ultra-ball': 0, 'master-ball': 0 },
      selectedBall: 'poke-ball',
      dexSeen: [4, 16],
      dexCaught: [4],
      dexShiny: [],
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

describe('QA ao vivo rev24 — filtros, toast e textos acessíveis', () => {
  it('filtros da Pokédex quebram em linhas sem overflow horizontal (CSS)', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const qa = css.slice(css.lastIndexOf('QA ao vivo rev24'));
    expect(qa).toMatch(/\.dex-controls \.filter-row \{[^}]*flex-wrap: wrap;[^}]*overflow-x: visible;/);
    expect(qa).toMatch(/\.dex-controls \.filter-chip \{[^}]*flex: 1 1 30%;[^}]*min-width: 0;/);
    expect(qa).toMatch(/\.stage-notices, \.stage\.is-boss \.stage-notices \{[^}]*bottom: 76px;/);
    expect(qa).toMatch(/@media \(max-width: 760px\) \{\s*\.stage-notices, \.stage\.is-boss \.stage-notices/);
    expect(qa).toContain('bottom: calc(150px + env(safe-area-inset-bottom, 0px))');
  });

  it('toast tem fechar tocável e dedupe do mesmo aviso', () => {
    seed();
    const { container } = render(<App />);
    act(() => useGameStore.getState().showToast('Sem Pokébolas para capturar! Compre na Mochila.'));
    expect(container.querySelector('.toast-text')?.textContent).toContain('Sem Pokébolas');
    act(() => vi.advanceTimersByTime(3000));
    act(() => useGameStore.getState().showToast('Sem Pokébolas para capturar! Compre na Mochila.'));
    act(() => vi.advanceTimersByTime(300));
    expect(container.querySelector('.toast')).toBeNull();

    act(() => useGameStore.getState().showToast('Outro aviso.'));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }));
    expect(container.querySelector('.toast')).toBeNull();
  });

  it('sem bolas avisa uma vez até repor estoque, sem repetir a cada KO', () => {
    seed();
    const { container } = render(<App />);
    act(() => useGameStore.setState({ events: [{ seq: 9901, event: { type: 'captureSkipped', masterOnly: false } }] }));
    expect(container.querySelector('.toast')?.textContent).toContain('Sem Pokébolas');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }));
    act(() => useGameStore.setState({ events: [{ seq: 9902, event: { type: 'captureSkipped', masterOnly: false } }] }));
    expect(container.querySelector('.toast')).toBeNull();

    act(() => {
      const state = useGameStore.getState().state;
      useGameStore.setState({ state: { ...state, inventory: { ...state.inventory, 'poke-ball': 1 } } });
    });
    act(() => {
      const state = useGameStore.getState().state;
      useGameStore.setState({ state: { ...state, inventory: { ...state.inventory, 'poke-ball': 0 } } });
    });
    act(() => useGameStore.setState({ events: [{ seq: 9903, event: { type: 'captureSkipped', masterOnly: false } }] }));
    expect(container.querySelector('.toast')?.textContent).toContain('Sem Pokébolas');
  });

  it('textos acessíveis principais têm espaços e contexto', () => {
    seed();
    render(<App />);
    expect(screen.getByRole('button', { name: /Atacar, .* de dano\. Segure/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Capturar com Poké Ball, 0 no estoque/ })).toBeTruthy();
    expect(screen.getByText(/Progresso da meta: .*\. Rota: 50 de 80 KOs/)).toBeTruthy();
    expect(screen.getByText(/Clique .*\. Time .*\. Pokédex 1 de 151\./)).toBeTruthy();
    // Unslop item 2: a coluna lateral saiu; o parceiro se anuncia no dock
    // (botão pressionado) e no cartão do painel Equipe.
    expect(screen.getByRole('button', { name: 'Parceiro: Charmander', pressed: true })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Selecionar Charmander, nível 15, parceiro/ }),
    ).toBeTruthy();
  });
});
