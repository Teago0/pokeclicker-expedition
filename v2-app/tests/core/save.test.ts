import { describe, expect, it } from 'vitest';
import { chooseStarter, newGame } from '../../src/core/engine';
import { seededRng } from '../../src/core/rng';
import { exportSave, previewImport, readLegacyPackage } from '../../src/platform/savefile';
import {
  SaveStore,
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
    expect(store.load(2)).toBeNull();
  });

  it('ambos os slots corrompidos: load null, boot limpo sem travar', () => {
    const storage = memoryStorage();
    storage.data.set('pokeclicker_v2_save_a', '{"quebrado":');
    storage.data.set('pokeclicker_v2_save_b', 'lixo');
    expect(new SaveStore(storage).load(10)).toBeNull();
  });
});
