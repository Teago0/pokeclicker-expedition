// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';
import { DexPanel, TeamPanel } from '../../src/ui/panels';
import type { GameState } from '../../src/core/types';

function seed(overrides: Partial<GameState> = {}) {
  const base = useGameStore.getState().state;
  const state: GameState = {
    ...base,
    started: true,
    stage: 1,
    maxStageUnlocked: 1,
    slotsUnlocked: 2,
    team: [
      { speciesId: 25, level: 10, xp: 0, shiny: false },
      { speciesId: 37, level: 12, xp: 0, shiny: true },
    ],
    partnerIndex: 0,
    box: [{ speciesId: 19, level: 5, xp: 0, shiny: false }],
    selectedBall: 'poke-ball',
    inventory: { 'poke-ball': 15, 'rare-candy': 2, 'fire-stone': 1 },
    enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 3, boss: false },
    boss: null,
    totalClicks: 0,
    dexCaught: [25, 37, 19],
    dexSeen: [25, 37, 19, 16],
    dexShiny: [37],
    ...overrides,
  };
  useGameStore.setState({
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state,
  });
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
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
  seed();
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('acessibilidade do núcleo', () => {
  it('ataque no inimigo por teclado causa um golpe por ativação', () => {
    render(<App />);
    const enemy = screen.getByRole('button', { name: 'Atacar Pidgey' });
    enemy.focus();
    fireEvent.click(enemy, { detail: 0 });
    fireEvent.click(enemy, { detail: 0 });
    expect(useGameStore.getState().state.totalClicks).toBe(2);
    expect(useGameStore.getState().state.enemy.hp).toBeLessThan(100000);
  });

  it('Enter segurado não fura a cadência do hold via key-repeat', () => {
    render(<App />);
    const enemy = screen.getByRole('button', { name: 'Atacar Pidgey' });
    enemy.focus();
    // Primeiro aperto: keydown sem repeat não é bloqueado (click nativo vale).
    expect(fireEvent.keyDown(enemy, { key: 'Enter', repeat: false })).toBe(true);
    // Repeat do SO: preventDefault impede o click repetido detail 0.
    expect(fireEvent.keyDown(enemy, { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(enemy, { key: 'Enter', repeat: true })).toBe(false);
    const attack = screen.getByRole('button', { name: /Atacar.*de dano/ });
    expect(fireEvent.keyDown(attack, { key: 'Enter', repeat: true })).toBe(false);
  });

  it('pointer no inimigo não duplica o golpe pelo onClick', () => {
    render(<App />);
    const enemy = screen.getByRole('button', { name: 'Atacar Pidgey' });
    fireEvent.pointerDown(enemy);
    fireEvent.click(enemy, { detail: 1 });
    fireEvent.pointerUp(enemy);
    expect(useGameStore.getState().state.totalClicks).toBe(1);
  });

  it('seleção da equipe é botão com aria-pressed e nome completo', () => {
    const state = seed();
    render(<TeamPanel state={state} />);
    const pikachu = screen.getByRole('button', { name: /Selecionar Pikachu, nível 10, parceiro/ });
    const vulpix = screen.getByRole('button', { name: /Selecionar Vulpix, nível 12, shiny/ });
    expect(pikachu.getAttribute('aria-pressed')).toBe('true');
    expect(vulpix.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(vulpix, { detail: 0 });
    expect(pikachu.getAttribute('aria-pressed')).toBe('false');
    expect(vulpix.getAttribute('aria-pressed')).toBe('true');
  });

  it('ações do card anunciam ação e alvo', () => {
    const state = seed();
    render(<TeamPanel state={state} />);
    expect(screen.getByRole('button', { name: 'Tornar Vulpix o parceiro' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Evoluir Vulpix com Pedra do Fogo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Usar Rare Candy em Vulpix (restam 2)' })).toBeTruthy();
  });

  it('Caixa com time cheio cita o selecionado, troca e restaura foco', () => {
    const state = seed();
    const { rerender } = render(<TeamPanel state={state} />);
    fireEvent.click(screen.getByRole('button', { name: /Selecionar Vulpix/ }), { detail: 0 });
    const boxButton = screen.getByRole('button', {
      name: 'Trocar Rattata, nível 5, da Caixa com Vulpix, nível 12, shiny, do time',
    });
    boxButton.focus();
    fireEvent.click(boxButton, { detail: 0 });
    const next = useGameStore.getState().state;
    expect(next.team.map((member) => member.speciesId)).toEqual([25, 19]);
    expect(next.box.map((member) => member.speciesId)).toEqual([37]);
    rerender(<TeamPanel state={next} />);
    act(() => vi.runOnlyPendingTimers());
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /Selecionar Rattata, nível 5/ }),
    );
  });

  it('Caixa com slot livre anuncia trazer e foca o membro que entrou', () => {
    const state = seed({ slotsUnlocked: 3 });
    const { rerender } = render(<TeamPanel state={state} />);
    const boxButton = screen.getByRole('button', {
      name: 'Trazer Rattata, nível 5, da Caixa para o time',
    });
    boxButton.focus();
    fireEvent.click(boxButton, { detail: 0 });
    const next = useGameStore.getState().state;
    expect(next.team.map((member) => member.speciesId)).toEqual([25, 37, 19]);
    rerender(<TeamPanel state={next} />);
    act(() => vi.runOnlyPendingTimers());
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /Selecionar Rattata, nível 5/ }),
    );
  });

  it('filtros da Pokédex anunciam estado pressionado', () => {
    const state = seed();
    render(<DexPanel state={state} />);
    const todos = screen.getByRole('button', { name: 'todos' });
    const shiny = screen.getByRole('button', { name: 'shiny' });
    expect(todos.getAttribute('aria-pressed')).toBe('true');
    expect(shiny.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(shiny);
    expect(todos.getAttribute('aria-pressed')).toBe('false');
    expect(shiny.getAttribute('aria-pressed')).toBe('true');
  });

  it('painel inicial não referencia tab inexistente', () => {
    const { container } = render(<App />);
    const labelled = [...container.querySelectorAll('[aria-labelledby]')];
    for (const element of labelled) {
      const ids = (element.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
      for (const id of ids) expect(document.getElementById(id)).not.toBeNull();
    }
  });
});
