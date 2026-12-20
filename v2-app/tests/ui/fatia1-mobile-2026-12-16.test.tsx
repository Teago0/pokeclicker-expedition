// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameState } from '../../src/core/types';
import { useGameStore } from '../../src/store/gameStore';
import { BagPanel, MenuPanel } from '../../src/ui/panels';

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
    inventory: { ...base.inventory, 'poke-ball': 0, 'great-ball': 0, 'ultra-ball': 0, 'master-ball': 1 },
    selectedBall: 'master-ball',
    ...overrides,
  };
  useGameStore.setState({ adm: false, events: [], offlineReport: null, legacyOffer: null, toast: null, state });
  return state;
}

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Fatia 1 enxuta mobile/UI — revisão 21', () => {
  it('Mochila sem bolas comuns mostra atalho para PokéMart e protege a Master', () => {
    const state = seed();
    render(<BagPanel state={state} />);
    expect(screen.getByText(/Sem bolas comuns/)).toBeTruthy();
    expect(screen.getByText(/Master Ball continua guardada/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Comprar bolas na PokéMart/ }));
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('apagar save fica na Zona de Perigo, com backup e REINICIAR digitado', () => {
    const state = seed();
    render(<MenuPanel state={state} />);
    expect(screen.getByRole('heading', { name: 'Zona de perigo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Apagar save e recomeçar/ }));
    expect(screen.getByLabelText('Backup do save atual')).toBeTruthy();
    const apagar = screen.getByRole('button', { name: 'Apagar tudo' }) as HTMLButtonElement;
    expect(apagar.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Digite REINICIAR para confirmar'), {
      target: { value: 'reiniciar' },
    });
    expect(apagar.disabled).toBe(false);
  });

  it('CSS mobile: Pokédex leve, filtros em linha e rota menor', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const fatia = css.slice(css.lastIndexOf('Revisão 21 — Fatia 1'));
    expect(fatia).toContain('content-visibility: auto');
    expect(fatia).toContain('flex-wrap: nowrap');
    expect(fatia).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(fatia).toContain('.stage-route-card');
    expect(fatia).toContain('.enemy-sprite { top: 34%; }');
  });
});
