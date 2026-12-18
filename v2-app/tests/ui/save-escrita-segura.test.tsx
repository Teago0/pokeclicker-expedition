// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseStarter, newGame } from '../../src/core/engine';
import { seededRng } from '../../src/core/rng';
import type { GameState } from '../../src/core/types';
import { SAVE_KEYS, parseSave, serializeSave } from '../../src/platform/storage';

const BOOT_NOW = new Date('2026-12-17T20:00:00-03:00').getTime();

function richState(overrides: Partial<GameState> = {}): GameState {
  const base = chooseStarter(newGame(BOOT_NOW), 4, seededRng(11), BOOT_NOW);
  return {
    ...base,
    started: true,
    starterId: 4,
    money: 123_456,
    team: [{ speciesId: 6, level: 100, xp: 0, shiny: true }],
    box: [{ speciesId: 151, level: 100, xp: 0, shiny: true }],
    partnerIndex: 0,
    dexSeen: [4, 6, 151],
    dexCaught: [4, 6, 151],
    dexShiny: [6, 151],
    badges: ['Insígnia da Rocha'],
    megaStones: ['charizardite-x'],
    keyStone: true,
    inventory: {
      ...base.inventory,
      'poke-ball': 99,
      'great-ball': 20,
      'ultra-ball': 10,
      'master-ball': 1,
    },
    selectedBall: 'poke-ball',
    lastSeenAt: BOOT_NOW,
    ...overrides,
  };
}

async function importFreshStore() {
  vi.resetModules();
  return import('../../src/store/gameStore');
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(BOOT_NOW);
  setVisibility('visible');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.clear();
  setVisibility('visible');
});

describe('escrita segura de save na store', () => {
  it('offline de boot persiste imediatamente e não duplica no reload', async () => {
    const seeded = richState({ lastSeenAt: BOOT_NOW - 2 * 60 * 60 * 1000 });
    localStorage.setItem(SAVE_KEYS[0], serializeSave(seeded, seeded.lastSeenAt));

    const first = await importFreshStore();
    const firstState = first.useGameStore.getState().state;
    expect(first.useGameStore.getState().offlineReport?.kills).toBeGreaterThan(0);
    expect(firstState.money).toBeGreaterThan(seeded.money);
    expect(firstState.lastSeenAt).toBe(BOOT_NOW);

    const persisted = [SAVE_KEYS[0], SAVE_KEYS[1]]
      .map((key) => parseSave(localStorage.getItem(key), BOOT_NOW))
      .find((state) => state?.lastSeenAt === BOOT_NOW);
    expect(persisted?.money).toBe(firstState.money);
    expect(persisted?.dexCaught).toEqual(firstState.dexCaught);
    expect(persisted?.dexCaught).toEqual(expect.arrayContaining([4, 6, 151]));
    expect(persisted?.dexShiny).toEqual(expect.arrayContaining([6, 151]));
    expect(persisted?.megaStones).toEqual(['charizardite-x']);

    const second = await importFreshStore();
    expect(second.useGameStore.getState().offlineReport).toBeNull();
    expect(second.useGameStore.getState().state.money).toBe(firstState.money);
    expect(second.useGameStore.getState().state.dexCaught).toEqual(firstState.dexCaught);
  });

  it('pagehide e visibility hidden fazem flush; visible não grava', async () => {
    const { startLoop, useGameStore } = await importFreshStore();
    const state = richState();
    useGameStore.setState({
      adm: false,
      toast: null,
      uiPaused: true,
      uiPauseOwners: { teste: 1 },
      state,
    });
    const originalSetItem = Storage.prototype.setItem;
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(function (this: Storage, key: string, value: string) {
        return originalSetItem.call(this, key, value);
      });
    const stop = startLoop();
    try {
      setVisibility('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(
        setItem.mock.calls.filter(([key]) => SAVE_KEYS.includes(key as never)),
      ).toHaveLength(0);

      setVisibility('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
      expect(
        setItem.mock.calls.filter(([key]) => SAVE_KEYS.includes(key as never)),
      ).toHaveLength(1);

      window.dispatchEvent(new Event('pagehide'));
      expect(
        setItem.mock.calls.filter(([key]) => SAVE_KEYS.includes(key as never)),
      ).toHaveLength(2);
      const saved = [SAVE_KEYS[0], SAVE_KEYS[1]]
        .map((key) => parseSave(localStorage.getItem(key), BOOT_NOW))
        .find(Boolean);
      expect(saved?.dexCaught).toEqual([4, 6, 151]);
    } finally {
      stop();
    }
  });

  it('flush cancela debounce pendente sem escrita dupla', async () => {
    const { startLoop, useGameStore } = await importFreshStore();
    useGameStore.setState({
      adm: false,
      toast: null,
      uiPaused: true,
      uiPauseOwners: { teste: 1 },
      state: richState(),
    });
    const originalSetItem = Storage.prototype.setItem;
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(function (this: Storage, key: string, value: string) {
        return originalSetItem.call(this, key, value);
      });
    const stop = startLoop();
    try {
      useGameStore.getState().setBall('great-ball'); // agenda autosave em 3 s
      window.dispatchEvent(new Event('pagehide'));
      const writesAfterFlush = setItem.mock.calls.filter(([key]) =>
        SAVE_KEYS.includes(key as never),
      ).length;
      expect(writesAfterFlush).toBe(1);
      vi.advanceTimersByTime(3_000);
      expect(
        setItem.mock.calls.filter(([key]) => SAVE_KEYS.includes(key as never)),
      ).toHaveLength(writesAfterFlush);
    } finally {
      stop();
    }
  });

  it('falha de quota avisa uma vez por sessão', async () => {
    const { flushSave, useGameStore } = await importFreshStore();
    useGameStore.setState({ adm: false, toast: null, state: richState() });
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (SAVE_KEYS.includes(key as never)) throw new Error('QuotaExceededError');
      return originalSetItem.call(this, key, value);
    });

    expect(flushSave()).toBe(false);
    expect(useGameStore.getState().toast).toMatch(/Não consegui salvar/);
    useGameStore.setState({ toast: null });
    expect(flushSave()).toBe(false);
    expect(useGameStore.getState().toast).toBeNull();
  });

  it('import e reset confirmam os dois slots antes de trocar o estado', async () => {
    const { useGameStore } = await importFreshStore();
    useGameStore.setState({
      adm: false,
      toast: null,
      state: richState({ money: 111 }),
    });

    const imported = richState({ money: 222 });
    expect(useGameStore.getState().importState(imported)).toBe(true);
    expect(useGameStore.getState().state.money).toBe(222);
    expect(localStorage.getItem(SAVE_KEYS[0])).toBe(localStorage.getItem(SAVE_KEYS[1]));
    expect(parseSave(localStorage.getItem(SAVE_KEYS[0]), BOOT_NOW)?.dexShiny).toEqual([
      6, 151,
    ]);

    expect(useGameStore.getState().resetGame()).toBe(true);
    expect(useGameStore.getState().state.started).toBe(false);
    expect(localStorage.getItem(SAVE_KEYS[0])).toBe(localStorage.getItem(SAVE_KEYS[1]));
    expect(parseSave(localStorage.getItem(SAVE_KEYS[1]), BOOT_NOW)?.started).toBe(false);
  });

  it('import que não persiste mantém o estado atual', async () => {
    const { useGameStore } = await importFreshStore();
    useGameStore.setState({
      adm: false,
      toast: null,
      state: richState({ money: 111 }),
    });
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (SAVE_KEYS.includes(key as never)) throw new Error('QuotaExceededError');
      return originalSetItem.call(this, key, value);
    });

    expect(useGameStore.getState().importState(richState({ money: 999 }))).toBe(false);
    expect(useGameStore.getState().state.money).toBe(111);
    expect(useGameStore.getState().state.dexCaught).toEqual([4, 6, 151]);
    expect(useGameStore.getState().toast).toMatch(/Não consegui salvar/);
  });
});
