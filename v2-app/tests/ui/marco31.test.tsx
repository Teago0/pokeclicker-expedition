// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import type { GameState } from '../../src/core/types';
import { useGameStore } from '../../src/store/gameStore';
import { AnimationOverlay } from '../../src/ui/animationOverlay';

/**
 * Marco 3.1 — regressão do soft-lock da Mega (timer reiniciado a cada
 * render pelo callback inline) + failsafe global de overlays + UI.
 */
function seed(overrides: Partial<GameState>, adm = false) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 2,
      maxStageUnlocked: 2,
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
      megaStones: [],
      keyStone: false,
      badges: [],
      masterPoints: 0,
      talents: [],
      activeKeystone: null,
      betweenRuns: false,
      ...overrides,
    },
  });
}

const megaReady: Partial<GameState> = {
  badges: ['a', 'b', 'c', 'd'],
  keyStone: true,
  fujiClaimed: true,
  megaStones: ['charizardite-x'],
  selectedMegaStone: 'charizardite-x',
  megaMeter: 100,
  battleId: 10,
  megaUsedBattleId: -1,
  seenMegaAnimation: false,
};

function mockMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
  mockMotion(false);
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Marco 3.1 — soft-lock da Mega e failsafe de overlays', () => {
  it('ciclo completo: Mega termina sozinha mesmo com re-renders e devolve o controle', () => {
    seed(megaReady);
    const { rerender } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
    // Re-renders constantes (relógio/ticks do jogo) NÃO podem reiniciar
    // o timer — era exatamente o soft-lock relatado pelo Thiago.
    for (let i = 0; i < 5; i++) {
      act(() => vi.advanceTimersByTime(500));
      rerender(<App />);
      act(() => {
        const s = useGameStore.getState().state;
        useGameStore.setState({ state: { ...s, money: s.money + 1 } });
      });
    }
    act(() => vi.advanceTimersByTime(900)); // 2,5s de re-renders + fecha em 3,3s
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    expect(useGameStore.getState().state.megaActiveStone).toBe('charizardite-x');
    const clicksBefore = useGameStore.getState().state.totalClicks;
    fireEvent.click(screen.getByRole('button', { name: /Atacar.*de dano/ }));
    expect(useGameStore.getState().state.totalClicks).toBeGreaterThan(clicksBefore);
    fireEvent.click(screen.getByRole('button', { name: /Capturar/ }));
    expect(useGameStore.getState().state.inventory['poke-ball']).toBe(14);
  });

  it('cenário exato do bug: Mega com Menu/ADM aberto não trava', () => {
    seed({ ...megaReady, megaStones: [], keyStone: false, megaMeter: 0, selectedMegaStone: null }, true);
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: /Kit Mega completo/ }));
    act(() => {
      const s = useGameStore.getState().state;
      useGameStore.setState({ state: { ...s, selectedMegaStone: 'charizardite-x' } });
    });
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
    act(() => vi.advanceTimersByTime(3400)); // cena final da Mega: 3,3s
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    const clicksBefore = useGameStore.getState().state.totalClicks;
    fireEvent.click(screen.getByRole('button', { name: /Atacar.*de dano/ }));
    expect(useGameStore.getState().state.totalClicks).toBeGreaterThan(clicksBefore);
  });

  it('pular na 2ª vez e reduced-motion fecham na hora mantendo a Mega ativa', () => {
    mockMotion(true);
    seed({ ...megaReady, seenMegaAnimation: true });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pular animação/ }));
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    expect(useGameStore.getState().state.megaActiveStone).toBe('charizardite-x');
  });

  it('failsafe: falha no término normal libera botão de emergência e Esc', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let attempts = 0;
    const onDone = vi.fn(() => {
      attempts++;
      if (attempts === 1) throw new Error('falha simulada no término');
    });
    render(
      <AnimationOverlay
        label="Mega Evolução: teste"
        className="cinematic"
        expectedMs={1000}
        hardDeadlineMs={3000}
        onDone={onDone}
      >
        <p>revelação</p>
      </AnimationOverlay>,
    );
    act(() => vi.advanceTimersByTime(1000)); // término normal falha
    act(() => vi.advanceTimersByTime(500)); // surge a emergência
    const emergency = screen.getByRole('button', { name: /Fechar animação \(emergência\)/ });
    fireEvent.click(emergency);
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('failsafe: deadline duro encerra Mega/Rebirth mesmo com callbacks novos a cada render', () => {
    const onMidpoint = vi.fn();
    const onDone = vi.fn();
    const { rerender } = render(
      <AnimationOverlay
        label="Rebirth"
        className="cinematic"
        expectedMs={3400}
        hardDeadlineMs={6500}
        midpointMs={1600}
        onMidpoint={() => onMidpoint()}
        onDone={() => onDone()}
      >
        <p>nova jornada</p>
      </AnimationOverlay>,
    );
    for (let i = 0; i < 6; i++) {
      act(() => vi.advanceTimersByTime(500));
      rerender(
        <AnimationOverlay
          label="Rebirth"
          className="cinematic"
          expectedMs={3400}
          hardDeadlineMs={6500}
          midpointMs={1600}
          onMidpoint={() => onMidpoint()}
          onDone={() => onDone()}
        >
          <p>nova jornada</p>
        </AnimationOverlay>,
      );
    }
    act(() => vi.advanceTimersByTime(500));
    expect(onMidpoint).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('UI: Capturar apagado em ×0 com aviso, e PokéMart direto na Mochila', () => {
    seed({
      maxStageUnlocked: 5,
      money: 10000,
      inventory: { 'poke-ball': 0, 'great-ball': 0, 'ultra-ball': 0, 'master-ball': 0 },
    });
    render(<App />);
    const capture = screen.getByRole('button', { name: /Capturar/ });
    expect(capture.className).toContain('is-empty');
    expect(capture.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText(/sem bolas comuns — compre na Mochila/)).toBeTruthy();
    fireEvent.click(capture);
    expect(useGameStore.getState().toast).toMatch(/Sem Pokébolas|sem bolas/i);

    fireEvent.click(screen.getByRole('tab', { name: 'Mochila' }));
    // PokéMart acessível de imediato, sem rolar por itens zerados.
    expect(screen.getByRole('tab', { name: /Loja \/ PokéMart/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'PokéMart' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Itens' }));
    expect(screen.getByText(/Nenhum item na mochila/)).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Mega Stones/ }));
    expect(screen.getByRole('heading', { name: /Mega Stones 0\/17/ })).toBeTruthy();
  });

  it('Rebirth → respec grátis → trocar Keystone → coleção intacta; árvore por teclado', () => {
    seed({
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      leagueWins: 1,
      runLeagueWon: true,
      runLifetimeMoney: 2_000_000,
      masterPoints: 60,
      keyStone: true,
      megaStones: ['charizardite-x'],
      dexCaught: [4, 6, 25],
      dexSeen: [4, 6, 25],
      dexShiny: [25],
      maxStageUnlocked: 27,
      stage: 25,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Progresso/ }));
    fireEvent.click(screen.getByRole('button', { name: /Renascer por/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Renascer' }));
    expect(screen.getByRole('dialog', { name: 'Rebirth' })).toBeTruthy();
    act(() => vi.advanceTimersByTime(4100)); // cena final do Rebirth: 4s
    expect(screen.queryByRole('dialog', { name: 'Rebirth' })).toBeNull();
    let state = useGameStore.getState().state;
    expect(state.betweenRuns).toBe(true);
    expect(state.dexCaught).toEqual([4, 6, 25]);
    expect(state.dexShiny).toEqual([25]);
    expect(state.megaStones).toEqual(['charizardite-x']);
    const pmAfterRebirth = state.masterPoints;
    expect(pmAfterRebirth).toBeGreaterThanOrEqual(80);

    const buyNode = (name: RegExp) => {
      fireEvent.click(screen.getByRole('button', { name }));
      fireEvent.click(screen.getByRole('button', { name: /Comprar por/ }));
    };
    buyNode(/Respiro/);
    buyNode(/Carga Guardada/);
    buyNode(/Troca em Ritmo/);
    buyNode(/Coração em Chamas/);
    buyNode(/Registro Vivo/);
    buyNode(/Isca da Rota/);
    buyNode(/Brilho Familiar/);
    buyNode(/Lenda Viva/);
    fireEvent.click(screen.getByRole('button', { name: /Lenda Viva/ }));
    fireEvent.click(screen.getByRole('button', { name: /Ativar este Keystone/ }));
    expect(useGameStore.getState().state.activeKeystone).toBe('lenda-viva');

    // Árvore por teclado + centralizar na fogueira.
    const map = screen.getByRole('group', { name: /Mapa da árvore/ });
    fireEvent.keyDown(map, { key: 'ArrowRight' });
    fireEvent.keyDown(map, { key: '+' });
    fireEvent.click(screen.getByRole('button', { name: /Centralizar na Fogueira/ }));

    fireEvent.click(screen.getByRole('button', { name: /Respec grátis/ }));
    state = useGameStore.getState().state;
    expect(state.talents).toHaveLength(0);
    expect(state.activeKeystone).toBeNull();
    expect(state.masterPoints).toBe(pmAfterRebirth);
    expect(state.dexCaught).toEqual([4, 6, 25]);
    expect(state.megaStones).toEqual(['charizardite-x']);
  });
});
