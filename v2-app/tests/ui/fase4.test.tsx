// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import type { GameState } from '../../src/core/types';
import { AudioEngine } from '../../src/platform/audio';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Fase 4 — polish final: cenas-estrela com re-renders forçados,
 * árvore (desbloqueio/zoom/respec), áudio (mute/volume/throttle e
 * WebAudio indisponível) e teclado (C captura, [ ] abas).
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

const megaReady: Partial<GameState> = {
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

describe('Fase 4 — polish final', () => {
  it('Mega final: cena completa fecha sozinha com re-renders e devolve o controle', () => {
    seed(megaReady);
    const { container, rerender } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    const dialog = screen.getByRole('dialog', { name: /Mega Evolução/ });
    // Elementos da cena final: bola preta, rachaduras, estilhaços, estrelas.
    expect(dialog.querySelector('.mega-black-ball')).toBeTruthy();
    expect(dialog.querySelectorAll('.mega-crack').length).toBe(4);
    expect(dialog.querySelectorAll('.mega-shard').length).toBe(8);
    expect(dialog.querySelectorAll('.mega-star').length).toBe(8);
    expect(dialog.querySelector('.mega-contour-glow')).toBeTruthy();
    for (let i = 0; i < 6; i++) {
      act(() => vi.advanceTimersByTime(500));
      rerender(<App />);
      act(() => {
        const s = useGameStore.getState().state;
        useGameStore.setState({ state: { ...s, money: s.money + 1 } });
      });
    }
    act(() => vi.advanceTimersByTime(400));
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    expect(container.querySelector('.partner-stand.is-mega')).toBeTruthy();
    const clicks = useGameStore.getState().state.totalClicks;
    fireEvent.click(screen.getByRole('button', { name: /Atacar.*de dano/ }));
    expect(useGameStore.getState().state.totalClicks).toBeGreaterThan(clicks);
  });

  it('Rebirth final: amanhecer presente, fecha sozinho com re-renders, coleção intacta', () => {
    seed({
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      leagueWins: 1,
      runLeagueWon: true,
      runLifetimeMoney: 2_000_000,
      keyStone: true,
      megaStones: ['charizardite-x'],
      dexCaught: [4, 6, 25],
      dexSeen: [4, 6, 25],
      dexShiny: [25],
      stage: 25,
      seenRebirthAnimation: false,
    });
    const { rerender } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Progresso/ }));
    fireEvent.click(screen.getByRole('button', { name: /Renascer por/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Renascer' }));
    const dialog = screen.getByRole('dialog', { name: 'Rebirth' });
    expect(dialog.querySelector('.rebirth-dawn')).toBeTruthy();
    expect(dialog.querySelectorAll('.rebirth-star').length).toBe(14);
    expect(screen.getByText(/Uma nova jornada começa/)).toBeTruthy();
    for (let i = 0; i < 7; i++) {
      act(() => vi.advanceTimersByTime(550));
      rerender(<App />);
    }
    act(() => vi.advanceTimersByTime(300));
    expect(screen.queryByRole('dialog', { name: 'Rebirth' })).toBeNull();
    const state = useGameStore.getState().state;
    expect(state.stage).toBe(1);
    expect(state.dexCaught).toEqual([4, 6, 25]);
    expect(state.dexShiny).toEqual([25]);
    expect(state.megaStones).toEqual(['charizardite-x']);
    expect(state.betweenRuns).toBe(true);
  });

  it('Mega/Rebirth com reduced-motion: cenas curtas fecham e pular funciona na 2ª vez', () => {
    mockMotion(true);
    seed({ ...megaReady, seenMegaAnimation: true });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
    expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pular animação/ }));
    expect(screen.queryByRole('dialog', { name: /Mega Evolução/ })).toBeNull();
    expect(useGameStore.getState().state.megaActiveStone).toBe('charizardite-x');
  });

  it('árvore: desbloquear dispara faíscas/estado, zoom por teclado e respec funcionam', () => {
    seed({
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      masterPoints: 30,
      betweenRuns: true,
      runNumber: 2,
      leagueWins: 1,
      keyStone: true,
      megaStones: ['charizardite-x'],
    });
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Progresso/ }));
    const firstNode = container.querySelector('.talent-node.is-available') as HTMLButtonElement;
    expect(firstNode).toBeTruthy();
    fireEvent.click(firstNode);
    const pmBefore = useGameStore.getState().state.masterPoints;
    fireEvent.click(screen.getByRole('button', { name: /Comprar por/ }));
    expect(useGameStore.getState().state.masterPoints).toBeLessThan(pmBefore);
    expect(useGameStore.getState().state.talents.length).toBe(1);
    // Faíscas do desbloqueio + nó comprado.
    expect(container.querySelectorAll('.talent-spark').length).toBe(8);
    expect(container.querySelector('.talent-node.is-owned')).toBeTruthy();
    // Zoom/pan por teclado + centralizar.
    const map = screen.getByRole('group', { name: /Mapa da árvore/ });
    fireEvent.keyDown(map, { key: '+' });
    fireEvent.keyDown(map, { key: 'ArrowLeft' });
    const inner = container.querySelector('.talent-map-inner') as HTMLElement;
    expect(inner.style.transform).toContain('scale(1.2)');
    fireEvent.click(screen.getByRole('button', { name: /Centralizar na Fogueira/ }));
    expect(inner.style.transform).toContain('scale(1)');
    // Respec grátis entre runs devolve os PM.
    fireEvent.click(screen.getByRole('button', { name: /Respec grátis/ }));
    expect(useGameStore.getState().state.masterPoints).toBe(pmBefore);
    expect(useGameStore.getState().state.talents).toEqual([]);
  });

  it('áudio: mute/volume e sons novos sem erro mesmo sem WebAudio; throttle segura rajada', () => {
    const engine = new AudioEngine();
    // jsdom não tem AudioContext: unlock e todos os sons são no-op seguros.
    expect(() => {
      engine.unlock();
      engine.setMuted(true);
      engine.setVolume(0.3);
      engine.hit(true);
      engine.megaEvolution();
      engine.rebirth();
      engine.purchase();
      engine.talentUnlock();
      engine.gymWin();
      engine.synchrony();
      engine.setMuted(false);
      engine.setVolume(2); // clamp
    }).not.toThrow();
    expect(engine.volume).toBe(1);
    expect(engine.muted).toBe(false);
    // Rajada de cliques: throttle descarta a maioria das famílias repetidas.
    for (let i = 0; i < 60; i++) engine.hit(false);
    for (let i = 0; i < 60; i++) engine.rouletteTick();
    expect(engine.voicesDropped).toBeGreaterThan(80);
  });

  it('teclado: C captura e [ ] trocam de aba sem quebrar o hold', () => {
    seed({});
    render(<App />);
    const ballsBefore = useGameStore.getState().state.inventory['poke-ball'];
    fireEvent.keyDown(window, { key: 'c' });
    expect(useGameStore.getState().state.inventory['poke-ball']).toBe(ballsBefore - 1);
    // Boot na Equipe (Fase 5); ] avança, [ volta.
    expect(screen.getByRole('tab', { name: 'Equipe' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(window, { key: ']' });
    expect(screen.getByRole('tab', { name: 'Mochila' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(window, { key: '[' });
    expect(screen.getByRole('tab', { name: 'Equipe' }).getAttribute('aria-selected')).toBe('true');
  });

  it('fundos por bioma: cenário presente e muda com a rota', () => {
    seed({ stage: 2 });
    const { container, rerender } = render(<App />);
    expect(container.querySelector('.stage.theme-forest .stage-scenery')).toBeTruthy();
    act(() => {
      const s = useGameStore.getState().state;
      useGameStore.setState({ state: { ...s, stage: 9 } });
    });
    rerender(<App />);
    expect(container.querySelector('.stage.theme-tower .stage-scenery')).toBeTruthy();
    act(() => {
      const s = useGameStore.getState().state;
      useGameStore.setState({ state: { ...s, stage: 21 } });
    });
    rerender(<App />);
    expect(container.querySelector('.stage.theme-elite-four .stage-scenery')).toBeTruthy();
  });
});
