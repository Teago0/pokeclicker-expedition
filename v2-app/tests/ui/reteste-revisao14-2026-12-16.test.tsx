// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { BALANCE, enemyHp, moneyReward, rouletteBatchCost } from '../../src/config/balance';
import { APP_VERSION } from '../../src/config/version';
import { chooseStarter, clickAttack, newGame, startBoss } from '../../src/core/engine';
import { rouletteDayKey } from '../../src/core/economy';
import { applyOffline, type OfflineReport } from '../../src/core/offline';
import { seededRng } from '../../src/core/rng';
import type { GameState } from '../../src/core/types';
import { parseSave, serializeSave } from '../../src/platform/storage';
import { useGameStore } from '../../src/store/gameStore';

function report(kills = 500): OfflineReport {
  return { seconds: 8 * 3600, kills, money: 100, xp: 10, captures: [], ballsUsed: 0, hatched: 0 };
}

function started(overrides: Partial<GameState> = {}): GameState {
  return {
    ...chooseStarter(newGame(0), 4, seededRng(42), 0),
    totalCaptures: 1,
    ...overrides,
  };
}

function seed(overrides: Partial<GameState> = {}) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    tutorialOpen: false,
    uiPaused: false,
    settings: { ...useGameStore.getState().settings, tutorialSeen: true, muted: true },
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 3,
      maxStageUnlocked: 3,
      clearedStages: [1, 2],
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 5, boss: false },
      team: [{ speciesId: 4, level: 20, xp: 0, shiny: false }],
      inventory: { 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      money: 1000,
      totalKos: 0,
      totalCaptures: 1,
      dexSeen: [4, 16],
      dexCaught: [4],
      dexShiny: [],
      badges: [],
      megaStones: [],
      keyStone: false,
      masterPoints: 0,
      talents: [],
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

describe('reteste revisão 14 — lógica', () => {
  it('offline durante chefe troca treinador por selvagem não capturável como chefe', () => {
    const base = started({ stage: 3, maxStageUnlocked: 3, stageKos: 7 });
    const inBoss = startBoss(base, seededRng(5), 0).state;
    const seeded: GameState = {
      ...inBoss,
      enemy: { ...inBoss.enemy, hp: 1 },
      selectedBall: 'master-ball',
      inventory: { 'master-ball': 1 },
    };
    const { state: after } = applyOffline(seeded, report(), seededRng(9), 1000);
    expect(after.boss).toBeNull();
    expect(after.enemy.boss).toBe(false);
    const lowHp = { ...after, enemy: { ...after.enemy, hp: 0.01 } };
    const clicked = clickAttack(lowHp, seededRng(10), 2000);
    // O KO seguinte é de selvagem comum; nenhuma captura usa o antigo chefe
    // nem mistura o progresso salvo do ginásio (stageKos preservado até o KO).
    expect(clicked.events.some((e) => e.type === 'enemyDefeated' && e.boss)).toBe(false);
    expect(after.stageKos).toBe(7);
  });

  it('captura offline consome estoque, nunca Master Ball, e sem bola não captura', () => {
    const noBalls = started({ stage: 20, maxStageUnlocked: 20, inventory: {}, selectedBall: 'poke-ball' });
    const empty = applyOffline(noBalls, report(), seededRng(3), 1000);
    expect(empty.report.captures).toEqual([]);
    expect(empty.report.ballsUsed).toBe(0);

    const stocked = started({
      stage: 20,
      maxStageUnlocked: 20,
      inventory: { 'poke-ball': 3, 'master-ball': 1 },
      selectedBall: 'master-ball',
    });
    const used = applyOffline(stocked, report(), seededRng(3), 1000);
    expect(used.report.ballsUsed).toBeGreaterThan(0);
    expect(used.report.ballsUsed).toBeLessThanOrEqual(3);
    expect(used.state.inventory['poke-ball']).toBe(3 - used.report.ballsUsed);
    expect(used.state.inventory['master-ball']).toBe(1);
    expect(used.state.selectedBall).toBe('poke-ball');
  });

  it('save sem time válido recupera parceiro ou volta ao inicial sem soft-lock', () => {
    const base = started();
    const fromBox = parseSave(serializeSave({
      ...base,
      team: [{ speciesId: 999, level: 5, xp: 0, shiny: false }],
      box: [{ speciesId: 25, level: 12, xp: 0, shiny: true }],
      partnerIndex: -1,
    } as never, 10), 10);
    expect(fromBox?.team.map((m) => m.speciesId)).toEqual([25]);
    expect(fromBox?.box).toEqual([]);
    expect(fromBox?.partnerIndex).toBe(0);

    const fromDex = parseSave(serializeSave({
      ...base,
      team: [{ speciesId: 999, level: 5, xp: 0, shiny: false }],
      box: [],
      dexCaught: [7],
      starterId: 7,
    } as never, 10), 10);
    expect(fromDex?.team[0].speciesId).toBe(7);
    expect(fromDex?.partnerIndex).toBe(0);

    const noRecord = parseSave(serializeSave({
      ...base,
      team: [{ speciesId: 999, level: 5, xp: 0, shiny: false }],
      box: [],
      dexSeen: [],
      dexCaught: [],
      starterId: 0,
      badges: ['Insígnia da Rocha'],
    } as never, 10), 10);
    expect(noRecord?.started).toBe(false);
    expect(noRecord?.badges).toEqual(['Insígnia da Rocha']);

    const inconsistent = parseSave(serializeSave({
      ...base,
      boss: null,
      enemy: { speciesId: 95, hp: 5, maxHp: 100, shiny: false, level: 14, boss: true },
    }, 10), 10);
    expect(inconsistent?.boss).toBeNull();
    expect(inconsistent?.enemy.boss).toBe(false);
  });

  it('roleta paga não é farm de ₽ e dia vira no horário local', () => {
    const moneyWeight = BALANCE.roulette.prizes
      .filter((p) => p.id === 'money' || p.id === 'money-jackpot')
      .reduce((sum, p) => sum + p.id === 'money-jackpot'
        ? sum + p.weight * BALANCE.roulette.moneyJackpotMultiplier
        : sum + p.weight, 0) / 100;
    const moneyEvKills = moneyWeight * BALANCE.roulette.moneyPrizeKills;
    expect(moneyEvKills).toBeLessThan(BALANCE.roulette.extraCostKills);
    expect(rouletteBatchCost(100, 0, 20)).toBeGreaterThan(
      moneyReward(enemyHp(20)) * moneyEvKills * 100,
    );
    const localLate = new Date(2026, 11, 16, 23, 30).getTime();
    expect(rouletteDayKey(localLate)).toBe('2026-12-16');
  });

  it('standalone de clone limpo não depende de public/sprites nem dist/sprites', () => {
    const script = readFileSync('scripts/package-standalone.mjs', 'utf8');
    expect(script).not.toContain("readFileSync('public/sprites/items/poke-ball.png')");
    expect(script).toContain("readFileSync('index.html'");
    expect(script).toContain("existsSync('dist/sprites')");
  });
});

describe('reteste revisão 14 — UI', () => {
  it('Jornada mostra nome completo da insígnia e Menu mostra build', () => {
    seed({ badges: ['Insígnia da Rocha'] });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Jornada/ }));
    expect(screen.getAllByText('Insígnia da Rocha').length).toBeGreaterThan(0);
    expect(screen.getByText('Insígnia da Cascata')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Menu/ }));
    expect(screen.getByText(APP_VERSION)).toBeTruthy();
  });

  it('busca Pokédex sem resultado explica e limpa', () => {
    seed();
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Pokédex/ }));
    fireEvent.change(screen.getByLabelText('Buscar espécie'), { target: { value: 'Mega' } });
    expect(screen.getByText(/Nenhuma espécie encontrada/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar busca e filtro' }));
    expect(screen.getByTitle('Pidgey')).toBeTruthy();
  });

  it('espécie não vista com pedra não vaza Mega/X/Y', () => {
    seed({
      dexSeen: [4],
      dexCaught: [4],
      megaStones: ['charizardite-x', 'charizardite-y'],
      selectedMegaStone: 'charizardite-x',
      keyStone: true,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Pokédex/ }));
    fireEvent.change(screen.getByLabelText('Buscar espécie'), { target: { value: 'Charizard' } });
    fireEvent.click(screen.getByTitle('???'));
    expect(screen.queryByText(/Mega Stone/)).toBeNull();
    expect(screen.queryByText(/Charizardite/)).toBeNull();
    expect(screen.queryByText(/Mega Charizard/)).toBeNull();
  });

  it('falha de captura mostra toast claro (após a animação)', () => {
    seed({
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 5, boss: false },
      inventory: { 'poke-ball': 1 },
    });
    render(<App />);
    // Força o evento pelo caminho público da store: bola consumida sem sucesso
    // pode depender do RNG, então valida o toast a partir do evento emitido.
    act(() => useGameStore.setState({
      events: [{ seq: 9999, event: {
        type: 'captureAttempt', speciesId: 16, ball: 'poke-ball',
        success: false, shiny: false, isNew: false, toBox: false,
      } }],
    }));
    expect(screen.queryByText(/Pidgey escapou da bola/)).toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getAllByText(/Pidgey escapou da bola/).length).toBeGreaterThanOrEqual(2);
  });

  it('CSS final corrige contraste, detalhe assentado e Menu estável', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const bloco = css.slice(css.indexOf('Reteste revisão 14'));
    expect(bloco).toContain('.meter-strip .meter-hint { color: #d7e6f5');
    expect(bloco).toContain('.dex-detail-sprite .sprite-anchor');
    expect(bloco).toContain('.panel-head');
    expect(bloco).toContain('position: sticky');
    expect(bloco).toContain('.build-version');
    expect(bloco).toContain('prefers-reduced-motion');
  });
});
