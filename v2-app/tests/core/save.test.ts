import { describe, expect, it } from 'vitest';
import { chooseStarter, newGame } from '../../src/core/engine';
import { seededRng } from '../../src/core/rng';
import {
  exportSave,
  previewImport,
  previewImportResult,
  readLegacyPackage,
} from '../../src/platform/savefile';
import {
  SAVE_KEYS,
  SaveStore,
  inspectSave,
  migrateV1,
  parseSave,
  serializeSave,
  type StorageLike,
} from '../../src/platform/storage';

function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

describe('save v3', () => {
  it('serializa e lê de volta com checksum', () => {
    const state = { ...chooseStarter(newGame(0), 7, seededRng(1), 0), money: 1234 };
    const loaded = parseSave(serializeSave(state, 10), 10);
    expect(loaded?.money).toBe(1234);
    expect(loaded?.team[0].speciesId).toBe(7);
    expect(loaded?.schemaVersion).toBe(3);
  });

  it('rejeita save adulterado ou inválido', () => {
    const raw = serializeSave(chooseStarter(newGame(0), 4, seededRng(1), 0), 10).replace(
      '"money":0',
      '"money":999999',
    );
    expect(parseSave(raw)).toBeNull();
    expect(parseSave('não é json')).toBeNull();
    expect(parseSave(null)).toBeNull();
  });

  it('slots alternados: slot corrompido cai para o anterior', () => {
    const storage = memoryStorage();
    const store = new SaveStore(storage);
    const base = chooseStarter(newGame(0), 4, seededRng(1), 0);
    store.save({ ...base, money: 100 }, 1);
    store.save({ ...base, money: 200 }, 2);
    storage.data.set('pokeclicker_v2_save_b', 'corrompido');
    expect(store.load(3)?.money).toBe(100);
  });

  it('migra save da Fase 1 (schema 1) sem perder progresso', () => {
    const v1 = {
      schemaVersion: 1,
      money: 4321,
      masterPoints: 0,
      route: 3,
      routeKos: 2,
      totalKos: 25,
      clickUpgradeLevel: 3,
      partner: { speciesId: 5, level: 18, xp: 10 },
      captured: [4, 5, 16, 25],
      badges: 1,
      runBadges: 1,
      leagueWins: 0,
      runLifetimeMoney: 9000,
      lastSeenAt: 123,
      legacyClaimed: false,
    };
    const envelope = JSON.stringify({
      schemaVersion: 1,
      savedAt: 999,
      checksum: checksum(JSON.stringify(v1)),
      state: v1,
    });
    const migrated = parseSave(envelope, 1000);
    expect(migrated?.schemaVersion).toBe(3);
    expect(migrated?.money).toBe(4321);
    expect(migrated?.stage).toBe(3);
    expect(migrated?.team[0]).toMatchObject({ speciesId: 5, level: 18 });
    expect(migrated?.box.map((m) => m.speciesId)).toEqual(expect.arrayContaining([4, 16, 25]));
    expect(migrated?.badges).toEqual(['Insígnia da Rocha']);
    expect(migrated?.dexCaught).toEqual(expect.arrayContaining([4, 5, 16, 25]));
    expect(migrated?.started).toBe(true);
  });

  it('migrateV1 direto também funciona com campos faltando', () => {
    const migrated = migrateV1({}, 0);
    expect(migrated.started).toBe(true);
    expect(migrated.team).toHaveLength(1);
  });

  it('export/import com prévia', () => {
    const base = chooseStarter(newGame(0), 1, seededRng(1), 0);
    const state = { ...base, badges: ['a', 'b', 'c'], dexCaught: [1, 16], stage: 5 };
    const preview = previewImport(exportSave(state, 5));
    expect(preview?.badges).toBe(3);
    expect(preview?.pokedex).toBe(2);
    expect(preview?.stage).toBe(5);
    expect(previewImport('lixo')).toBeNull();
  });

  it('pacote de legado lê o save antigo com teto de bônus', () => {
    const legacy = readLegacyPackage(
      JSON.stringify({ captured: [1, 4, 7, 25, 999, 'x'], badges: 24 }),
    );
    expect(legacy?.seenIds).toEqual([1, 4, 7, 25]);
    expect(legacy?.welcomeMoney).toBeLessThanOrEqual(50_000);
    expect(readLegacyPackage(null)).toBeNull();
    expect(readLegacyPackage(JSON.stringify({ captured: [], badges: 0 }))).toBeNull();
  });
});

describe('save — robustez Fase 5', () => {
  it('entre dois slots válidos carrega o mais novo, sem rollback', () => {
    const storage = memoryStorage();
    const store = new SaveStore(storage);
    const base = chooseStarter(newGame(0), 4, seededRng(1), 0);
    store.save({ ...base, money: 100 }, 1000); // slot A
    store.save({ ...base, money: 200 }, 2000); // slot B (mais novo)
    const fresh = new SaveStore(storage);
    expect(fresh.load(3000)?.money).toBe(200);
    // Próxima gravação sobrescreve o slot antigo, preservando o novo.
    fresh.save({ ...base, money: 300 }, 4000);
    expect(new SaveStore(storage).load(5000)?.money).toBe(300);
  });

  it('roundtrip de estado rico: pós-Rebirth, stones, talentos, cooldown', () => {
    const base = chooseStarter(newGame(0), 4, seededRng(1), 0);
    const rich = {
      ...base,
      money: 54321,
      masterPoints: 37,
      betweenRuns: true,
      runNumber: 3,
      talents: ['respiro', 'carga-guardada'],
      activeKeystone: 'rotina-de-mestre',
      megaStones: ['charizardite-x', 'beedrillite'],
      keyStone: true,
      selectedMegaStone: 'charizardite-x',
      badges: ['Insígnia da Rocha', 'Insígnia da Cascata'],
      dexCaught: [4, 25, 6],
      dexShiny: [25],
      roulette: { freeReadyAt: 999_999, extrasToday: 7, extrasDay: '2026-12-16' },
      stage: 1,
      maxStageUnlocked: 1,
    };
    const loaded = parseSave(serializeSave(rich as never, 5000), 5000);
    expect(loaded?.masterPoints).toBe(37);
    expect(loaded?.betweenRuns).toBe(true);
    expect(loaded?.runNumber).toBe(3);
    expect(loaded?.talents).toEqual(['respiro', 'carga-guardada']);
    expect(loaded?.megaStones).toEqual(['charizardite-x', 'beedrillite']);
    expect(loaded?.badges).toHaveLength(2);
    expect(loaded?.dexCaught).toEqual([4, 25, 6]);
    expect(loaded?.roulette.freeReadyAt).toBe(999_999);
    expect(loaded?.roulette.extrasToday).toBe(7);
  });

  it('sanitize corta absurdos sem apagar a coleção', () => {
    const base = chooseStarter(newGame(0), 4, seededRng(1), 0);
    const absurd = {
      ...base,
      money: -500,
      masterPoints: -3,
      megaMeter: 450,
      dexCaught: [4, 9999, 4, -1, 25],
      inventory: { ...base.inventory, 'poke-ball': -10 },
      selectedBall: 'bola-inventada',
      team: [
        { speciesId: 9999, level: Number.NaN, xp: -5, shiny: false },
        { speciesId: 6, level: 50, xp: 10, shiny: true },
      ],
      partnerIndex: 9,
    };
    const loaded = parseSave(serializeSave(absurd as never, 10), 10);
    expect(loaded?.money).toBe(0);
    expect(loaded?.masterPoints).toBe(0);
    expect(loaded?.megaMeter).toBe(100);
    expect(loaded?.dexCaught).toEqual([4, 25]);
    expect(loaded?.inventory['poke-ball']).toBe(0);
    expect(loaded?.selectedBall).toBe('poke-ball');
    expect(loaded?.team.map((m) => m.speciesId)).toEqual([6]);
    expect(loaded?.partnerIndex).toBe(0);
  });

  it('falha de escrita (quota/privado) não derruba a sessão', () => {
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const store = new SaveStore(storage);
    const base = chooseStarter(newGame(0), 4, seededRng(1), 0);
    expect(() => store.save(base, 1)).not.toThrow();
    expect(store.save(base, 1)).toBe(false);
    expect(store.load(2)).toBeNull();
  });

  it('ambos os slots corrompidos: load null, boot limpo sem travar', () => {
    const storage = memoryStorage();
    storage.data.set('pokeclicker_v2_save_a', '{"quebrado":');
    storage.data.set('pokeclicker_v2_save_b', 'lixo');
    expect(new SaveStore(storage).load(10)).toBeNull();
  });
});

describe('save — escrita segura', () => {
  function richState(money = 987_654) {
    const base = chooseStarter(newGame(0), 4, seededRng(7), 0);
    return {
      ...base,
      money,
      masterPoints: 42,
      team: [{ speciesId: 6, level: 88, xp: 123, shiny: true }],
      box: [
        { speciesId: 151, level: 100, xp: 0, shiny: true },
        { speciesId: 25, level: 55, xp: 10, shiny: false },
      ],
      partnerIndex: 0,
      dexSeen: [4, 6, 25, 151],
      dexCaught: [4, 6, 25, 151],
      dexShiny: [6, 151],
      badges: ['Insígnia da Rocha', 'Insígnia da Cascata'],
      megaStones: ['charizardite-x', 'beedrillite'],
      keyStone: true,
      teamPresets: [
        { speciesIds: [6, 25], partnerSpeciesId: 6 },
        null,
      ],
    };
  }

  function expectCollectionPreserved(state: ReturnType<typeof richState> | null) {
    expect(state?.dexCaught).toEqual([4, 6, 25, 151]);
    expect(state?.dexShiny).toEqual([6, 151]);
    expect(state?.badges).toEqual(['Insígnia da Rocha', 'Insígnia da Cascata']);
    expect(state?.megaStones).toEqual(['charizardite-x', 'beedrillite']);
    expect(state?.team).toEqual([
      expect.objectContaining({ speciesId: 6, level: 88, shiny: true }),
    ]);
    expect(state?.box.map((member) => member.speciesId)).toEqual([151, 25]);
    expect(state?.teamPresets[0]).toEqual({
      speciesIds: [6, 25],
      partnerSpeciesId: 6,
    });
  }

  function futureRaw(state: ReturnType<typeof richState>, savedAt: number): string {
    const futureState = { ...state, schemaVersion: 4, campoFuturo: { colecao: [151] } };
    return JSON.stringify({
      schemaVersion: 4,
      savedAt,
      checksum: checksum(JSON.stringify(futureState)),
      state: futureState,
    });
  }

  it('quota retorna false, não alterna slot e preserva o último save bom', () => {
    const data = new Map<string, string>();
    let failWrites = false;
    const storage: StorageLike = {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => {
        if (failWrites) throw new Error('QuotaExceededError');
        data.set(key, value);
      },
    };
    const store = new SaveStore(storage);
    const rich = richState();

    expect(store.save({ ...rich, money: 100 }, 1_000)).toBe(true); // A
    expect(store.save({ ...rich, money: 200 }, 2_000)).toBe(true); // B, último bom
    failWrites = true;
    expect(store.save({ ...rich, money: 300 }, 3_000)).toBe(false); // tentaria A
    expect(new SaveStore(storage).load(3_500)?.money).toBe(200);

    failWrites = false;
    // Como a falha não alternou, a recuperação sobrescreve A e mantém B.
    expect(store.save({ ...rich, money: 400 }, 4_000)).toBe(true);
    expect(parseSave(data.get(SAVE_KEYS[1]) ?? null, 4_500)?.money).toBe(200);
    data.set(SAVE_KEYS[0], 'corrompido depois');
    const recovered = new SaveStore(storage).load(5_000);
    expect(recovered?.money).toBe(200);
    expectCollectionPreserved(recovered as ReturnType<typeof richState>);
  });

  it('saveBoth grava o mesmo envelope nos dois slots sem ressurreição', () => {
    const storage = memoryStorage();
    const store = new SaveStore(storage);
    const old = richState(111);
    const imported = richState(222);

    expect(store.save(old, 1_000)).toBe(true);
    expect(store.save({ ...old, money: 112 }, 2_000)).toBe(true);
    expect(store.saveBoth(imported, 3_000)).toBe(true);
    expect(storage.data.get(SAVE_KEYS[0])).toBe(storage.data.get(SAVE_KEYS[1]));

    const slotB = storage.data.get(SAVE_KEYS[1])!;
    storage.data.set(SAVE_KEYS[0], 'corrompido');
    expectCollectionPreserved(
      new SaveStore(storage).load(4_000) as ReturnType<typeof richState>,
    );
    expect(new SaveStore(storage).load(4_000)?.money).toBe(222);

    storage.data.set(SAVE_KEYS[0], slotB);
    storage.data.set(SAVE_KEYS[1], 'corrompido');
    expect(new SaveStore(storage).load(5_000)?.money).toBe(222);
  });

  it('saveBoth com falha parcial restaura o primeiro slot e retorna false', () => {
    const data = new Map<string, string>();
    let failSlotB = false;
    const storage: StorageLike = {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => {
        if (failSlotB && key === SAVE_KEYS[1]) throw new Error('QuotaExceededError');
        data.set(key, value);
      },
    };
    const store = new SaveStore(storage);
    const old = richState(111);
    expect(store.save(old, 1_000)).toBe(true);
    expect(store.save({ ...old, money: 112 }, 2_000)).toBe(true);
    const previousA = data.get(SAVE_KEYS[0]);
    const previousB = data.get(SAVE_KEYS[1]);

    failSlotB = true;
    expect(store.saveBoth(richState(999), 3_000)).toBe(false);
    expect(data.get(SAVE_KEYS[0])).toBe(previousA);
    expect(data.get(SAVE_KEYS[1])).toBe(previousB);
    expect(new SaveStore(storage).load(4_000)?.money).toBe(112);
  });

  it('saveBoth com slot A vazio e falha no B remove o envelope novo (reset não apaga coleção)', () => {
    const data = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => {
        if (key === SAVE_KEYS[1]) throw new Error('QuotaExceededError');
        data.set(key, value);
      },
      removeItem: (key) => void data.delete(key),
    };
    const old = richState(112);
    // Só o slot B tem save; o A nunca foi gravado (previous[0] === null).
    data.set(SAVE_KEYS[1], serializeSave(old, 2_000));
    const previousB = data.get(SAVE_KEYS[1]);

    const store = new SaveStore(storage);
    expect(store.load(2_500)?.money).toBe(112);
    // Reset: estado novo sem coleção, savedAt maior que o do slot B.
    const reset = { ...richState(0), box: [], dexSeen: [], dexCaught: [], dexShiny: [] };
    expect(store.saveBoth(reset, 3_000)).toBe(false);

    // Sem o rollback, o envelope do reset ficaria no A e venceria no reload.
    expect(data.has(SAVE_KEYS[0])).toBe(false);
    expect(data.get(SAVE_KEYS[1])).toBe(previousB);
    const reloaded = new SaveStore(storage).load(4_000);
    expect(reloaded?.money).toBe(112);
    expectCollectionPreserved(reloaded as ReturnType<typeof richState>);
  });

  it('saveBoth com slot A vazio e storage sem removeItem invalida o envelope novo', () => {
    const data = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => {
        if (key === SAVE_KEYS[1]) throw new Error('QuotaExceededError');
        data.set(key, value);
      },
      // sem removeItem: fake antigo / storage mínimo
    };
    data.set(SAVE_KEYS[1], serializeSave(richState(112), 2_000));

    const store = new SaveStore(storage);
    expect(store.saveBoth(richState(999), 3_000)).toBe(false);
    expect(parseSave(data.get(SAVE_KEYS[0]) ?? null, 3_500)).toBeNull();
    const reloaded = new SaveStore(storage).load(4_000);
    expect(reloaded?.money).toBe(112);
    expectCollectionPreserved(reloaded as ReturnType<typeof richState>);
  });

  it('saveBoth re-inspeciona os slots: schema futuro gravado por outra aba após o boot bloqueia', () => {
    const storage = memoryStorage();
    const store = new SaveStore(storage);
    const old = richState(111);
    expect(store.save(old, 1_000)).toBe(true); // A
    expect(store.save({ ...old, money: 112 }, 2_000)).toBe(true); // B
    expect(store.load(2_500)?.money).toBe(112);
    expect(store.hasProtectedFutureSave()).toBe(false);

    // Outra aba (build novo) grava schema 4 no slot B depois do boot.
    const future = futureRaw({ ...old, money: 777 }, 2_800);
    storage.data.set(SAVE_KEYS[1], future);
    const previousA = storage.data.get(SAVE_KEYS[0]);

    expect(store.saveBoth(richState(999), 3_000)).toBe(false);
    expect(storage.data.get(SAVE_KEYS[0])).toBe(previousA);
    expect(storage.data.get(SAVE_KEYS[1])).toBe(future);
    expect(store.hasProtectedFutureSave()).toBe(true);
    expect(store.protectedFutureSlotCount()).toBe(1);
  });

  it('schema futuro é recusado no parse e no import, sem rebaixar coleção', () => {
    const rich = richState();
    const raw = futureRaw(rich, 10_000);
    expect(inspectSave(raw, 11_000)).toMatchObject({
      kind: 'future-schema',
      schemaVersion: 4,
    });
    expect(parseSave(raw, 11_000)).toBeNull();

    const code = btoa(unescape(encodeURIComponent(raw)));
    expect(previewImport(code)).toBeNull();
    expect(previewImportResult(code)).toEqual({
      ok: false,
      reason: 'future-schema',
    });

    // Mesmo se só o estado anunciar schema futuro, não sanitiza por cima.
    const stateOnlyFuture = { ...rich, schemaVersion: 99 };
    const rawStateOnly = JSON.stringify({
      schemaVersion: 3,
      savedAt: 12_000,
      checksum: checksum(JSON.stringify(stateOnlyFuture)),
      state: stateOnlyFuture,
    });
    expect(inspectSave(rawStateOnly, 13_000).kind).toBe('future-schema');
  });

  it('slot futuro fica intocado enquanto o slot atual carrega e grava', () => {
    const storage = memoryStorage();
    const rich = richState(555);
    const future = futureRaw({ ...rich, money: 777 }, 9_000);
    storage.data.set(SAVE_KEYS[0], serializeSave(rich, 1_000));
    storage.data.set(SAVE_KEYS[1], future);

    const store = new SaveStore(storage);
    const loaded = store.load(10_000);
    expect(loaded?.money).toBe(555);
    expectCollectionPreserved(loaded as ReturnType<typeof richState>);
    expect(store.hasProtectedFutureSave()).toBe(true);

    expect(store.save({ ...rich, money: 556 }, 11_000)).toBe(true);
    expect(store.save({ ...rich, money: 557 }, 12_000)).toBe(true);
    expect(storage.data.get(SAVE_KEYS[1])).toBe(future);
    expect(parseSave(storage.data.get(SAVE_KEYS[0]) ?? null, 12_500)?.money).toBe(557);

    const currentA = storage.data.get(SAVE_KEYS[0]);
    expect(store.saveBoth(richState(999), 13_000)).toBe(false);
    expect(storage.data.get(SAVE_KEYS[0])).toBe(currentA);
    expect(storage.data.get(SAVE_KEYS[1])).toBe(future);
  });

  it('dois slots futuros: load null e nenhuma escrita apaga o progresso novo', () => {
    const storage = memoryStorage();
    const futureA = futureRaw(richState(100), 1_000);
    const futureB = futureRaw(richState(200), 2_000);
    storage.data.set(SAVE_KEYS[0], futureA);
    storage.data.set(SAVE_KEYS[1], futureB);

    const store = new SaveStore(storage);
    expect(store.load(3_000)).toBeNull();
    expect(store.protectedFutureSlotCount()).toBe(2);
    expect(store.save(richState(300), 4_000)).toBe(false);
    expect(store.saveBoth(richState(300), 4_000)).toBe(false);
    expect(storage.data.get(SAVE_KEYS[0])).toBe(futureA);
    expect(storage.data.get(SAVE_KEYS[1])).toBe(futureB);
  });
});
