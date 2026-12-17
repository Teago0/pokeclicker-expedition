import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { previewImport } from '../../src/platform/savefile';
import { SaveStore, parseSave, serializeSave, type StorageLike } from '../../src/platform/storage';
import type { GameState } from '../../src/core/types';

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), '../fixtures');
const NOW = 1_766_000_000_000;

const FIXTURES = [
  'save-rev21-inicio.json',
  'save-rev21-meio.json',
  'save-rev21-fim.json',
  'save-rev21-chefe.json',
  'save-rev21-time-vazio.json',
  'save-rev21-so-dex.json',
  'save-rev21-caixa-500.json',
] as const;

function rawFixture(name: string): string {
  return readFileSync(join(fixturesDir, name), 'utf8').trim();
}

function fixtureState(name: string): GameState {
  const envelope = JSON.parse(rawFixture(name)) as { state: GameState };
  return envelope.state;
}

function expectSuperset<T>(loaded: readonly T[], saved: readonly T[], label: string) {
  for (const item of saved) {
    expect(loaded, `${label} perdeu ${String(item)}`).toContain(item);
  }
}

function expectCollectionPreserved(loaded: GameState, saved: GameState) {
  expectSuperset(loaded.dexCaught, saved.dexCaught, 'dexCaught');
  expectSuperset(loaded.dexShiny, saved.dexShiny, 'dexShiny');
  expectSuperset(loaded.badges, saved.badges, 'badges');
  expectSuperset(loaded.megaStones, saved.megaStones, 'megaStones');
}

function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

describe('fixtures de save da revisão 21 — contrato de preservação', () => {
  it.each(FIXTURES)('%s carrega sem perder coleção', (name) => {
    const saved = fixtureState(name);
    const loaded = parseSave(rawFixture(name), NOW);
    expect(loaded, `${name} não carregou (checksum/schema?)`).not.toBeNull();
    expect(loaded!.schemaVersion).toBe(3);
    expect(loaded!.started).toBe(true);
    expect(loaded!.team.length).toBeGreaterThan(0);
    expectCollectionPreserved(loaded!, saved);
  });

  it.each(FIXTURES)('%s tem roundtrip load → save → load estável', (name) => {
    const saved = fixtureState(name);
    const first = parseSave(rawFixture(name), NOW)!;
    const second = parseSave(serializeSave(first, NOW + 1_000), NOW + 1_000)!;
    expectCollectionPreserved(second, saved);
    expect(second.team.map((m) => m.speciesId)).toEqual(first.team.map((m) => m.speciesId));
    expect(second.box).toHaveLength(first.box.length);
  });

  it('fim: coleção sagrada completa atravessa o load', () => {
    const loaded = parseSave(rawFixture('save-rev21-fim.json'), NOW)!;
    expect(loaded.dexCaught).toHaveLength(151);
    expect(loaded.dexShiny.length).toBeGreaterThanOrEqual(8);
    expect(loaded.badges).toHaveLength(8);
    expect(loaded.megaStones).toHaveLength(17);
    expect(loaded.keyStone).toBe(true);
    expect(loaded.betweenRuns).toBe(true);
    expect(loaded.runNumber).toBe(3);
    expect(loaded.runLeagueWon).toBe(true);
  });

  it('chefe: batalha em andamento sobrevive ao sanitize', () => {
    const loaded = parseSave(rawFixture('save-rev21-chefe.json'), NOW)!;
    expect(loaded.boss).toMatchObject({ stageIndex: 6, kind: 'gym', queue: [121] });
    expect(loaded.enemy).toMatchObject({ speciesId: 120, boss: true });
  });

  it('time vazio recupera parceiro da Caixa sem apagar a coleção', () => {
    const saved = fixtureState('save-rev21-time-vazio.json');
    const loaded = parseSave(rawFixture('save-rev21-time-vazio.json'), NOW)!;
    expect(loaded.team).toHaveLength(1);
    expect(loaded.team[0].speciesId).toBe(25);
    expect(loaded.team[0].shiny).toBe(true);
    expect(loaded.box).toHaveLength(saved.box.length - 1);
    expectCollectionPreserved(loaded, saved);
  });

  it('só Pokédex recupera parceiro sem inventar perda', () => {
    const saved = fixtureState('save-rev21-so-dex.json');
    const loaded = parseSave(rawFixture('save-rev21-so-dex.json'), NOW)!;
    expect(loaded.team).toHaveLength(1);
    expect(saved.dexCaught).toContain(loaded.team[0].speciesId);
    expectCollectionPreserved(loaded, saved);
  });

  it('Caixa com 500 membros carrega inteira, duplicatas incluídas', () => {
    const loaded = parseSave(rawFixture('save-rev21-caixa-500.json'), NOW)!;
    expect(loaded.box).toHaveLength(500);
    expect(loaded.dexCaught).toHaveLength(151);
  });

  it('slot novo corrompido cai para a fixture antiga com coleção intacta', () => {
    const storage = memoryStorage();
    storage.data.set('pokeclicker_v2_save_a', rawFixture('save-rev21-meio.json'));
    storage.data.set('pokeclicker_v2_save_b', '{"corrompido":');
    const loaded = new SaveStore(storage).load(NOW)!;
    expectCollectionPreserved(loaded, fixtureState('save-rev21-meio.json'));
    expect(loaded.badges).toHaveLength(3);
  });

  it('código de export da rev21 importa com a mesma coleção', () => {
    const code = readFileSync(join(fixturesDir, 'save-rev21-export-meio.txt'), 'utf8').trim();
    const preview = previewImport(code);
    expect(preview).not.toBeNull();
    expect(preview!.badges).toBe(3);
    expect(preview!.pokedex).toBe(fixtureState('save-rev21-meio.json').dexCaught.length);
    expectCollectionPreserved(preview!.state, fixtureState('save-rev21-meio.json'));
  });

  it('fixture adulterada à mão é rejeitada pelo checksum', () => {
    const raw = rawFixture('save-rev21-meio.json').replace('"money":987654', '"money":1');
    expect(parseSave(raw, NOW)).toBeNull();
  });
});
