import { describe, it, expect, beforeEach } from 'vitest';
import { KANTO_ROUTES } from '../src/data/kantoCampaign';
import { KANTO_POKEDEX, getPokemonGeneration } from '../src/data/kantoPokedex';
import {
  MEGA_PARTNER_MAX_CONTENT_HEIGHT,
  MEGA_PARTNER_MAX_CONTENT_WIDTH,
  MEGA_STONES,
  PARTNER_ARENA_SPRITE_BOX,
  createMegaActivation,
  getActiveMegaStone,
  getMegaPartnerSpriteContentSize,
  getMegaStoneForPokemon,
  isFinalEvolution,
  isMegaEvolutionUnlocked,
  isPartnerSwitchBlockedByMega,
} from '../src/data/systemsData';
import { HELD_ITEMS, SKILL_TREE_NODES } from '../src/data/shopAndSkills';
import {
  applySquadEvolution,
  calculateOfflineProgress,
  computeCombatStats,
  createInitialState,
  createStateAfterRebirth,
  exportSaveString,
  formatNumber,
  getAutoAdvanceRouteTarget,
  getBulkHelperPurchase,
  getBulkPartnerTrainPurchase,
  getSquadXpForNextLevel,
  importSaveString,
  loadGameState,
  resolvePartnerEvolution,
  sanitizeState,
  saveGameState,
  syncPartnerSquadState,
  SAVE_KEY,
  BACKUP_SAVE_KEY,
  CURRENT_SAVE_VERSION,
} from '../src/utils/gameMath';
import { shouldShowPartnerHpPlate } from '../src/utils/battleSystems';
import { getNextGoal, isBattleTowerUnlocked } from '../src/utils/nextGoal';
import {
  CONSTELLATION_MAX_ZOOM,
  CONSTELLATION_MIN_ZOOM,
  CONSTELLATION_WORLD_H,
  CONSTELLATION_WORLD_W,
  computeConstellationFitZoom,
  constellationWorldCenterOnCanvas,
  normalizeConstellationWheelDelta,
  zoomConstellationAtCursor,
} from '../src/utils/constellationView';

function mockLocalStorage() {
  const store: Record<string, string> = {};
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = String(v);
    },
    removeItem: (k: string) => {
      delete store[k];
    },
    clear: () => {
      for (const k of Object.keys(store)) delete store[k];
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
    get length() {
      return Object.keys(store).length;
    },
  };
  return store;
}

describe('formatNumber (P-12 / U-07)', () => {
  it('formats numbers below 10.000 using pt-BR locale', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(999)).toBe('999');
    expect(formatNumber(9999)).toBe('9.999');
  });

  it('formats compact numbers with comma decimal and strips trailing zeros', () => {
    expect(formatNumber(10_000)).toBe('10K');
    expect(formatNumber(100_000)).toBe('100K');
    expect(formatNumber(999_999)).toBe('1000K');
    expect(formatNumber(1_000_000)).toBe('1M');
    expect(formatNumber(1_500_000)).toBe('1,5M');
    expect(formatNumber(50_000_000)).toBe('50M');
    expect(formatNumber(1_000_000_000)).toBe('1B');
    expect(formatNumber(1e12)).toBe('1T');
    expect(formatNumber(1e15)).toBe('1Qa');
  });

  it('supports scientific notation and invalid numbers safely', () => {
    expect(formatNumber(1_500_000, 'scientific')).toBe('1,5e6');
    expect(formatNumber(Number.NaN)).toBe('0');
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('0');
  });

  it('strips trailing zeros in scientific notation (sessão noturna)', () => {
    expect(formatNumber(100_000, 'scientific')).toBe('1e5');
    expect(formatNumber(12_300_000, 'scientific')).toBe('1,23e7');
    expect(formatNumber(1e36)).toBe('1e36');
    expect(formatNumber(-1_500_000, 'scientific')).toBe('-1,5e6');
  });
});

describe('applySquadEvolution (L-03)', () => {
  it('preserves squad level, xp, held item, and grants 2.5x evolvedSquadIds via stone', () => {
    const base = createInitialState();
    base.capturedSpecies = { 25: 1 };
    base.squad = [25];
    base.squadLevels = { 25: 18 };
    base.squadXp = { 25: 120 };
    base.equippedHeldItems = { 25: 'magnet' };
    base.stones['thunder-stone'] = 1;
    base.activePartnerId = 25;

    const next = applySquadEvolution(base, 25, 26, { stoneId: 'thunder-stone' });
    expect(next.stones['thunder-stone']).toBe(0);
    expect(next.squad).toEqual([26]);
    expect(next.squadLevels[26]).toBe(18);
    expect(next.squadXp[26]).toBe(120);
    expect(next.equippedHeldItems[26]).toBe('magnet');
    expect(next.evolvedSquadIds).toContain(26);
    expect(next.activePartnerId).toBe(26);
    expect(next.capturedSpecies[26]).toBe(1);
    expect(next.seenSpecies[26]).toBe(1);
  });

  it('prevents evolution when stone stock is 0 or species not captured', () => {
    const base = createInitialState();
    const res = applySquadEvolution(base, 25, 26, { stoneId: 'thunder-stone' });
    expect(res).toBe(base);
  });
});

describe('computeCombatStats (L-08 / L-09)', () => {
  it('stacks crit_mult upgrades even when Golpe Devastador keystone is active (L-09)', () => {
    const base = createInitialState();
    base.skillTree = {
      'center-root': 1,
      'n-3': 1,
    };
    base.purchasedUpgrades = ['scope-lens'];
    const stats = computeCombatStats(base);
    expect(stats.critMultiplier).toBeGreaterThan(5.0);
  });

  it('zeros DPS of paralyzed squad slot during Lt. Surge field effect (L-08)', () => {
    const base = createInitialState();
    base.autoClickerLevel = 1;
    base.squad = [4, 25];
    base.squadLevels = { 4: 10, 25: 10 };

    const normal = computeCombatStats(base, [], undefined, null);
    const para0 = computeCombatStats(base, [], undefined, 0);

    expect(normal.squadBreakdown[0].dps).toBeGreaterThan(0);
    expect(para0.squadBreakdown[0].dps).toBe(0);
    expect(para0.squadBreakdown[1].dps).toBeGreaterThan(0);
    expect(para0.totalDps).toBeLessThan(normal.totalDps);
  });
});

describe('createStateAfterRebirth (L-04)', () => {
  it('resets run state while preserving pokedex, squad, stones, and adding MP', () => {
    const base = createInitialState();
    base.money = 999999;
    base.badges = ['pewter-gym', 'cerulean-gym'];
    base.capturedSpecies = { 4: 2, 25: 1 };
    base.stones['fire-stone'] = 2;
    base.masterPoints = 10;
    base.totalRebirths = 1;

    const after = createStateAfterRebirth(base, 25);
    expect(after.money).toBe(0);
    expect(after.badges).toEqual([]);
    expect(after.starterLevel).toBe(5);
    expect(after.masterPoints).toBe(35);
    expect(after.totalRebirths).toBe(2);
    expect(after.capturedSpecies).toEqual({ 4: 2, 25: 1 });
    expect(after.stones['fire-stone']).toBe(2);
  });
});

describe('Persistence, Migration & Sanitization (L-01 / L-11)', () => {
  beforeEach(() => {
    mockLocalStorage();
  });

  it('persists freeSpinReadyAt inside GameState (L-01)', () => {
    const state = createInitialState();
    state.freeSpinReadyAt = 1790000000000;
    const exported = exportSaveString(state);
    const imported = importSaveString(exported);
    expect(imported?.freeSpinReadyAt).toBe(1790000000000);
    expect(imported?.saveVersion).toBe(CURRENT_SAVE_VERSION);
  });

  it('sanitizes negative/NaN values and out-of-range routes', () => {
    const bad = createInitialState();
    bad.money = -500;
    bad.questPoints = Number.NaN;
    bad.currentRouteIndex = 999;
    bad.unlockedRouteIndex = -3;

    const clean = sanitizeState(bad);
    expect(clean.money).toBe(0);
    expect(clean.questPoints).toBe(0);
    expect(clean.currentRouteIndex).toBeLessThan(KANTO_ROUTES.length);
    expect(clean.unlockedRouteIndex).toBeGreaterThanOrEqual(clean.currentRouteIndex);
    expect(clean.ownedMegaStones).toEqual([]);
    expect(clean.claimedRegionStarters).toEqual(['kanto']);
  });

  it('falls back to backup save if primary localStorage JSON is corrupted', () => {
    const valid = createInitialState();
    valid.money = 12345;
    saveGameState(valid);
    localStorage.setItem(BACKUP_SAVE_KEY, JSON.stringify(valid));
    localStorage.setItem(SAVE_KEY, '{corrupted json!!!');

    const loaded = loadGameState();
    expect(loaded.money).toBe(12345);
  });
});

describe('O(1) Geometric Bulk Purchases (P-04)', () => {
  it('computes partner train bulk MAX within budget', () => {
    const res = getBulkPartnerTrainPurchase(1, 500, 'MAX', 0);
    expect(res.count).toBeGreaterThan(1);
    expect(res.totalCost).toBeLessThanOrEqual(500);
  });

  it('computes helper bulk 10x cost and DPS gain cleanly', () => {
    const helper = {
      id: 'pidgey-scout',
      name: 'Pidgey Batedor',
      pokemonId: 16,
      type: 'Voador' as const,
      baseCost: 50,
      baseDps: 4,
      unlockRouteOrder: 1,
      description: 'Test',
    };
    const res = getBulkHelperPurchase(helper, 0, 100000, 10, 0);
    expect(res.count).toBe(10);
    expect(res.totalCost).toBeGreaterThan(500);
    expect(res.baseDpsGain).toBeGreaterThanOrEqual(40);
  });
});

describe('Partner & Squad XP Synchronization', () => {
  it('uses identical XP curve (70 base at Lv.1) and syncs Partner with Squad slot', () => {
    expect(getSquadXpForNextLevel(1)).toBe(70);
    const base = createInitialState();
    base.activePartnerId = 4;
    base.squad = [4];
    base.starterLevel = 3;
    base.starterXp = 42;
    base.squadLevels = { 4: 1 };
    base.squadXp = { 4: 4 };

    const synced = syncPartnerSquadState(base);
    expect(synced.squadLevels[4]).toBe(3);
    expect(synced.squadXp[4]).toBe(42);
  });
});

describe('Gen 1-3 Expansion & Mega Evolution', () => {
  it('includes all 386 Pokemon across Kanto, Johto and Hoenn', () => {
    expect(KANTO_POKEDEX.length).toBe(386);
    expect(getPokemonGeneration(1)).toBe(1);
    expect(getPokemonGeneration(152)).toBe(2);
    expect(getPokemonGeneration(252)).toBe(3);
    expect(KANTO_ROUTES.some((r) => r.region === 'johto')).toBe(true);
    expect(KANTO_ROUTES.some((r) => r.region === 'hoenn')).toBe(true);
  });

  it('requires final evolution to Mega Evolve and scales combat damage with megaMultiplier', () => {
    expect(isFinalEvolution(4)).toBe(false); // Charmander
    expect(isFinalEvolution(5)).toBe(false); // Charmeleon
    expect(isFinalEvolution(6)).toBe(true); // Charizard
    expect(MEGA_STONES.length).toBeGreaterThanOrEqual(20);

    const state = createInitialState();
    state.starter = 'charmander';
    state.starterLevel = 36;
    state.activePartnerId = 6;
    state.ownedMegaStones = ['charizardite-x'];

    const normal = computeCombatStats(state, [], undefined, null, 1);
    const mega = computeCombatStats(state, [], undefined, null, 3.2);
    expect(mega.clickDamage).toBeGreaterThan(normal.clickDamage * 2.5);
  });

  it('never re-evolves final evolution partners and evolves multi-stage partners accurately', () => {
    expect(resolvePartnerEvolution(6, 16)).toEqual({ evolved: false, fromId: 6, toId: 6 });
    expect(resolvePartnerEvolution(6, 36)).toEqual({ evolved: false, fromId: 6, toId: 6 });
    expect(resolvePartnerEvolution(12, 36)).toEqual({ evolved: false, fromId: 12, toId: 12 });
    expect(resolvePartnerEvolution(4, 16)).toEqual({ evolved: true, fromId: 4, toId: 5 });
    expect(resolvePartnerEvolution(4, 40)).toEqual({ evolved: true, fromId: 4, toId: 6 });
    expect(resolvePartnerEvolution(252, 16)).toEqual({ evolved: true, fromId: 252, toId: 253 });
  });
});

describe('Regressões 2026-12-09 (save, held items, balanceamento)', () => {
  it('preserva squad de Johto/Hoenn (ids 152-386) ao sanitizar o save', () => {
    const base = createInitialState();
    base.squad = [4, 152, 252, 386, 999, 4];
    base.activePartnerId = 252;
    const clean = sanitizeState(base);
    expect(clean.squad).toEqual([4, 152, 252, 386]);
    expect(clean.activePartnerId).toBe(252);
  });

  it('remove duplicatas que inflavam multiplicadores (badges/upgrades/conquistas)', () => {
    const base = createInitialState();
    base.badges = ['pewter-gym', 'pewter-gym', 'cerulean-gym'];
    base.purchasedUpgrades = ['fire-stone-upg', 'fire-stone-upg'];
    base.achievements = ['clicks-100', 'clicks-100'];
    base.squadLevels = { 4: Number.NaN, 25: -3, 152: 40 };
    const clean = sanitizeState(base);
    expect(clean.badges).toEqual(['pewter-gym', 'cerulean-gym']);
    expect(clean.purchasedUpgrades).toEqual(['fire-stone-upg']);
    expect(clean.achievements).toEqual(['clicks-100']);
    expect(clean.squadLevels).toEqual({ 152: 40 });
    // badgeMultiplier usa badges.length: sem duplicatas, 2 insígnias = 1.28^2
    expect(computeCombatStats(clean).badgeMultiplier).toBeCloseTo(1.28 ** 2, 6);
  });

  it('held item único é movido entre Pokémon, nunca duplicado', async () => {
    const { equipHeldItem } = await import('../src/utils/gameMath');
    const base = createInitialState();
    base.ownedHeldItems = { 'amulet-coin': 1 };
    const a = equipHeldItem(base, 4, 'amulet-coin');
    const b = equipHeldItem(a, 25, 'amulet-coin');
    expect(b.equippedHeldItems[4]).toBeNull();
    expect(b.equippedHeldItems[25]).toBe('amulet-coin');
    // Sem cópia possuída, nada muda
    const c = equipHeldItem(base, 4, 'choice-band');
    expect(c).toBe(base);
  });

  it('curva de balanceamento suaviza o início e sustenta o late game', async () => {
    const { getRouteBalanceScale } = await import('../src/data/kantoCampaign');
    // Paredões antigos (Ponte Nugget/Cerulean/Vermilion) com HP reduzido
    expect(getRouteBalanceScale(5).hp).toBeLessThan(0.5);
    expect(getRouteBalanceScale(6).hp).toBeLessThan(0.5);
    expect(getRouteBalanceScale(8).hp).toBeLessThan(0.5);
    // Late game: HP cresce muito mais rápido que recompensas
    const late = getRouteBalanceScale(60);
    expect(late.hp).toBeGreaterThan(1000);
    expect(late.money).toBeLessThan(late.hp / 10);
    expect(late.xp).toBeLessThan(late.money);
    // Rota final não pede mais 999 abates
    const final = KANTO_ROUTES[KANTO_ROUTES.length - 1];
    expect(final.requiredKillsToUnlockNext).toBeLessThanOrEqual(40);
    // Nenhum spawn com HP/recompensa inválidos após a escala
    for (const route of KANTO_ROUTES) {
      for (const spawn of route.spawns) {
        expect(spawn.hp).toBeGreaterThan(0);
        expect(Number.isFinite(spawn.hp)).toBe(true);
        expect(spawn.rewardMoney).toBeGreaterThan(0);
      }
    }
  });
});


describe('Mega evolução inata do Rayquaza', () => {
  it('libera Mega Rayquaza ao capturar, sem pedra comprada ou equipada', () => {
    const mega = getMegaStoneForPokemon(384, []);
    expect(mega?.id).toBe('rayquazite');
    expect(mega?.stoneFree).toBe(true);
    expect(mega?.cost).toBe(0);
    expect(mega?.qpCost).toBe(0);
    expect(isMegaEvolutionUnlocked(mega, [], {})).toBe(false);
    expect(isMegaEvolutionUnlocked(mega, [], { 384: 1 })).toBe(true);
  });

  it('mantém a exigência de pedra para os demais e escolhe a pedra possuída', () => {
    const charizardY = getMegaStoneForPokemon(6, ['charizardite-y']);
    expect(charizardY?.id).toBe('charizardite-y');
    expect(isMegaEvolutionUnlocked(charizardY, [], { 6: 1 })).toBe(false);
    expect(isMegaEvolutionUnlocked(charizardY, ['charizardite-y'], { 6: 1 })).toBe(true);
  });

  it('preserva save antigo com a esfera do Rayquaza sem duplicar o item', () => {
    const base = createInitialState();
    base.capturedSpecies = { 384: 1 };
    base.ownedMegaStones = ['rayquazite', 'rayquazite'];
    const clean = sanitizeState(base);
    expect(clean.ownedMegaStones).toEqual(['rayquazite']);
    expect(
      isMegaEvolutionUnlocked(
        getMegaStoneForPokemon(384, clean.ownedMegaStones),
        clean.ownedMegaStones,
        clean.capturedSpecies
      )
    ).toBe(true);
  });
});

describe('Exploit de troca de parceiro durante mega evolução', () => {
  const now = 1_000_000;
  const charizardX = getMegaStoneForPokemon(6, ['charizardite-x'])!;
  const activation = createMegaActivation(6, charizardX, now + 30_000);

  it('bloqueia trocar de parceiro enquanto a mega está ativa', () => {
    expect(
      isPartnerSwitchBlockedByMega({
        activation,
        currentPartnerId: 6,
        nextPartnerId: 9, // Blastoise
        now,
      })
    ).toBe(true);
    expect(
      isPartnerSwitchBlockedByMega({
        activation,
        currentPartnerId: 6,
        nextPartnerId: 65, // Alakazam
        now,
      })
    ).toBe(true);
    // Reselecionar o mesmo parceiro não é troca.
    expect(
      isPartnerSwitchBlockedByMega({
        activation,
        currentPartnerId: 6,
        nextPartnerId: 6,
        now,
      })
    ).toBe(false);
  });

  it('bloqueia a troca também durante a animação de transformação', () => {
    expect(
      isPartnerSwitchBlockedByMega({
        activation: null,
        transformingPartnerId: 6,
        currentPartnerId: 6,
        nextPartnerId: 9,
        now,
      })
    ).toBe(true);
  });

  it('libera a troca depois que a mega acaba', () => {
    expect(
      isPartnerSwitchBlockedByMega({
        activation,
        currentPartnerId: 6,
        nextPartnerId: 9,
        now: now + 30_000,
      })
    ).toBe(false);
    expect(
      getActiveMegaStone(activation, 6, ['charizardite-x'], { 6: 1 }, now + 30_000)
    ).toBeNull();
  });

  it('novo parceiro nunca herda a mega de outro Pokémon', () => {
    // Mesmo possuindo a Blastoisinite, o Blastoise não entra mega com a
    // ativação do Charizard.
    expect(
      getActiveMegaStone(
        activation,
        9,
        ['charizardite-x', 'blastoisinite'],
        { 6: 1, 9: 1 },
        now
      )
    ).toBeNull();
    // E o dono da ativação continua mega normalmente.
    expect(
      getActiveMegaStone(activation, 6, ['charizardite-x'], { 6: 1 }, now)?.id
    ).toBe('charizardite-x');
  });

  it('ativação inconsistente com a pedra possuída não ativa (X vs Y)', () => {
    expect(
      getActiveMegaStone(activation, 6, ['charizardite-y'], { 6: 1 }, now)
    ).toBeNull();
  });

  it('Mega Rayquaza inata continua funcionando sem pedra', () => {
    const rayquaza = getMegaStoneForPokemon(384, [])!;
    const rayActivation = createMegaActivation(384, rayquaza, now + 30_000);
    expect(getActiveMegaStone(rayActivation, 384, [], { 384: 1 }, now)?.id).toBe(
      'rayquazite'
    );
    expect(
      isPartnerSwitchBlockedByMega({
        activation: rayActivation,
        currentPartnerId: 384,
        nextPartnerId: 6,
        now,
      })
    ).toBe(true);
  });
});

describe('Tamanho normalizado dos sprites do parceiro', () => {
  it('parceiro normal menor que antes e mega imponente sem estourar', () => {
    expect(PARTNER_ARENA_SPRITE_BOX).toBe(132);
    for (const stone of MEGA_STONES) {
      const size = getMegaPartnerSpriteContentSize(stone.megaPokemonId);
      expect(size.width).toBeLessThanOrEqual(MEGA_PARTNER_MAX_CONTENT_WIDTH);
      expect(size.height).toBeLessThanOrEqual(MEGA_PARTNER_MAX_CONTENT_HEIGHT);
      expect(size.box).toBeGreaterThan(PARTNER_ARENA_SPRITE_BOX);
      expect(size.box).toBeLessThanOrEqual(180);
    }
  });

  it('representativos: Scizor, Blastoise, Alakazam, Charizard X e Rayquaza', () => {
    expect(getMegaPartnerSpriteContentSize(10046)).toEqual({
      box: 165,
      width: 111,
      height: 165,
    }); // Mega Scizor (antes 145x215)
    expect(getMegaPartnerSpriteContentSize(10036).height).toBe(165); // Blastoise (antes 213x215)
    expect(getMegaPartnerSpriteContentSize(10037)).toEqual({
      box: 165,
      width: 165,
      height: 165,
    }); // Alakazam (antes 215x215)
    expect(getMegaPartnerSpriteContentSize(10034)).toEqual({
      box: 180,
      width: 180,
      height: 97,
    }); // Charizard X (antes 215x116)
    expect(getMegaPartnerSpriteContentSize(10079)).toEqual({
      box: 180,
      width: 180,
      height: 128,
    }); // Rayquaza (antes 213x152)
  });
});

describe('Avanço automático de rota', () => {
  const totalRoutes = KANTO_ROUTES.length;

  it('avança uma rota ao ativar o automático já pronto para avançar', () => {
    expect(
      getAutoAdvanceRouteTarget({
        autoAdvanceRoute: true,
        wasAutoAdvanceRoute: false,
        currentRouteIndex: 4,
        unlockedRouteIndex: 5,
        previousCurrentRouteIndex: 4,
        previousUnlockedRouteIndex: 5,
        totalRoutes,
      })
    ).toBe(5);
  });

  it('avança ao concluir a rota com o automático já ativo', () => {
    expect(
      getAutoAdvanceRouteTarget({
        autoAdvanceRoute: true,
        wasAutoAdvanceRoute: true,
        currentRouteIndex: 4,
        unlockedRouteIndex: 5,
        previousCurrentRouteIndex: 4,
        previousUnlockedRouteIndex: 4,
        totalRoutes,
      })
    ).toBe(5);
  });

  it('não avança desligado, sem próxima rota liberada ou na rota final', () => {
    expect(
      getAutoAdvanceRouteTarget({
        autoAdvanceRoute: false,
        wasAutoAdvanceRoute: false,
        currentRouteIndex: 4,
        unlockedRouteIndex: 5,
        previousCurrentRouteIndex: 4,
        previousUnlockedRouteIndex: 5,
        totalRoutes,
      })
    ).toBeNull();
    expect(
      getAutoAdvanceRouteTarget({
        autoAdvanceRoute: true,
        wasAutoAdvanceRoute: false,
        currentRouteIndex: 4,
        unlockedRouteIndex: 4,
        previousCurrentRouteIndex: 4,
        previousUnlockedRouteIndex: 4,
        totalRoutes,
      })
    ).toBeNull();
    expect(
      getAutoAdvanceRouteTarget({
        autoAdvanceRoute: true,
        wasAutoAdvanceRoute: false,
        currentRouteIndex: totalRoutes - 1,
        unlockedRouteIndex: totalRoutes - 1,
        previousCurrentRouteIndex: totalRoutes - 1,
        previousUnlockedRouteIndex: totalRoutes - 1,
        totalRoutes,
      })
    ).toBeNull();
  });

  it('não encadeia pulos nem expulsa de rota anterior escolhida para farmar', () => {
    // Estado pronto estável com Auto já ligado: nenhum novo avanço.
    expect(
      getAutoAdvanceRouteTarget({
        autoAdvanceRoute: true,
        wasAutoAdvanceRoute: true,
        currentRouteIndex: 5,
        unlockedRouteIndex: 8,
        previousCurrentRouteIndex: 4,
        previousUnlockedRouteIndex: 8,
        totalRoutes,
      })
    ).toBeNull();
    // Voltar manualmente da fronteira para farmar não dispara avanço.
    expect(
      getAutoAdvanceRouteTarget({
        autoAdvanceRoute: true,
        wasAutoAdvanceRoute: true,
        currentRouteIndex: 7,
        unlockedRouteIndex: 8,
        previousCurrentRouteIndex: 8,
        previousUnlockedRouteIndex: 8,
        totalRoutes,
      })
    ).toBeNull();
  });
});

import {
  applyPartnerDamage,
  getEnemyAttackDamageFraction,
  getGymDifficulty,
  getPartnerMaxHp,
  getPartnerSurvivalSeconds,
  grantShinyRayquaza,
  healPartnerFraction,
  shouldShowRebirthHint,
} from '../src/utils/battleSystems';
import {
  WHEEL_REWARDS,
  WHEEL_TOTAL_WEIGHT,
  getWheelSlices,
  pickWheelReward,
} from '../src/data/wheelRewards';
import { canBuySkillNode, canRebirth, calculateRebirthPoints } from '../src/utils/gameMath';

describe('Partner HP / dano de ginásio (rodada Rebirth)', () => {
  it('HP máximo escala com nível, insígnias e rebirths', () => {
    const base = createInitialState();
    base.starterLevel = 10;
    const low = getPartnerMaxHp(base, 4);
    base.starterLevel = 50;
    base.badges = ['a', 'b', 'c', 'd'];
    base.totalRebirths = 2;
    expect(getPartnerMaxHp(base, 6)).toBeGreaterThan(low * 3);
  });

  it('inimigo só bate em ginásio; mega reduz e ADM anula', () => {
    const gym = KANTO_ROUTES.find((r) => r.id === 'celadon-gym')!;
    const route = KANTO_ROUTES.find((r) => r.id === 'route-1')!;
    const common = {
      partnerLevel: 30, enemyLevel: 32, typeAdvantage: false,
      megaActive: false, adminMode: false, dtSec: 2.5,
    };
    const normal = getEnemyAttackDamageFraction({ ...common, route: gym });
    expect(normal).toBeGreaterThan(0);
    expect(getEnemyAttackDamageFraction({ ...common, route })).toBe(0);
    expect(
      getEnemyAttackDamageFraction({ ...common, route: gym, megaActive: true })
    ).toBeLessThan(normal);
    expect(
      getEnemyAttackDamageFraction({ ...common, route: gym, adminMode: true })
    ).toBe(0);
    expect(
      getPartnerSurvivalSeconds({ ...common, route: gym })
    ).toBeGreaterThan(30);
  });

  it('dano pode desmaiar e cura respeita o teto', () => {
    expect(applyPartnerDamage(0.1, 0.25)).toEqual({ fraction: 0, fainted: true });
    expect(applyPartnerDamage(1, 0.1).fainted).toBe(false);
    expect(healPartnerFraction(0.9, 0.5)).toBe(1);
  });

  it('travas têm HP e dano maiores que ginásios normais; timer ganhou +15s', () => {
    const celadon = KANTO_ROUTES.find((r) => r.id === 'celadon-gym')!;
    const pewter = KANTO_ROUTES.find((r) => r.id === 'pewter-gym')!;
    expect(getGymDifficulty(celadon).tier).toBe('wall');
    expect(getGymDifficulty(celadon).hpMultiplier).toBeGreaterThan(
      getGymDifficulty(pewter).hpMultiplier
    );
    expect(celadon.timerSeconds).toBe(45);
    expect(pewter.timerSeconds).toBe(45);
  });
});

describe('Rebirth: desbloqueio, dica e skill tree', () => {
  it('desbloqueia após Celadon com piso de PM útil', () => {
    const base = createInitialState();
    expect(canRebirth(base)).toBe(false);
    base.badges = ['pewter-gym', 'cerulean-gym', 'vermilion-gym', 'celadon-gym'];
    base.unlockedRouteIndex = 11;
    expect(canRebirth(base)).toBe(true);
    expect(calculateRebirthPoints(base)).toBeGreaterThanOrEqual(8);
  });

  it('dica só após derrotas repetidas, com cooldown anti-spam', () => {
    const now = 10_000_000;
    expect(shouldShowRebirthHint({ gymDefeats: 1, canRebirthNow: true, lastHintAt: 0, nowMs: now })).toBe(false);
    expect(shouldShowRebirthHint({ gymDefeats: 2, canRebirthNow: false, lastHintAt: 0, nowMs: now })).toBe(false);
    expect(shouldShowRebirthHint({ gymDefeats: 2, canRebirthNow: true, lastHintAt: 0, nowMs: now })).toBe(true);
    expect(shouldShowRebirthHint({ gymDefeats: 5, canRebirthNow: true, lastHintAt: now - 1000, nowMs: now })).toBe(false);
  });

  it('compra de nó exige pai, PM e rebirths mínimos', () => {
    const base = createInitialState();
    base.masterPoints = 99;
    expect(canBuySkillNode(base, 'e-1')).toBe(true);
    expect(canBuySkillNode(base, 'e-2a')).toBe(false);
    base.skillTree = { 'center-root': 1, 'e-1': 1, 'e-2a': 1, 'e-3': 1 };
    expect(canBuySkillNode(base, 'e-4-mega')).toBe(false);
    base.totalRebirths = 1;
    expect(canBuySkillNode(base, 'e-4-mega')).toBe(true);
  });
});

describe('Roleta ponderada + Rayquaza shiny', () => {
  it('probabilidades somam 100% e jackpot é raro (0,5%)', () => {
    expect(WHEEL_TOTAL_WEIGHT).toBe(100);
    const jackpot = WHEEL_REWARDS.find((r) => r.type === 'rayquaza_shiny')!;
    expect(jackpot.weight).toBe(0.5);
    expect(pickWheelReward(0.999).type).toBe('rayquaza_shiny');
    expect(pickWheelReward(0).type).toBe('money');
    const slices = getWheelSlices();
    expect(slices[slices.length - 1].endDeg).toBeCloseTo(360);
  });

  it('concede shiny Rayquaza uma vez e converte duplicado', () => {
    const base = createInitialState();
    const first = grantShinyRayquaza(base);
    expect(first.grantedShiny).toBe(true);
    expect(first.state.shinySpecies[384]).toBe(1);
    expect(first.state.capturedSpecies[384]).toBe(1);
    expect(first.state.stats.totalShiniesCaught).toBe(1);
    const dup = grantShinyRayquaza(first.state);
    expect(dup.grantedShiny).toBe(false);
    expect(dup.state.shinySpecies[384]).toBe(1);
    expect(dup.state.questPoints).toBe(first.state.questPoints + 150);
    expect(dup.state.rareCandies).toBe(first.state.rareCandies + 3);
    expect(dup.state.masterBallCharges).toBe(first.state.masterBallCharges + 1);
    expect(dup.state.stats.totalShiniesCaught).toBe(1);
  });
});

describe('Save antigo: migração segura', () => {
  it('defaults de HP/derrotas/dica e clamp de valores inválidos', () => {
    const old = createInitialState() as unknown as Record<string, unknown>;
    delete old.partnerHpFraction;
    delete old.gymDefeats;
    delete old.rebirthHintLastShownAt;
    const clean = sanitizeState(old as never);
    expect(clean.partnerHpFraction).toBe(1);
    expect(clean.gymDefeats).toEqual({});
    expect(clean.rebirthHintLastShownAt).toBe(0);
    expect(clean.saveVersion).toBe(CURRENT_SAVE_VERSION);

    const bad = createInitialState();
    bad.partnerHpFraction = 7;
    bad.gymDefeats = { 'celadon-gym': -2 };
    const clamped = sanitizeState(bad);
    expect(clamped.partnerHpFraction).toBe(1);
    expect(clamped.gymDefeats).toEqual({});
  });
});

describe('Placa de HP do parceiro: só em boss battle', () => {
  it('oculta em rota comum e mostra em ginásio/liga/campeão', () => {
    expect(shouldShowPartnerHpPlate({ isGym: false })).toBe(false);
    expect(shouldShowPartnerHpPlate({ isGym: true })).toBe(true);
    const gym = KANTO_ROUTES.find((r) => r.isGym);
    const route = KANTO_ROUTES.find((r) => !r.isGym);
    expect(gym && shouldShowPartnerHpPlate(gym)).toBe(true);
    expect(route && shouldShowPartnerHpPlate(route)).toBe(false);
  });
});

describe('Constelação: abre centrada e enquadrada', () => {
  it('centro do mundo coincide com o centro do canvas sem pan', () => {
    for (const [w, h] of [[855, 540], [360, 500], [1200, 540]] as const) {
      expect(constellationWorldCenterOnCanvas(w, h, { x: 0, y: 0 })).toEqual({
        x: w / 2,
        y: h / 2,
      });
    }
  });

  it('zoom inicial enquadra o mundo inteiro no canvas', () => {
    for (const [w, h] of [[855, 540], [360, 500], [700, 500]] as const) {
      const zoom = computeConstellationFitZoom(w, h);
      expect(CONSTELLATION_WORLD_W * zoom).toBeLessThanOrEqual(w + 1);
      expect(CONSTELLATION_WORLD_H * zoom).toBeLessThanOrEqual(h + 1);
      expect(zoom).toBeGreaterThanOrEqual(0.38);
      expect(zoom).toBeLessThanOrEqual(0.78);
    }
    expect(computeConstellationFitZoom(0, 0)).toBe(0.72);
  });
});

describe('Constelação: zoom com scroll ancorado no cursor', () => {
  // Ponto do mundo (relativo ao centro dele) sob o cursor, dada a vista.
  const worldUnderCursor = (
    view: { zoom: number; pan: { x: number; y: number } },
    cursor: { x: number; y: number }
  ) => ({
    x: (cursor.x - view.pan.x) / view.zoom,
    y: (cursor.y - view.pan.y) / view.zoom,
  });

  it('scroll para cima aproxima e para baixo afasta, proporcional ao delta', () => {
    const view = { zoom: 0.72, pan: { x: 0, y: 0 } };
    const cursor = { x: 120, y: -80 };
    const zoomIn = zoomConstellationAtCursor(view, cursor, -100);
    const zoomOut = zoomConstellationAtCursor(view, cursor, 100);
    const smallStep = zoomConstellationAtCursor(view, cursor, -10);
    expect(zoomIn.zoom).toBeGreaterThan(view.zoom);
    expect(zoomOut.zoom).toBeLessThan(view.zoom);
    expect(smallStep.zoom).toBeGreaterThan(view.zoom);
    expect(smallStep.zoom).toBeLessThan(zoomIn.zoom);
    expect(zoomConstellationAtCursor(view, cursor, 0)).toBe(view);
  });

  it('o ponto da árvore sob o mouse permanece sob o mouse', () => {
    const view = { zoom: 0.72, pan: { x: 40, y: -25 } };
    for (const cursor of [{ x: 200, y: 130 }, { x: -310, y: -190 }, { x: 0, y: 0 }]) {
      for (const deltaY of [-100, 100, -25]) {
        const next = zoomConstellationAtCursor(view, cursor, deltaY);
        const before = worldUnderCursor(view, cursor);
        const after = worldUnderCursor(next, cursor);
        expect(after.x).toBeCloseTo(before.x, 8);
        expect(after.y).toBeCloseTo(before.y, 8);
      }
    }
  });

  it('respeita limites de zoom e de pan sem saltos', () => {
    const cursor = { x: 400, y: 260 };
    let view = { zoom: 1.5, pan: { x: 0, y: 0 } };
    for (let i = 0; i < 10; i++) view = zoomConstellationAtCursor(view, cursor, -100);
    expect(view.zoom).toBe(CONSTELLATION_MAX_ZOOM);
    expect(Math.abs(view.pan.x)).toBeLessThanOrEqual(560);
    expect(Math.abs(view.pan.y)).toBeLessThanOrEqual(440);

    view = { zoom: 0.45, pan: { x: 500, y: 400 } };
    for (let i = 0; i < 10; i++) view = zoomConstellationAtCursor(view, cursor, 100);
    expect(view.zoom).toBe(CONSTELLATION_MIN_ZOOM);
    expect(Math.abs(view.pan.x)).toBeLessThanOrEqual(560);
    expect(Math.abs(view.pan.y)).toBeLessThanOrEqual(440);
  });

  it('normaliza deltaMode linha/página e Ctrl+pinch é mais sensível', () => {
    expect(normalizeConstellationWheelDelta(3, 1)).toBe(48);
    expect(normalizeConstellationWheelDelta(1, 2)).toBe(400);
    expect(normalizeConstellationWheelDelta(100, 0)).toBe(100);

    const view = { zoom: 0.72, pan: { x: 0, y: 0 } };
    const cursor = { x: 0, y: 0 };
    // 3 linhas (Firefox) aproxima de forma perceptível, sem explodir.
    const lineStep = zoomConstellationAtCursor(view, cursor, -3, 1);
    expect(lineStep.zoom).toBeGreaterThan(0.75);
    expect(lineStep.zoom).toBeLessThan(0.85);
    // Delta de página tem teto por evento.
    const pageStep = zoomConstellationAtCursor(view, cursor, -1, 2);
    expect(pageStep.zoom).toBeLessThanOrEqual(view.zoom * Math.exp(0.45) + 1e-9);
    // Mesmo delta pequeno: pinch (Ctrl) mexe mais que scroll comum.
    const pinch = zoomConstellationAtCursor(view, cursor, -5, 0, true);
    const plain = zoomConstellationAtCursor(view, cursor, -5, 0, false);
    expect(pinch.zoom).toBeGreaterThan(plain.zoom);
  });
});

describe('Sanitização reforçada (sessão noturna 2026-12-09)', () => {
  it('limita ranks da skill tree ao máximo do nó e restaura center-root', () => {
    const node = SKILL_TREE_NODES.find((n) => n.id !== 'center-root')!;
    const base = createInitialState();
    const dirty = {
      ...base,
      skillTree: { [node.id]: node.maxRank + 50, 'no-inventado': -3 },
    } as typeof base;
    const clean = sanitizeState(dirty);
    expect(clean.skillTree[node.id]).toBe(node.maxRank);
    expect(clean.skillTree['no-inventado']).toBe(0);
    expect(clean.skillTree['center-root']).toBe(1);
  });

  it('mantém só held items equipados válidos em Pokémon válidos', () => {
    const validItem = HELD_ITEMS[0].id;
    const base = createInitialState();
    const dirty = {
      ...base,
      equippedHeldItems: {
        25: validItem,
        999: validItem,
        1: 'item-que-nao-existe',
      } as unknown as typeof base.equippedHeldItems,
    };
    const clean = sanitizeState(dirty);
    expect(clean.equippedHeldItems[25]).toBe(validItem);
    expect(clean.equippedHeldItems[999]).toBeUndefined();
    expect(clean.equippedHeldItems[1]).toBeUndefined();
  });

  it('normaliza stats, pedras/fragmentos/sementes e vitaminas negativos', () => {
    const base = createInitialState();
    const dirty = {
      ...base,
      stats: { ...base.stats, totalClicks: -10, totalKills: 12.9, totalMoneyEarned: -5 },
      stones: { ...base.stones, fire: -2 },
      vitamins: { protein: -1, carbos: 3 },
    } as typeof base;
    const clean = sanitizeState(dirty);
    expect(clean.stats.totalClicks).toBe(0);
    expect(clean.stats.totalKills).toBe(12);
    expect(clean.stats.totalMoneyEarned).toBe(0);
    expect(Object.values(clean.stones).every((v) => v >= 0)).toBe(true);
    expect(clean.vitamins).toEqual({ protein: 0, carbos: 3 });
  });

  it('descarta ovos inválidos, limita progresso e filtra expedições/hallOfFame', () => {
    const base = createInitialState();
    const dirty = {
      ...base,
      incubatingEggs: [
        { uid: 'ok', rarity: 'comum', name: 'Ovo', progress: 999, requiredKills: 10, pool: [1, 2, 3] },
        { uid: 'ruim', rarity: 'comum', name: 'Ovo', progress: 0, requiredKills: 10, pool: [999] },
        { uid: 'vazio', rarity: 'comum', name: 'Ovo', progress: 0, requiredKills: 0, pool: [1] },
      ],
      activeExpeditions: [{ id: 'e1' }, null, 'lixo', 42],
      hallOfFame: [{ id: 'h1' }, null, [1, 2]],
    } as unknown as typeof base;
    const clean = sanitizeState(dirty);
    expect(clean.incubatingEggs).toHaveLength(1);
    expect(clean.incubatingEggs[0].progress).toBe(10);
    expect(clean.activeExpeditions).toHaveLength(1);
    expect(clean.hallOfFame).toHaveLength(1);
  });

  it('roundtrip export/import preserva dinheiro, time e capturas', () => {
    const base = createInitialState();
    base.starter = 'charmander';
    base.money = 12345;
    base.squad = [25, 1];
    base.capturedSpecies = { 25: 2, 1: 1 };
    const imported = importSaveString(exportSaveString(base));
    expect(imported).not.toBeNull();
    expect(imported!.money).toBe(12345);
    expect(imported!.squad).toEqual([25, 1]);
    expect(imported!.capturedSpecies[25]).toBe(2);
  });

  it('import rejeita strings que não são save', () => {
    expect(importSaveString('isto não é um save')).toBeNull();
    expect(importSaveString('')).toBeNull();
  });
});

describe('Progresso offline (sessão noturna 2026-12-09)', () => {
  function offlineReadyState(lastSavedAt: number) {
    const state = createInitialState();
    state.starter = 'bulbasaur';
    state.squad = [25];
    state.capturedSpecies = { 25: 1 };
    state.squadLevels = { 25: 10 };
    state.autoClickerLevel = 3;
    state.lastSavedAt = lastSavedAt;
    return state;
  }

  it('retorna null sem starter, com ausência curta ou relógio no futuro', () => {
    const now = 1_700_000_000_000;
    expect(calculateOfflineProgress(createInitialState(), now)).toBeNull();
    expect(calculateOfflineProgress(offlineReadyState(now - 5_000), now)).toBeNull();
    expect(calculateOfflineProgress(offlineReadyState(now + 60_000), now)).toBeNull();
  });

  it('retorna null sem DPS automático', () => {
    const now = 1_700_000_000_000;
    const state = offlineReadyState(now - 3_600_000);
    state.autoClickerLevel = 0;
    expect(calculateOfflineProgress(state, now)).toBeNull();
  });

  it('gera abates/dinheiro/XP após 1h ausente e respeita o teto de 8h', () => {
    const now = 1_700_000_000_000;
    const oneHour = calculateOfflineProgress(offlineReadyState(now - 3_600_000), now);
    expect(oneHour).not.toBeNull();
    expect(oneHour!.kills).toBeGreaterThanOrEqual(1);
    expect(oneHour!.moneyEarned).toBeGreaterThanOrEqual(1);
    expect(oneHour!.xpEarned).toBeGreaterThanOrEqual(1);
    expect(oneHour!.secondsAway).toBe(3600);

    const longAway = calculateOfflineProgress(offlineReadyState(now - 24 * 3_600_000), now);
    const eightHours = calculateOfflineProgress(offlineReadyState(now - 8 * 3_600_000), now);
    expect(longAway!.kills).toBe(eightHours!.kills);
    expect(longAway!.secondsAway).toBe(24 * 3600);
  });
});

describe('Torre de Batalha: gate e save antigo', () => {
  it('fica bloqueada antes de Misty e desbloqueia com cerulean-gym', () => {
    const state = createInitialState();
    expect(isBattleTowerUnlocked(state)).toBe(false);
    state.badges = ['pewter-gym'];
    expect(isBattleTowerUnlocked(state)).toBe(false);
    state.badges = ['pewter-gym', 'cerulean-gym'];
    expect(isBattleTowerUnlocked(state)).toBe(true);
  });

  it('preserva BP e andar de save antigo na sanitização', () => {
    const state = createInitialState();
    state.battlePoints = 180;
    state.towerFloor = 7;
    const sanitized = sanitizeState(state);
    expect(sanitized.battlePoints).toBe(180);
    expect(sanitized.towerFloor).toBe(7);
  });
});

describe('Próxima Meta derivada', () => {
  it('prioriza ovo pronto para chocar', () => {
    const state = createInitialState();
    state.incubatingEggs = [
      { uid: 'e1', rarity: 'raro', name: 'Ovo Raro', progress: 85, requiredKills: 85, pool: [147] },
    ];
    expect(getNextGoal(state).kind).toBe('egg');
  });

  it('prioriza missão completa e expedição pronta sobre a rota', () => {
    const state = createInitialState();
    state.activeQuests[0].progress = state.activeQuests[0].target;
    expect(getNextGoal(state).kind).toBe('quest');
    state.activeQuests[0].progress = 0;
    state.activeExpeditions = [
      { uid: 'x1', missionId: 'exp-diglett', pokemonId: 50, startedAt: 0, endsAt: 1000 },
    ];
    expect(getNextGoal(state, 2000).kind).toBe('expedition');
  });

  it('mostra abates restantes para desbloquear a próxima rota', () => {
    const state = createInitialState();
    const route = KANTO_ROUTES[0];
    state.currentRouteIndex = 0;
    state.unlockedRouteIndex = 0;
    state.routeKills[route.id] = route.requiredKillsToUnlockNext - 3;
    const goal = getNextGoal(state);
    expect(goal.kind).toBe('route');
    expect(goal.target).toBe(route.requiredKillsToUnlockNext);
    expect(goal.detail).toContain('3');
  });

  it('aponta o próximo ginásio quando a rota atual está completa', () => {
    const state = createInitialState();
    state.currentRouteIndex = 1;
    state.unlockedRouteIndex = 5;
    for (const spawn of KANTO_ROUTES[1].spawns) state.capturedSpecies[spawn.pokemonId] = 1;
    const goal = getNextGoal(state);
    expect(goal.kind).toBe('gym');
    expect(goal.title).toContain('Pewter');
  });

  it('funciona com estado inicial/antigo sem campos novos', () => {
    const state = createInitialState();
    const goal = getNextGoal(state);
    expect(goal.title.length).toBeGreaterThan(0);
    expect(goal.detail.length).toBeGreaterThan(0);
  });

  it('no fim do jogo sugere Rebirth ou conclusão, sem inventar meta', () => {
    const state = createInitialState();
    state.badges = KANTO_ROUTES.filter((r) => r.isGym).map((r) => r.id);
    state.currentRouteIndex = KANTO_ROUTES.length - 1;
    state.unlockedRouteIndex = KANTO_ROUTES.length - 1;
    for (const spawn of KANTO_ROUTES[state.currentRouteIndex].spawns) {
      state.capturedSpecies[spawn.pokemonId] = 1;
    }
    expect(['rebirth', 'achievement', 'complete']).toContain(getNextGoal(state).kind);
  });
});
