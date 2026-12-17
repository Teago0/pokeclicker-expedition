// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../../src/core/types';
import { useGameStore } from '../../src/store/gameStore';
import { MenuPanel } from '../../src/ui/panels';

function seed(overrides: Partial<GameState> = {}) {
  const base = useGameStore.getState().state;
  const state: GameState = {
    ...base,
    started: true,
    starterId: 4,
    stage: 1,
    maxStageUnlocked: 27,
    partnerIndex: 0,
    boss: null,
    enemy: { speciesId: 16, hp: 100, maxHp: 100, shiny: false, level: 3, boss: false },
    team: [{ speciesId: 4, level: 12, xp: 0, shiny: false }],
    money: 100000,
    inventory: { ...base.inventory, 'poke-ball': 0, 'great-ball': 0, 'ultra-ball': 0, 'master-ball': 1 },
    selectedBall: 'master-ball',
    ...overrides,
  };
  useGameStore.setState({ adm: false, events: [], offlineReport: null, legacyOffer: null, toast: null, uiPaused: false, uiPauseOwners: {}, state });
  return state;
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Bugs mobile da revisão 21 — revisão 23', () => {
  it('comprar bola limpa o toast residual de sem bolas', () => {
    seed();
    useGameStore.setState({ toast: 'Sem Pokébolas para capturar! Compre na Mochila.' });
    useGameStore.getState().buyItem('poke-ball', 10);
    expect(useGameStore.getState().state.inventory['poke-ball']).toBe(10);
    expect(useGameStore.getState().toast).toBeNull();
  });

  it('Zona de Perigo pausa o loop e documenta REINICIAR acessível', () => {
    const state = seed();
    render(<MenuPanel state={state} />);
    expect(screen.getByText(/maiúsculas ou minúsculas/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Apagar save e recomeçar/ }));
    expect(useGameStore.getState().uiPaused).toBe(true);
    expect(screen.getByLabelText('Backup do save atual')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(useGameStore.getState().uiPaused).toBe(false);
  });

  it('uiPaused tem donos com contador: Pokédex não despausa a Zona de Perigo', () => {
    seed();
    const store = useGameStore.getState();
    store.acquireUiPause('pokedex-detail');
    store.acquireUiPause('danger-zone');
    store.acquireUiPause('danger-zone');
    store.releaseUiPause('pokedex-detail');
    expect(useGameStore.getState().uiPaused).toBe(true);
    store.releaseUiPause('danger-zone');
    expect(useGameStore.getState().uiPaused).toBe(true);
    store.releaseUiPause('danger-zone');
    expect(useGameStore.getState().uiPaused).toBe(false);
    expect(useGameStore.getState().uiPauseOwners).toEqual({});
  });

  it('comprar bola também limpa avisos de Master guardada/sem estoque', () => {
    seed();
    useGameStore.setState({ toast: 'Sem bolas comuns: a Master Ball ficou guardada (ela nunca sai sozinha). Compre bolas na Mochila.' });
    useGameStore.getState().buyItem('poke-ball', 1);
    expect(useGameStore.getState().toast).toBeNull();
    useGameStore.setState({ toast: 'Sem estoque dessa bola — compre na PokéMart para selecionar.' });
    useGameStore.getState().buyItem('great-ball', 1);
    expect(useGameStore.getState().toast).toBeNull();
  });

  it('CSS mobile: HUD em grade, painel sem scroll interno e avisos fora do parceiro', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const rev23 = css.slice(css.lastIndexOf('Revisão 23 — bugs mobile'));
    expect(rev23).toContain('grid-template-areas:');
    expect(rev23).toContain('"features features features features"');
    expect(rev23).toContain('.side-column .panel');
    expect(rev23).toContain('max-height: none;');
    expect(rev23).toContain('overflow: visible;');
    expect(rev23).toContain('grid-template-columns: repeat(3, minmax(0, 1fr))');
    expect(rev23).toContain('bottom: calc(92px + env(safe-area-inset-bottom, 0px))');
    expect(rev23).toContain('.partner-stand { bottom: 8%; }');
    expect(rev23).toContain('white-space: normal;');
    expect(rev23).toContain('overflow-wrap: anywhere;');
    expect(rev23).toContain('pointer-events: none;');
  });
});
