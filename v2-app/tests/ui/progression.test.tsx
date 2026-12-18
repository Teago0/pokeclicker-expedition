// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import type { GameState } from '../../src/core/types';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Fase 3 — interação real de UI: Mega em batalha (+pular na 2ª vez,
 * troca não transfere), Rebirth preservando a coleção e talentos
 * (comprar, Keystone único, respec entre runs).
 */
function seed(overrides: Partial<GameState>) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 1,
      maxStageUnlocked: 1,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 3, boss: false },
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
});

describe('Fase 3 UI — Mega, Rebirth e talentos', () => {
  it('ativa Mega em batalha, pula a animação na 2ª vez e trocar parceiro não transfere', () => {
    seed({
      badges: ['a', 'b', 'c', 'd'],
      keyStone: true,
      fujiClaimed: true,
      megaStones: ['charizardite-x'],
      selectedMegaStone: 'charizardite-x',
      megaMeter: 100,
      battleId: 10,
      megaUsedBattleId: -1,
      seenMegaAnimation: false,
      team: [
        { speciesId: 6, level: 40, xp: 0, shiny: false },
        { speciesId: 25, level: 40, xp: 0, shiny: false },
      ],
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    // 1ª vez: cinemática completa, sem botão de pular.
    expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Pular animação/ })).toBeNull();
    expect(useGameStore.getState().state.megaActiveStone).toBe('charizardite-x');
    act(() => vi.advanceTimersByTime(3400)); // cena final da Mega: 3,3s
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    expect(useGameStore.getState().state.seenMegaAnimation).toBe(true);

    // Trocar de parceiro encerra a forma — nunca transfere para o Pikachu.
    fireEvent.click(screen.getByRole('tab', { name: 'Equipe' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tornar Pikachu o parceiro' }));
    expect(useGameStore.getState().state.partnerIndex).toBe(1);
    expect(useGameStore.getState().state.megaActiveStone).toBeNull();

    // 2ª ativação (nova batalha, parceiro de volta): animação pulável.
    act(() => {
      const s = useGameStore.getState().state;
      useGameStore.setState({
        state: { ...s, partnerIndex: 0, battleId: s.battleId + 1, megaMeter: 100 },
      });
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pular animação/ }));
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    expect(useGameStore.getState().state.megaActiveStone).toBe('charizardite-x');
  });

  it('Rebirth pós-Liga mantém Pokédex, shinies, insígnias e Mega Stones', () => {
    seed({
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      leagueWins: 1,
      runLeagueWon: true,
      runLifetimeMoney: 2_000_000,
      money: 500_000,
      masterPoints: 0,
      keyStone: true,
      fujiClaimed: true,
      megaStones: ['charizardite-x', 'beedrillite'],
      dexCaught: [4, 5, 6, 15, 25],
      dexSeen: [4, 5, 6, 15, 25, 150],
      dexShiny: [25],
      stage: 25,
      maxStageUnlocked: 27,
      team: [{ speciesId: 6, level: 55, xp: 0, shiny: false }],
      box: [{ speciesId: 25, level: 40, xp: 0, shiny: true }],
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Progresso/ }));
    fireEvent.click(screen.getByRole('button', { name: /Renascer por/ }));
    // Pré-confirmação mostra PM, o que reseta e o que fica.
    expect(screen.getAllByText(/Reseta:/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Mega Stones \(2\/17\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Renascer' }));
    expect(screen.getByRole('dialog', { name: 'Rebirth' })).toBeTruthy();
    act(() => vi.advanceTimersByTime(4100)); // cena final do Rebirth: 4s
    const state = useGameStore.getState().state;
    expect(state.dexCaught).toEqual([4, 5, 6, 15, 25]);
    expect(state.dexShiny).toEqual([25]);
    expect(state.badges).toHaveLength(8);
    expect(state.megaStones).toEqual(['charizardite-x', 'beedrillite']);
    expect(state.keyStone).toBe(true);
    expect(state.stage).toBe(1);
    expect(state.money).toBe(0);
    expect(state.betweenRuns).toBe(true);
    expect(state.masterPoints).toBeGreaterThanOrEqual(20);
    expect(state.masterPoints).toBeLessThanOrEqual(28);
  });

  it('compra nós, mantém 1 Keystone ativo por run e respec grátis entre runs', () => {
    seed({
      badges: ['a'],
      masterPoints: 60,
      betweenRuns: true,
      runNumber: 2,
      team: [{ speciesId: 6, level: 5, xp: 0, shiny: false }],
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Progresso/ }));

    const buyNode = (name: RegExp) => {
      fireEvent.click(screen.getByRole('button', { name }));
      fireEvent.click(screen.getByRole('button', { name: /Comprar por/ }));
    };
    buyNode(/Respiro/);
    expect(useGameStore.getState().state.masterPoints).toBe(58);
    buyNode(/Carga Guardada/);
    buyNode(/Troca em Ritmo/);
    buyNode(/Coração em Chamas/);
    expect(useGameStore.getState().state.activeKeystone).toBe('coracao-em-chamas');
    buyNode(/Registro Vivo/);
    buyNode(/Isca da Rota/);
    buyNode(/Brilho Familiar/);
    buyNode(/Lenda Viva/);
    // Trocar o Keystone entre runs: continua sendo só 1 ativo.
    fireEvent.click(screen.getByRole('button', { name: /Lenda Viva/ }));
    fireEvent.click(screen.getByRole('button', { name: /Ativar este Keystone/ }));
    expect(useGameStore.getState().state.activeKeystone).toBe('lenda-viva');

    // Começou a jornada: respec e troca de Keystone travam.
    fireEvent.click(screen.getByRole('button', { name: /Começar jornada/ }));
    expect(useGameStore.getState().state.betweenRuns).toBe(false);
    expect(
      (screen.getByRole('button', { name: /Respec liberado entre runs/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

    // Janela entre runs (após o próximo Rebirth): respec devolve tudo.
    act(() => {
      const s = useGameStore.getState().state;
      useGameStore.setState({ state: { ...s, betweenRuns: true } });
    });
    fireEvent.click(screen.getByRole('button', { name: /Respec grátis/ }));
    const state = useGameStore.getState().state;
    expect(state.talents).toHaveLength(0);
    expect(state.activeKeystone).toBeNull();
    expect(state.masterPoints).toBe(60);
  });
});
