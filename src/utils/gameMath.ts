import { KANTO_ROUTES } from '../data/kantoCampaign';
import {
  SQUAD_EVOLUTIONS,
  getPokemonById,
  getPokemonPowerMultiplier,
  getPokemonRarity,
} from '../data/kantoPokedex';
import {
  HELD_ITEMS,
  POKEBALL_TIERS,
  RESEARCH_PROJECTS,
  SKILL_TREE_NODES,
  SPECIAL_UPGRADES,
  TEAM_HELPERS,
  generateQuest,
  getHelperMilestoneMultiplier,
} from '../data/shopAndSkills';
import type {
  ActiveBuff,
  ActiveSkillCooldowns,
  BerryPlotState,
  GameState,
  KantoPokemonInfo,
  PokeballId,
  PokemonType,
  RouteTheme,
  TeamHelper,
} from '../types/game';

export function createDefaultBerryPlots(): BerryPlotState[] {
  return Array.from({ length: 6 }, (_, i) => ({
    plotIndex: i,
    berryId: null,
    plantedAt: 0,
    growSeconds: 60,
  }));
}

export function getBerryAuras(state: GameState, nowMs = Date.now()) {
  let dpsBonus = 0;
  let moneyBonus = 0;
  let catchBonus = 0;
  let cooldownSpeed = 1;
  let eggSpeedBonus = 0;
  let shinyBonus = 0;
  let matureCount = 0;

  for (const plot of state.berryPlots || []) {
    if (!plot.berryId || !plot.plantedAt) continue;
    const readyAt = plot.plantedAt + plot.growSeconds * 1000;
    if (nowMs >= readyAt) {
      matureCount += 1;
      if (plot.berryId === 'oran') dpsBonus += 0.12;
      else if (plot.berryId === 'sitrus') moneyBonus += 0.15;
      else if (plot.berryId === 'razz') catchBonus += 0.12;
      else if (plot.berryId === 'leppa') cooldownSpeed += 0.2;
      else if (plot.berryId === 'lum') eggSpeedBonus += 0.25;
      else if (plot.berryId === 'starf') shinyBonus += 0.45;
    }
  }

  return { dpsBonus, moneyBonus, catchBonus, cooldownSpeed, eggSpeedBonus, shinyBonus, matureCount };
}

export const SAVE_KEY = 'pokeclicker_kanto_save_v5';
export const BACKUP_SAVE_KEY = 'pokeclicker_kanto_save_v5_backup';
export const CURRENT_SAVE_VERSION = 3;

export function createInitialState(): GameState {
  return {
    saveVersion: CURRENT_SAVE_VERSION,
    freeSpinReadyAt: 0,
    affectionHearts: 0,
    partnerHpFraction: 1,
    gymDefeats: {},
    rebirthHintLastShownAt: 0,
    starter: null,
    activePartnerId: null,
    starterLevel: 1,
    starterXp: 0,
    partnerTrainLevel: 1,
    autoClickerLevel: 0,
    unlockedSquadSlots: 2,
    money: 0,
    questPoints: 0,
    rareCandies: 0,
    masterBallCharges: 0,
    currentRouteIndex: 0,
    unlockedRouteIndex: 0,
    routeKills: {},
    badges: [],
    helpers: {},
    ownedPokeballs: ['pokeball'],
    equippedPokeball: 'pokeball',
    purchasedUpgrades: [],
    ownedMegaStones: [],
    claimedRegionStarters: ['kanto'],
    seenSpecies: {},
    defeatedSpecies: {},
    capturedSpecies: {},
    shinySpecies: {},
    squad: [],
    squadLevels: {},
    squadXp: {},
    evolvedSquadIds: [],
    ownedHeldItems: {},
    equippedHeldItems: {},
    battlePoints: 0,
    towerFloor: 1,
    vitamins: { protein: 0, carbos: 0 },
    stones: {
      'fire-stone': 0,
      'water-stone': 0,
      'thunder-stone': 0,
      'leaf-stone': 0,
      'moon-stone': 0,
      'link-cable': 0,
    },
    shards: {
      fogo: 0,
      agua: 0,
      planta: 0,
      eletrico: 0,
      psiquico: 0,
      pedra: 0,
    },
    berryPlots: createDefaultBerryPlots(),
    berrySeeds: {
      oran: 3,
      sitrus: 1,
      razz: 0,
      leppa: 0,
      lum: 0,
      starf: 0,
    },
    activeExpeditions: [],
    hallOfFame: [],
    activeResearch: null,
    completedResearch: [],
    eggSlots: 1,
    incubatingEggs: [],
    activeQuests: [generateQuest(0), generateQuest(0), generateQuest(0)],
    hatchedAttackBonus: 0,
    masterPoints: 0,
    totalRebirths: 0,
    skillTree: { 'center-root': 1 },
    achievements: [],
    stats: {
      totalClicks: 0,
      totalKills: 0,
      totalMoneyEarned: 0,
      runMoneyEarned: 0,
      totalShiniesCaught: 0,
      totalCaptured: 0,
      totalEggsHatched: 0,
      totalQuestsCompleted: 0,
      highestCrit: 0,
      totalPlaySeconds: 0,
      trainerAvatarId: 25,
    },
    settings: {
      theme: 'light',
      timeOfDay: 'auto',
      autoAdvanceRoute: false,
      showCaptureToasts: true,
      showFloatingDamage: true,
      soundEnabled: true,
      volume: 0.7,
      numberNotation: 'compact',
      reducedMotion: false,
      assistAutoClick: false,
      holdToAttack: true,
      highContrastText: false,
      assistAutoCollect: false,
    },
    lastSavedAt: Date.now(),
  };
}

export interface AutoAdvanceRouteInput {
  autoAdvanceRoute: boolean;
  wasAutoAdvanceRoute: boolean;
  currentRouteIndex: number;
  unlockedRouteIndex: number;
  previousCurrentRouteIndex: number;
  previousUnlockedRouteIndex: number;
  totalRoutes: number;
}

/**
 * Decide um único avanço automático de rota.
 *
 * O avanço dispara em duas transições: ligar o modo automático quando a
 * próxima rota já está liberada, ou liberar a próxima rota com o modo já
 * ativo. Um estado "pronto" estável não avança de novo (sem cadeia de pulos
 * nem expulsar o jogador de uma rota anterior escolhida para farmar).
 */
export function getAutoAdvanceRouteTarget(
  input: AutoAdvanceRouteInput
): number | null {
  const {
    autoAdvanceRoute,
    wasAutoAdvanceRoute,
    currentRouteIndex,
    unlockedRouteIndex,
    previousCurrentRouteIndex,
    previousUnlockedRouteIndex,
    totalRoutes,
  } = input;

  const readyToAdvance =
    currentRouteIndex >= 0 &&
    currentRouteIndex + 1 < totalRoutes &&
    unlockedRouteIndex > currentRouteIndex;
  if (!autoAdvanceRoute || !readyToAdvance) return null;

  const justEnabled = !wasAutoAdvanceRoute;
  const justUnlockedNextRoute =
    previousUnlockedRouteIndex <= previousCurrentRouteIndex &&
    unlockedRouteIndex > previousUnlockedRouteIndex;

  return justEnabled || justUnlockedNextRoute ? currentRouteIndex + 1 : null;
}

export function resolvePartnerEvolution(
  partnerId: number,
  newLevel: number
): { evolved: boolean; fromId: number; toId: number } {
  let cur = partnerId;
  let guard = 0;
  while (guard < 4 && SQUAD_EVOLUTIONS[cur] && newLevel >= SQUAD_EVOLUTIONS[cur].level) {
    cur = SQUAD_EVOLUTIONS[cur].toId;
    guard += 1;
  }
  return {
    evolved: cur !== partnerId,
    fromId: partnerId,
    toId: cur,
  };
}

export function getPartnerTrainCost(trainLevel: number, discount = 0): number {
  const raw = 25 * Math.pow(1.32, Math.max(0, trainLevel - 1));
  return Math.max(1, Math.floor(raw * (1 - discount)));
}

export function getAutoClickerUpgradeCost(level: number, discount = 0): number {
  const raw = level <= 0 ? 500 : 500 * Math.pow(2.35, level);
  return Math.max(1, Math.floor(raw * (1 - discount)));
}

export const SQUAD_SLOT_COSTS: Record<number, number> = {
  3: 250_000,
  4: 10_000_000,
  5: 1_000_000_000,
  6: 100_000_000_000,
};

export function getSquadSlotUnlockCost(nextSlotNumber: number): number | null {
  return SQUAD_SLOT_COSTS[nextSlotNumber] ?? null;
}

export function getHelperCost(
  helper: TeamHelper,
  currentLevel: number,
  discount = 0
): number {
  const raw = helper.baseCost * Math.pow(1.19, currentLevel);
  return Math.max(1, Math.floor(raw * (1 - discount)));
}

export type BuyAmountMode = 1 | 10 | 25 | 'MAX';

function geometricBulk(
  baseAtZero: number,
  rate: number,
  currentLevelOffset: number,
  money: number,
  mode: BuyAmountMode,
  discount: number,
  maxCap = 250
): { count: number; totalCost: number } {
  const firstExact = baseAtZero * Math.pow(rate, Math.max(0, currentLevelOffset)) * (1 - discount);
  const firstCost = Math.max(1, Math.floor(firstExact));

  if (mode === 'MAX') {
    if (money < firstCost) {
      return { count: 1, totalCost: firstCost };
    }
    const rawCount = Math.floor(
      Math.log(1 + (money * (rate - 1)) / Math.max(1, firstExact)) / Math.log(rate)
    );
    let count = Math.min(maxCap, Math.max(1, rawCount));
    let totalCost = Math.max(
      count,
      Math.floor((firstExact * (Math.pow(rate, count) - 1)) / (rate - 1))
    );
    while (totalCost > money && count > 1) {
      count -= 1;
      totalCost = Math.max(
        count,
        Math.floor((firstExact * (Math.pow(rate, count) - 1)) / (rate - 1))
      );
    }
    return { count, totalCost };
  }

  const count = mode;
  const totalCost = Math.max(
    count,
    Math.floor((firstExact * (Math.pow(rate, count) - 1)) / (rate - 1))
  );
  return { count, totalCost };
}

export function getBulkPartnerTrainPurchase(
  trainLevel: number,
  money: number,
  mode: BuyAmountMode,
  discount = 0
): { count: number; totalCost: number } {
  return geometricBulk(25, 1.32, Math.max(0, trainLevel - 1), money, mode, discount, 200);
}

export function getBulkHelperPurchase(
  helper: TeamHelper,
  currentLevel: number,
  money: number,
  mode: BuyAmountMode,
  discount = 0
): { count: number; totalCost: number; baseDpsGain: number } {
  const { count, totalCost } = geometricBulk(
    helper.baseCost,
    1.19,
    currentLevel,
    money,
    mode,
    discount,
    250
  );
  const oldDps = helper.baseDps * currentLevel * getHelperMilestoneMultiplier(currentLevel);
  const newDps =
    helper.baseDps *
    (currentLevel + count) *
    getHelperMilestoneMultiplier(currentLevel + count);
  return {
    count,
    totalCost,
    baseDpsGain: Math.max(helper.baseDps * count, newDps - oldDps),
  };
}

export interface TrainerRankInfo {
  name: string;
  multiplier: number;
  nextThreshold: number | null;
  color: string;
}

export function getTrainerRank(achievementCount: number): TrainerRankInfo {
  if (achievementCount >= 14) return { name: 'Mestre Pokémon', multiplier: 2.5, nextThreshold: null, color: '#FACC15' };
  if (achievementCount >= 11) return { name: 'Elite Kanto', multiplier: 1.85, nextThreshold: 14, color: '#A855F7' };
  if (achievementCount >= 8) return { name: 'Líder de Rota', multiplier: 1.5, nextThreshold: 11, color: '#EF4444' };
  if (achievementCount >= 5) return { name: 'Ace Trainer', multiplier: 1.25, nextThreshold: 8, color: '#3B82F6' };
  if (achievementCount >= 2) return { name: 'Explorador', multiplier: 1.1, nextThreshold: 5, color: '#22C55E' };
  return { name: 'Novato', multiplier: 1.0, nextThreshold: 2, color: '#94A3B8' };
}

export interface ComputedCombatStats {
  maxSquadSlots: number;
  passiveMoneyPerSec: number;
  comboChargeMult: number;
  squadBreakdown: Array<{ id: number; name: string; dps: number }>;
  clickDamage: number;
  totalDps: number;
  critChance: number;
  critMultiplier: number;
  superEffectiveMult: number;
  shinyChance: number;
  moneyMultiplier: number;
  xpMultiplier: number;
  qpMultiplier: number;
  shopDiscount: number;
  eggSpeedMult: number;
  badgeMultiplier: number;
  shinyMultiplier: number;
  achievementMultiplier: number;
  evolutionMultiplier: number;
  catchBonus: number;
  autoClicksPerSec: number;
  capturedPassiveDps: number;
  skillCooldownSpeed: number;
  megaPowerMult: number;
  megaDurationBonusSec: number;
}

export interface SquadSynergyBonus {
  activeLabels: string[];
  critBonus: number;
  moneyMult: number;
  dpsMult: number;
  xpMult: number;
  clickMult: number;
}

export function computeSquadSynergies(squad: number[]): SquadSynergyBonus {
  const counts: Partial<Record<PokemonType, number>> = {};
  for (const id of squad) {
    const info = getPokemonById(id);
    for (const t of info.types) {
      counts[t] = (counts[t] || 0) + 1;
    }
  }

  const activeLabels: string[] = [];
  let critBonus = 0;
  let moneyMult = 1;
  let dpsMult = 1;
  let xpMult = 1;
  let clickMult = 1;

  if ((counts['Fogo'] || 0) >= 2) {
    critBonus += 0.15;
    activeLabels.push('🔥 2+ Fogo (+15% Crítico)');
  }
  if ((counts['Água'] || 0) >= 2) {
    moneyMult *= 1.15;
    activeLabels.push('💧 2+ Água (+15% ₽)');
  }
  if ((counts['Elétrico'] || 0) >= 2) {
    dpsMult *= 1.2;
    activeLabels.push('⚡ 2+ Elétrico (+20% DPS)');
  }
  if ((counts['Planta'] || 0) >= 2) {
    xpMult *= 1.2;
    activeLabels.push('🌿 2+ Planta (+20% XP)');
  }
  if ((counts['Psíquico'] || 0) >= 2) {
    clickMult *= 1.2;
    activeLabels.push('🔮 2+ Psíquico (+20% Clique)');
  }
  if ((counts['Pedra'] || 0) >= 2 || (counts['Terra'] || 0) >= 2) {
    dpsMult *= 1.15;
    activeLabels.push('🪨 2+ Pedra/Terra (+15% DPS)');
  }
  if ((counts['Normal'] || 0) >= 2 || (counts['Voador'] || 0) >= 2) {
    dpsMult *= 1.12;
    activeLabels.push('🪶 2+ Normal/Voador (+12% DPS)');
  }

  return { activeLabels, critBonus, moneyMult, dpsMult, xpMult, clickMult };
}

export function getSquadMemberPower(
  pokemonId: number,
  level: number,
  evolvedIds: number[] = [],
  equippedHeld?: Record<number, string | null>,
  isShiny = false
): number {
  const speciesMult = getPokemonPowerMultiplier(pokemonId);
  const evoMult = evolvedIds.includes(pokemonId) ? 2.5 : 1;
  const shinyMult = isShiny ? 1.25 : 1;
  let heldMult = 1;
  const itemId = equippedHeld?.[pokemonId];
  if (itemId) {
    const itemDef = HELD_ITEMS.find((h) => h.id === itemId);
    const pInfo = getPokemonById(pokemonId);
    if (itemId === 'choice-band') heldMult = 1.5;
    else if (itemDef?.targetType && pInfo.types.includes(itemDef.targetType)) {
      heldMult = 1.35;
    }
  }
  const base =
    8 * speciesMult * evoMult * shinyMult * heldMult * Math.pow(1.17, Math.max(0, level - 1));
  return Math.round(base);
}

export function getSquadXpForNextLevel(level: number): number {
  return Math.floor(70 * Math.pow(1.26, Math.max(0, level - 1)));
}

/**
 * Equipa um held item respeitando a quantidade possuída: se todas as cópias
 * já estiverem equipadas em outros Pokémon, o item é movido (não duplicado).
 * Sem cópia possuída, o estado não muda.
 */
export function equipHeldItem(
  state: GameState,
  pokemonId: number,
  itemId: string | null
): GameState {
  const equipped = { ...(state.equippedHeldItems || {}) };
  if (!itemId) {
    equipped[pokemonId] = null;
    return { ...state, equippedHeldItems: equipped };
  }
  const owned = state.ownedHeldItems?.[itemId] || 0;
  if (owned <= 0) return state;
  const holders = Object.entries(equipped)
    .filter(([, v]) => v === itemId)
    .map(([k]) => Number(k));
  if (!holders.includes(pokemonId) && holders.length >= owned) {
    // Move a cópia do primeiro portador para o novo Pokémon.
    equipped[holders[0]] = null;
  }
  equipped[pokemonId] = itemId as GameState['equippedHeldItems'][number];
  return { ...state, equippedHeldItems: equipped };
}

export function syncPartnerSquadState(state: GameState): GameState {
  const pid = state.activePartnerId;
  if (!pid || !state.squad.includes(pid)) return state;
  return {
    ...state,
    squadLevels: { ...state.squadLevels, [pid]: state.starterLevel },
    squadXp: { ...state.squadXp, [pid]: state.starterXp },
  };
}

export function getMaxSquadSlots(state: GameState): number {
  const baseSlots = Math.max(2, Math.min(6, state.unlockedSquadSlots || 2));
  const rebirthBonus = (state.skillTree['e-3'] || 0) > 0 ? 1 : 0;
  return Math.min(7, baseSlots + rebirthBonus);
}

export function getSquadUpgradeCost(level: number, discount = 0): number {
  const raw = 40 * Math.pow(1.3, Math.max(0, level - 1));
  return Math.max(1, Math.floor(raw * (1 - discount)));
}

export function computeCombatStats(
  state: GameState,
  activeBuffs: ActiveBuff[] = [],
  activeSkills?: ActiveSkillCooldowns,
  paralyzedSlotIndex?: number | null,
  megaMultiplier = 1
): ComputedCombatStats {
  const syn = computeSquadSynergies(state.squad);
  let evolutionMultiplier = 1;
  if (state.starterLevel >= 36) evolutionMultiplier = 4;
  else if (state.starterLevel >= 16) evolutionMultiplier = 2;

  const badgeMultiplier = Math.pow(1.28, state.badges.length);
  const trainerRank = getTrainerRank(state.achievements.length);
  const achievementMultiplier = (1 + state.achievements.length * 0.02) * trainerRank.multiplier;
  const eggAttackMult = 1 + state.hatchedAttackBonus;

  // Skill tree aggregation
  let skillClickMult = 1;
  let skillDpsMult = 1;
  let skillCritChance = 0;
  let skillCritMult = 0;
  let skillSuperEffBonus = 0;
  let skillMoneyMult = 1;
  let skillXpMult = 1;
  let skillQpMult = 1;
  let skillDiscount = 0;
  let skillEggSpeed = 1;
  let skillCatchBonus = 0;
  let skillShinyMult = 1;
  let autoClicksPerSec = 0;
  let attackSpeedMult = 1;
  let hasGolpeDevastador = false;
  let hasMestreEstrategista = false;
  let hasImperioSilph = false;
  let hasBencaoArceus = false;
  let megaPowerMult = 1;
  let megaDurationBonusSec = 0;

  for (const node of SKILL_TREE_NODES) {
    const rank = state.skillTree[node.id] || 0;
    if (rank <= 0) continue;
    const val = rank * node.valuePerRank;
    if (node.effectType === 'skill_click_mult') skillClickMult += val;
    if (node.effectType === 'skill_dps_mult') skillDpsMult += val;
    if (node.effectType === 'skill_crit_chance') skillCritChance += val;
    if (node.effectType === 'skill_crit_mult') {
      skillCritMult += val;
      autoClicksPerSec += rank * 2;
    }
    if (node.effectType === 'skill_super_eff') skillSuperEffBonus += val;
    if (node.effectType === 'skill_money_mult') skillMoneyMult += val;
    if (node.effectType === 'skill_qp_mult') skillQpMult += val;
    if (node.effectType === 'skill_shop_discount') skillDiscount += val;
    if (node.effectType === 'skill_egg_speed') skillEggSpeed += val;
    if (node.effectType === 'skill_evo_speed') skillXpMult += val;
    if (node.effectType === 'skill_catch_rate') skillCatchBonus += val;
    if (node.effectType === 'skill_shiny_chance') skillShinyMult += val;
    if (node.effectType === 'skill_attack_speed') attackSpeedMult += val;
    if (node.effectType === 'skill_mega_power') megaPowerMult += val;
    if (node.effectType === 'skill_mega_duration') megaDurationBonusSec += val;
    if (node.effectType === 'keystone_golpe_devastador') hasGolpeDevastador = true;
    if (node.effectType === 'keystone_mestre_estrategista') hasMestreEstrategista = true;
    if (node.effectType === 'keystone_imperio_silph') hasImperioSilph = true;
    if (node.effectType === 'keystone_bencao_arceus') hasBencaoArceus = true;
  }

  // Apply Research Lab bonuses
  for (const resId of state.completedResearch) {
    const res = RESEARCH_PROJECTS.find((r) => r.id === resId);
    if (!res) continue;
    if (res.bonusType === 'super_eff') skillSuperEffBonus += res.bonusValue;
    if (res.bonusType === 'egg_speed') skillEggSpeed += res.bonusValue;
    if (res.bonusType === 'catch_rate') skillCatchBonus += res.bonusValue;
    if (res.bonusType === 'global_dps') skillDpsMult += res.bonusValue;
  }

  // Apply Keystones & Squad Synergy doubling
  const synMult = hasMestreEstrategista ? 2 : 1;
  if (hasImperioSilph) skillDiscount += 0.2;
  if (hasBencaoArceus) {
    skillShinyMult *= 3;
    skillEggSpeed += 0.4;
  }

  // Vitamins from Battle Tower
  const proteinMult = 1 + (state.vitamins?.protein || 0) * 0.1;
  const carbosMult = 1 + (state.vitamins?.carbos || 0) * 0.1;

  // Held Item Amulet Coin (+25% money each equipped in squad)
  let heldAmuletMult = 1;
  for (const pid of state.squad) {
    if (state.equippedHeldItems?.[pid] === 'amulet-coin') {
      heldAmuletMult += 0.25;
    }
  }

  const berryAuras = getBerryAuras(state);

  // Shiny Diminishing Returns: +10% for first Shiny of a species, +1% per duplicate
  let shinyBonusTotal = 0;
  for (const count of Object.values(state.shinySpecies)) {
    if (count > 0) {
      shinyBonusTotal += 0.1 + (count - 1) * 0.01;
    }
  }
  const shinyMultiplier = 1 + shinyBonusTotal;

  // Shop upgrades + Partner Affection Hearts (+3% crit, +5% XP per heart)
  const affection = Math.min(5, Math.max(0, state.affectionHearts || 0));
  let critChance = 0.05 + skillCritChance + syn.critBonus * synMult + affection * 0.03;
  let critMultiplier = (hasGolpeDevastador ? 5.0 : 2.2) + skillCritMult;
  let shinyChance = (1 / 512) * skillShinyMult * (1 + berryAuras.shinyBonus); // Realistic 1/512 base
  let moneyMultiplier =
    1 * skillMoneyMult * heldAmuletMult * (1 + (syn.moneyMult - 1) * synMult) * (1 + berryAuras.moneyBonus);
  let xpMultiplier =
    1 * skillXpMult * (1 + (syn.xpMult - 1) * synMult) * (1 + affection * 0.05);
  let clickUpgradeMult = 1 * proteinMult * (1 + (syn.clickMult - 1) * synMult);
  let clickDpsRatio = 0;
  let dpsUpgradeMult = 1 * carbosMult * (1 + (syn.dpsMult - 1) * synMult) * (1 + berryAuras.dpsBonus);

  for (const upgId of state.purchasedUpgrades) {
    const upg = SPECIAL_UPGRADES.find((u) => u.id === upgId);
    if (!upg) continue;
    if (upg.effectType === 'crit_chance') critChance += upg.value;
    if (upg.effectType === 'crit_mult') {
      critMultiplier += upg.value;
      critChance += 0.08;
    }
    if (upg.effectType === 'double_money') moneyMultiplier *= upg.value;
    if (upg.effectType === 'shiny_charm') shinyChance *= upg.value;
    if (upg.effectType === 'click_boost') {
      clickUpgradeMult *= upg.value;
      if (upg.id === 'rainbow-wing-upg') critChance += 0.12;
    }
    if (upg.effectType === 'click_dps_ratio') clickDpsRatio += upg.value;
    if (upg.effectType === 'dps_boost') {
      dpsUpgradeMult *= upg.value;
      if (upg.id === 'sacred-ash') clickDpsRatio += 0.06;
      if (upg.id === 'kings-rock-upg') moneyMultiplier *= 2;
      if (upg.id === 'jade-orb-upg') moneyMultiplier *= 4;
    }
    if (upg.effectType === 'xp_boost') xpMultiplier *= upg.value;
    if (upg.effectType === 'synergy_pokedex_dps') {
      const uniqueCaught = Object.keys(state.capturedSpecies).filter(
        (id) => state.capturedSpecies[Number(id)] > 0
      ).length;
      dpsUpgradeMult *= 1 + uniqueCaught * upg.value;
    }
    if (upg.effectType === 'synergy_trainer_instinct') {
      const totalHelperLevels = Object.values(state.helpers).reduce((a, b) => a + b, 0);
      clickDpsRatio += Math.floor(totalHelperLevels / 10) * upg.value;
    }
  }

  // Buffs & Cooldown Skills
  let buffDamageMult = 1;
  let buffClickMult = 1;
  let buffMoneyMult = 1;
  let buffCritForce = false;

  const now = Date.now();
  for (const buff of activeBuffs) {
    if (buff.expiresAt <= now) continue;
    if (buff.type === 'frenzy') buffDamageMult *= buff.multiplier;
    if (buff.type === 'click_frenzy') buffClickMult *= buff.multiplier;
    if (buff.type === 'money') buffMoneyMult *= buff.multiplier;
    if (buff.type === 'crit') buffCritForce = true;
    if (buff.type === 'shiny') shinyChance *= buff.multiplier;
  }

  if (activeSkills) {
    if (activeSkills.xAttackUntil > now) buffDamageMult *= 2;
    if (activeSkills.payDayUntil > now) buffMoneyMult *= 3;
  }

  if (buffCritForce) critChance = 1;

  // Helper DPS + Cross-Synergies + Active 6-Slot Squad DPS
  const butterfreeLvl = state.helpers['butterfree-gust'] || 0;
  const geodudeLvl = state.helpers['geodude-roll'] || 0;
  const hasWingsSynergy = state.purchasedUpgrades.includes('synergy-wings');
  const hasStaticSynergy = state.purchasedUpgrades.includes('synergy-static');

  let helperDps = 0;
  for (const helper of TEAM_HELPERS) {
    const lvl = state.helpers[helper.id] || 0;
    if (lvl > 0) {
      let synBonus = 1;
      if (helper.id === 'pidgey-scout' && hasWingsSynergy) {
        synBonus += butterfreeLvl * 0.01;
      }
      if (helper.id === 'pikachu-spark' && hasStaticSynergy) {
        synBonus += geodudeLvl * 0.015;
      }
      helperDps += helper.baseDps * lvl * getHelperMilestoneMultiplier(lvl) * synBonus;
    }
  }

  let squadDps = 0;
  const squadBreakdownRaw: Array<{ id: number; name: string; rawDps: number }> = [];
  for (let i = 0; i < state.squad.length; i++) {
    const pid = state.squad[i];
    const sLvl = state.squadLevels[pid] || 1;
    const isParalyzed = paralyzedSlotIndex === i;
    const pwr = isParalyzed
      ? 0
      : getSquadMemberPower(
          pid,
          sLvl,
          state.evolvedSquadIds || [],
          state.equippedHeldItems,
          (state.shinySpecies[pid] || 0) > 0
        );
    squadDps += pwr;
    squadBreakdownRaw.push({ id: pid, name: getPokemonById(pid).name, rawDps: pwr });
  }

  const autoUnlocked = (state.autoClickerLevel || 0) > 0;
  const autoMult = autoUnlocked ? 1 + ((state.autoClickerLevel || 1) - 1) * 0.35 : 0;

  const effectiveMegaMult = megaMultiplier > 1 ? megaMultiplier * megaPowerMult : 1;

  const globalDpsFactor =
    badgeMultiplier *
    shinyMultiplier *
    achievementMultiplier *
    eggAttackMult *
    dpsUpgradeMult *
    skillDpsMult *
    attackSpeedMult *
    buffDamageMult *
    effectiveMegaMult;

  const totalDps = autoUnlocked
    ? Math.round((helperDps + squadDps) * globalDpsFactor * autoMult)
    : 0;
  const squadBreakdown = squadBreakdownRaw.map((item) => ({
    id: item.id,
    name: item.name,
    dps: autoUnlocked ? Math.round(item.rawDps * globalDpsFactor * autoMult) : 0,
  }));

  const baseClick =
    2 +
    (state.partnerTrainLevel - 1) * 2 +
    Math.floor(Math.pow(Math.max(0, state.partnerTrainLevel - 1), 1.22)) +
    Math.floor(Math.max(0, state.starterLevel - 1) * 0.6);

  const squadManualAssist = !autoUnlocked ? Math.round(squadDps * 0.08) : 0;

  const rawClick = Math.round(
    (baseClick + squadManualAssist) *
      evolutionMultiplier *
      badgeMultiplier *
      shinyMultiplier *
      achievementMultiplier *
      eggAttackMult *
      clickUpgradeMult *
      skillClickMult *
      buffDamageMult *
      buffClickMult *
      effectiveMegaMult
  );

  // Balanced Click + % of DPS
  const clickDamage = Math.max(1, Math.round(rawClick + totalDps * clickDpsRatio));

  const equippedBall = POKEBALL_TIERS.find((b) => b.id === state.equippedPokeball);
  const catchBonus =
    (equippedBall ? equippedBall.bonusCatchRate : 0) + skillCatchBonus + berryAuras.catchBonus;

  const passiveMoneyPerSec = hasImperioSilph
    ? Math.max(5, Math.round((KANTO_ROUTES[state.currentRouteIndex]?.order || 1) * 25 * moneyMultiplier))
    : 0;

  return {
    maxSquadSlots: getMaxSquadSlots(state),
    passiveMoneyPerSec,
    comboChargeMult: hasGolpeDevastador ? 2 : 1,
    squadBreakdown,
    clickDamage,
    totalDps,
    critChance: Math.min(1, critChance),
    critMultiplier,
    superEffectiveMult: 1.5 + skillSuperEffBonus,
    shinyChance,
    moneyMultiplier: moneyMultiplier * buffMoneyMult,
    xpMultiplier,
    qpMultiplier: skillQpMult,
    shopDiscount: Math.min(0.4, skillDiscount),
    eggSpeedMult: skillEggSpeed + berryAuras.eggSpeedBonus,
    badgeMultiplier,
    shinyMultiplier,
    achievementMultiplier,
    evolutionMultiplier,
    catchBonus,
    autoClicksPerSec,
    capturedPassiveDps: 0,
    skillCooldownSpeed: berryAuras.cooldownSpeed,
    megaPowerMult,
    megaDurationBonusSec,
  };
}

export function canRebirth(state: GameState): boolean {
  // Desbloqueia após Celadon (4ª insígnia): a primeira trava real é
  // Fuchsia/Saffron, então o Rebirth precisa estar disponível antes dela
  // para ser a solução — não um prêmio tardio sem uso.
  return (
    state.badges.includes('celadon-gym') ||
    state.badges.length >= 4 ||
    state.unlockedRouteIndex >= 11
  );
}

export function calculateRebirthPoints(state: GameState): number {
  if (!canRebirth(state)) return 0;
  const badgePts = state.badges.length * 2;
  const routePts = Math.floor(state.unlockedRouteIndex / 2);
  const moneyPts = Math.floor(Math.log10(Math.max(10, state.stats.runMoneyEarned)));
  const pokedexPts = Math.floor(
    Object.keys(state.capturedSpecies).filter((id) => state.capturedSpecies[Number(id)] > 0)
      .length / 15
  );
  // Piso de 8 PM: um Rebirth logo após Celadon já compra ranks reais da
  // Constelação (ex.: Equipe +50%/rank), senão renascer não resolve a trava.
  return Math.max(8, badgePts + routePts + Math.max(0, moneyPts - 6) + pokedexPts);
}

/** Regra única de compra da Constelação (UI e App usam a mesma). */
export function canBuySkillNode(state: GameState, nodeId: string): boolean {
  const node = SKILL_TREE_NODES.find((n) => n.id === nodeId);
  if (!node || node.id === 'center-root') return false;
  const rank = state.skillTree[nodeId] || 0;
  if (rank >= node.maxRank || state.masterPoints < node.cost) return false;
  if (node.parentId && (state.skillTree[node.parentId] || 0) <= 0) return false;
  if (node.minRebirths && state.totalRebirths < node.minRebirths) return false;
  return true;
}

export function evaluateAchievements(state: GameState): string[] {
  const uniqueCaught = Object.keys(state.capturedSpecies).filter(
    (id) => state.capturedSpecies[Number(id)] > 0
  ).length;

  const checks: Array<[string, boolean]> = [
    ['clicks-100', state.stats.totalClicks >= 100],
    ['clicks-1000', state.stats.totalClicks >= 1000],
    ['clicks-10000', state.stats.totalClicks >= 10000],
    ['kills-100', state.stats.totalKills >= 100],
    ['kills-1000', state.stats.totalKills >= 1000],
    ['catch-10', uniqueCaught >= 10],
    ['catch-50', uniqueCaught >= 50],
    ['catch-100', uniqueCaught >= 100],
    ['catch-151', uniqueCaught >= 151],
    ['catch-251', uniqueCaught >= 251],
    ['catch-386', uniqueCaught >= 386],
    ['shiny-1', state.stats.totalShiniesCaught >= 1],
    ['shiny-5', state.stats.totalShiniesCaught >= 5],
    ['eggs-5', state.stats.totalEggsHatched >= 5],
    ['badge-brock', state.badges.includes('pewter-gym')],
    [
      'badge-8',
      [
        'pewter-gym',
        'cerulean-gym',
        'vermilion-gym',
        'celadon-gym',
        'fuchsia-gym',
        'saffron-gym',
        'cinnabar-gym',
        'viridian-gym',
      ].every((b) => state.badges.includes(b)),
    ],
    ['champion', state.badges.includes('champion-blue')],
    ['johto-champion', state.badges.includes('champion-red')],
    ['hoenn-champion', state.badges.includes('champion-steven')],
    ['rebirth-1', state.totalRebirths >= 1],
  ];

  const newlyUnlocked: string[] = [];
  for (const [id, ok] of checks) {
    if (ok && !state.achievements.includes(id)) newlyUnlocked.push(id);
  }
  return newlyUnlocked;
}

export function applySquadEvolution(
  prev: GameState,
  fromId: number,
  toId: number,
  opts?: { questPointsCost?: number; stoneId?: keyof GameState['stones'] }
): GameState {
  if ((prev.capturedSpecies[fromId] || 0) === 0 && !prev.squad.includes(fromId)) {
    return prev;
  }
  if (opts?.questPointsCost && prev.questPoints < opts.questPointsCost) {
    return prev;
  }
  if (opts?.stoneId && (prev.stones?.[opts.stoneId] || 0) < 1) {
    return prev;
  }

  const fromLvl = prev.squadLevels[fromId] || 1;
  const existingToLvl = prev.squadLevels[toId] || 1;
  const preservedLvl = Math.max(fromLvl, existingToLvl);
  const preservedXp = prev.squadXp[fromId] || 0;
  const preservedItem = prev.equippedHeldItems[fromId] ?? prev.equippedHeldItems[toId] ?? null;

  const nextSquadLevels = { ...prev.squadLevels, [toId]: preservedLvl };
  const nextSquadXp = { ...prev.squadXp, [toId]: preservedXp };
  const nextEquippedHeldItems = { ...prev.equippedHeldItems };
  if (preservedItem) {
    nextEquippedHeldItems[toId] = preservedItem;
    if (prev.equippedHeldItems[fromId] === preservedItem) {
      delete nextEquippedHeldItems[fromId];
    }
  }

  const nextEvolved = prev.evolvedSquadIds.includes(toId)
    ? prev.evolvedSquadIds
    : [...prev.evolvedSquadIds, toId];

  const nextSquad = prev.squad.includes(fromId)
    ? prev.squad.includes(toId)
      ? prev.squad.filter((id) => id !== fromId)
      : prev.squad.map((id) => (id === fromId ? toId : id))
    : prev.squad;

  const nextStones = opts?.stoneId
    ? {
        ...prev.stones,
        [opts.stoneId]: Math.max(0, (prev.stones?.[opts.stoneId] || 0) - 1),
      }
    : prev.stones;

  return {
    ...prev,
    questPoints: opts?.questPointsCost
      ? prev.questPoints - opts.questPointsCost
      : prev.questPoints,
    stones: nextStones,
    seenSpecies: { ...prev.seenSpecies, [toId]: 1 },
    capturedSpecies: {
      ...prev.capturedSpecies,
      [toId]: (prev.capturedSpecies[toId] || 0) + 1,
    },
    squad: nextSquad,
    squadLevels: nextSquadLevels,
    squadXp: nextSquadXp,
    equippedHeldItems: nextEquippedHeldItems,
    evolvedSquadIds: nextEvolved,
    activePartnerId: prev.activePartnerId === fromId ? toId : prev.activePartnerId,
    stats: {
      ...prev.stats,
      totalCaptured: prev.stats.totalCaptured + 1,
    },
  };
}

export function createStateAfterRebirth(prev: GameState, gainedMp: number): GameState {
  return {
    ...prev,
    starterLevel: 5,
    starterXp: 0,
    partnerTrainLevel: 1,
    money: 0,
    currentRouteIndex: 0,
    unlockedRouteIndex: 0,
    routeKills: {},
    badges: [],
    helpers: {},
    purchasedUpgrades: [],
    masterPoints: prev.masterPoints + gainedMp,
    totalRebirths: prev.totalRebirths + 1,
    partnerHpFraction: 1,
    stats: { ...prev.stats, runMoneyEarned: 0 },
  };
}

function nonNegNum(val: unknown, fallback: number, min = 0): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min ? val : fallback;
}

function sanitizeNumMap(
  map: Record<string, number> | undefined,
  min = 0
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!map || typeof map !== 'object') return out;
  for (const [k, v] of Object.entries(map)) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= min) out[k] = v;
  }
  return out;
}

function dedupeStrings(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(new Set(list.filter((x): x is string => typeof x === 'string')));
}

export function sanitizeState(state: GameState): GameState {
  const initial = createInitialState();
  const validThemes = new Set(['light', 'rotom-dark', 'oled-night']);
  const validTime = new Set(['auto', 'day', 'sunset', 'night']);
  const validNotation = new Set(['compact', 'scientific']);

  const maxRouteIdx = KANTO_ROUTES.length - 1;
  const currentRouteIndex = Math.min(
    maxRouteIdx,
    Math.max(0, Math.floor(nonNegNum(state.currentRouteIndex, 0)))
  );
  const unlockedRouteIndex = Math.min(
    maxRouteIdx,
    Math.max(currentRouteIndex, Math.floor(nonNegNum(state.unlockedRouteIndex, 0)))
  );

  const uniqueSquad = Array.isArray(state.squad)
    ? Array.from(new Set(state.squad.filter((id) => Number.isInteger(id) && id >= 1 && id <= 386)))
    : [];

  // Hardening (sessão noturna 2026-12-09): campos que antes passavam pelo
  // spread sem validação. Saves legítimos já têm valores válidos, então o
  // comportamento normal não muda; só entradas corrompidas/adulteradas são
  // normalizadas ou descartadas.
  const skillMaxRank = new Map(SKILL_TREE_NODES.map((n) => [n.id, n.maxRank]));
  const sanitizedSkillTree: Record<string, number> = {};
  if (state.skillTree && typeof state.skillTree === 'object') {
    for (const [nodeId, rank] of Object.entries(state.skillTree)) {
      if (typeof rank !== 'number' || !Number.isFinite(rank)) continue;
      const floored = Math.max(0, Math.floor(rank));
      const maxRank = skillMaxRank.get(nodeId);
      sanitizedSkillTree[nodeId] = maxRank !== undefined ? Math.min(maxRank, floored) : floored;
    }
  }
  if (!sanitizedSkillTree['center-root']) sanitizedSkillTree['center-root'] = 1;

  const validHeldItemIds = new Set(HELD_ITEMS.map((i) => i.id));
  const sanitizedEquippedHeldItems: GameState['equippedHeldItems'] = {};
  if (state.equippedHeldItems && typeof state.equippedHeldItems === 'object') {
    for (const [key, value] of Object.entries(state.equippedHeldItems)) {
      const pokemonId = Number(key);
      if (!Number.isInteger(pokemonId) || pokemonId < 1 || pokemonId > 386) continue;
      if (value === null) sanitizedEquippedHeldItems[pokemonId] = null;
      else if (typeof value === 'string' && validHeldItemIds.has(value))
        sanitizedEquippedHeldItems[pokemonId] = value as NonNullable<
          GameState['equippedHeldItems'][number]
        >;
    }
  }

  const sanitizedEggs = (Array.isArray(state.incubatingEggs) ? state.incubatingEggs : [])
    .filter(
      (egg) =>
        egg &&
        typeof egg === 'object' &&
        Array.isArray(egg.pool) &&
        egg.pool.length > 0 &&
        egg.pool.every((id) => Number.isInteger(id) && id >= 1 && id <= 386) &&
        typeof egg.requiredKills === 'number' &&
        Number.isFinite(egg.requiredKills) &&
        egg.requiredKills > 0
    )
    .map((egg) => {
      const requiredKills = Math.floor(egg.requiredKills);
      return {
        ...egg,
        requiredKills,
        progress: Math.min(requiredKills, Math.floor(nonNegNum(egg.progress, 0))),
      };
    });

  const isPlainEntry = (entry: unknown): boolean =>
    typeof entry === 'object' && entry !== null && !Array.isArray(entry);

  const sanitized: GameState = {
    ...initial,
    ...state,
    saveVersion: CURRENT_SAVE_VERSION,
    freeSpinReadyAt: nonNegNum(state.freeSpinReadyAt, 0),
    partnerHpFraction:
      typeof state.partnerHpFraction === 'number' &&
      Number.isFinite(state.partnerHpFraction)
        ? Math.min(1, Math.max(0, state.partnerHpFraction))
        : 1,
    gymDefeats: sanitizeNumMap(state.gymDefeats),
    rebirthHintLastShownAt: nonNegNum(state.rebirthHintLastShownAt, 0),
    affectionHearts: Math.min(5, Math.floor(nonNegNum(state.affectionHearts, 0))),
    starterLevel: Math.max(1, Math.floor(nonNegNum(state.starterLevel, 1, 1))),
    starterXp: nonNegNum(state.starterXp, 0),
    partnerTrainLevel: Math.max(1, Math.floor(nonNegNum(state.partnerTrainLevel, 1, 1))),
    autoClickerLevel: Math.floor(nonNegNum(state.autoClickerLevel, 0)),
    unlockedSquadSlots: Math.min(6, Math.max(2, Math.floor(nonNegNum(state.unlockedSquadSlots, 2, 2)))),
    money: nonNegNum(state.money, 0),
    questPoints: nonNegNum(state.questPoints, 0),
    rareCandies: Math.floor(nonNegNum(state.rareCandies, 0)),
    masterBallCharges: Math.floor(nonNegNum(state.masterBallCharges, 0)),
    battlePoints: Math.floor(nonNegNum(state.battlePoints, 0)),
    towerFloor: Math.max(1, Math.floor(nonNegNum(state.towerFloor, 1, 1))),
    masterPoints: Math.floor(nonNegNum(state.masterPoints, 0)),
    totalRebirths: Math.floor(nonNegNum(state.totalRebirths, 0)),
    hatchedAttackBonus: nonNegNum(state.hatchedAttackBonus, 0),
    eggSlots: Math.max(1, Math.floor(nonNegNum(state.eggSlots, 1, 1))),
    currentRouteIndex,
    unlockedRouteIndex,
    squad: uniqueSquad,
    activePartnerId:
      typeof state.activePartnerId === 'number' &&
      Number.isInteger(state.activePartnerId) &&
      state.activePartnerId >= 1 &&
      state.activePartnerId <= 386
        ? state.activePartnerId
        : null,
    squadLevels: sanitizeNumMap(state.squadLevels, 1),
    squadXp: sanitizeNumMap(state.squadXp),
    helpers: sanitizeNumMap(state.helpers),
    capturedSpecies: sanitizeNumMap(state.capturedSpecies),
    shinySpecies: sanitizeNumMap(state.shinySpecies),
    seenSpecies: sanitizeNumMap(state.seenSpecies),
    defeatedSpecies: sanitizeNumMap(state.defeatedSpecies),
    routeKills: sanitizeNumMap(state.routeKills),
    ownedHeldItems: sanitizeNumMap(state.ownedHeldItems),
    badges: dedupeStrings(state.badges),
    ownedPokeballs:
      Array.isArray(state.ownedPokeballs) && state.ownedPokeballs.length > 0
        ? state.ownedPokeballs
        : ['pokeball'],
    purchasedUpgrades: dedupeStrings(state.purchasedUpgrades),
    ownedMegaStones: dedupeStrings(state.ownedMegaStones),
    claimedRegionStarters:
      Array.isArray(state.claimedRegionStarters) && state.claimedRegionStarters.length > 0
        ? state.claimedRegionStarters
        : ['kanto'],
    evolvedSquadIds: Array.isArray(state.evolvedSquadIds)
      ? Array.from(
          new Set(
            state.evolvedSquadIds.filter(
              (id) => Number.isInteger(id) && id >= 1 && id <= 386
            )
          )
        )
      : [],
    completedResearch: dedupeStrings(state.completedResearch),
    incubatingEggs: sanitizedEggs,
    activeExpeditions: Array.isArray(state.activeExpeditions)
      ? state.activeExpeditions.filter(isPlainEntry)
      : [],
    hallOfFame: Array.isArray(state.hallOfFame) ? state.hallOfFame.filter(isPlainEntry) : [],
    stats: {
      totalClicks: Math.floor(nonNegNum(state.stats?.totalClicks, initial.stats.totalClicks)),
      totalKills: Math.floor(nonNegNum(state.stats?.totalKills, initial.stats.totalKills)),
      totalMoneyEarned: nonNegNum(state.stats?.totalMoneyEarned, initial.stats.totalMoneyEarned),
      runMoneyEarned: nonNegNum(state.stats?.runMoneyEarned, initial.stats.runMoneyEarned),
      totalShiniesCaught: Math.floor(
        nonNegNum(state.stats?.totalShiniesCaught, initial.stats.totalShiniesCaught)
      ),
      totalCaptured: Math.floor(nonNegNum(state.stats?.totalCaptured, initial.stats.totalCaptured)),
      totalEggsHatched: Math.floor(
        nonNegNum(state.stats?.totalEggsHatched, initial.stats.totalEggsHatched)
      ),
      totalQuestsCompleted: Math.floor(
        nonNegNum(state.stats?.totalQuestsCompleted, initial.stats.totalQuestsCompleted)
      ),
      highestCrit: nonNegNum(state.stats?.highestCrit, initial.stats.highestCrit),
      totalPlaySeconds: nonNegNum(state.stats?.totalPlaySeconds, initial.stats.totalPlaySeconds),
      trainerAvatarId: Math.floor(
        nonNegNum(state.stats?.trainerAvatarId, initial.stats.trainerAvatarId)
      ),
    },
    skillTree: sanitizedSkillTree,
    equippedHeldItems: sanitizedEquippedHeldItems,
    stones: { ...initial.stones, ...sanitizeNumMap(state.stones) },
    shards: { ...initial.shards, ...sanitizeNumMap(state.shards) },
    berrySeeds: { ...initial.berrySeeds, ...sanitizeNumMap(state.berrySeeds) },
    vitamins: {
      protein: nonNegNum(state.vitamins?.protein, initial.vitamins.protein),
      carbos: nonNegNum(state.vitamins?.carbos, initial.vitamins.carbos),
    },
    activeResearch:
      state.activeResearch && typeof state.activeResearch === 'object'
        ? {
            ...state.activeResearch,
            progress: Math.floor(nonNegNum(state.activeResearch.progress, 0)),
          }
        : null,
    berryPlots:
      Array.isArray(state.berryPlots) && state.berryPlots.length === 6
        ? state.berryPlots.map((plot, i) => ({
            plotIndex: i,
            berryId: plot && typeof plot === 'object' ? (plot.berryId ?? null) : null,
            plantedAt: nonNegNum(plot?.plantedAt, 0),
            growSeconds: Math.max(1, Math.floor(nonNegNum(plot?.growSeconds, 60))),
          }))
        : initial.berryPlots,
    achievements: dedupeStrings(state.achievements),
    settings: {
      ...initial.settings,
      ...(state.settings || {}),
      theme: validThemes.has(state.settings?.theme) ? state.settings.theme : 'light',
      timeOfDay: validTime.has(state.settings?.timeOfDay) ? state.settings.timeOfDay : 'auto',
      numberNotation: validNotation.has(state.settings?.numberNotation || '')
        ? state.settings.numberNotation
        : 'compact',
      volume: Math.min(1, Math.max(0, nonNegNum(state.settings?.volume, 0.7))),
    },
    lastSavedAt: nonNegNum(state.lastSavedAt, Date.now()),
  };
  return syncPartnerSquadState(sanitized);
}

export function loadGameState(): GameState {
  const tryParse = (raw: string | null): GameState | null => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<GameState>;
      if (!parsed || typeof parsed !== 'object') return null;
      return sanitizeState(mergeLoadedState(parsed));
    } catch {
      return null;
    }
  };

  try {
    const primary = tryParse(localStorage.getItem(SAVE_KEY));
    const loaded = primary || tryParse(localStorage.getItem(BACKUP_SAVE_KEY)) || createInitialState();
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', loaded.settings.theme);
    }
    return loaded;
  } catch {
    const fallback = createInitialState();
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', fallback.settings.theme);
    }
    return fallback;
  }
}

function mergeLoadedState(parsed: Partial<GameState>): GameState {
  const initial = createInitialState();
  return {
    ...initial,
    ...parsed,
    stats: { ...initial.stats, ...(parsed.stats || {}) },
    settings: { ...initial.settings, ...(parsed.settings || {}) },
    routeKills: parsed.routeKills || {},
    helpers: parsed.helpers || {},
    seenSpecies: parsed.seenSpecies || {},
    defeatedSpecies: parsed.defeatedSpecies || {},
    capturedSpecies: parsed.capturedSpecies || {},
    shinySpecies: parsed.shinySpecies || {},
    squad: parsed.squad || [],
    squadLevels: parsed.squadLevels || {},
    squadXp: parsed.squadXp || {},
    evolvedSquadIds: parsed.evolvedSquadIds || [],
    ownedHeldItems: parsed.ownedHeldItems || {},
    equippedHeldItems: parsed.equippedHeldItems || {},
    vitamins: parsed.vitamins || { protein: 0, carbos: 0 },
    stones: { ...initial.stones, ...(parsed.stones || {}) },
    shards: { ...initial.shards, ...(parsed.shards || {}) },
    berryPlots:
      parsed.berryPlots && parsed.berryPlots.length === 6
        ? parsed.berryPlots
        : initial.berryPlots,
    berrySeeds: { ...initial.berrySeeds, ...(parsed.berrySeeds || {}) },
    activeExpeditions: parsed.activeExpeditions || [],
    hallOfFame: parsed.hallOfFame || [],
    completedResearch: parsed.completedResearch || [],
    badges: parsed.badges || [],
    ownedPokeballs: parsed.ownedPokeballs || ['pokeball'],
    purchasedUpgrades: parsed.purchasedUpgrades || [],
    ownedMegaStones: parsed.ownedMegaStones || [],
    claimedRegionStarters: parsed.claimedRegionStarters || ['kanto'],
    incubatingEggs: parsed.incubatingEggs || [],
    activeQuests:
      parsed.activeQuests && parsed.activeQuests.length === 3
        ? parsed.activeQuests
        : initial.activeQuests,
    skillTree: { 'center-root': 1, ...(parsed.skillTree || {}) },
    partnerHpFraction: parsed.partnerHpFraction ?? 1,
    gymDefeats: parsed.gymDefeats || {},
    rebirthHintLastShownAt: parsed.rebirthHintLastShownAt || 0,
    achievements: parsed.achievements || [],
  };
}

export function saveGameState(state: GameState) {
  try {
    const payload = JSON.stringify({
      ...state,
      saveVersion: CURRENT_SAVE_VERSION,
      lastSavedAt: Date.now(),
    });
    const prevRaw = localStorage.getItem(SAVE_KEY);
    if (prevRaw) {
      localStorage.setItem(BACKUP_SAVE_KEY, prevRaw);
    }
    localStorage.setItem(SAVE_KEY, payload);
  } catch {
    // Ignore storage quota errors
  }
}

export function exportSaveString(state: GameState): string {
  const json = JSON.stringify({
    ...state,
    saveVersion: CURRENT_SAVE_VERSION,
    lastSavedAt: Date.now(),
  });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function importSaveString(str: string): GameState | null {
  try {
    const bin = atob(str.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    let json: string;
    try {
      json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      json = decodeURIComponent(escape(bin));
    }
    const parsed = JSON.parse(json) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || !('stats' in parsed)) return null;
    return sanitizeState(mergeLoadedState(parsed));
  } catch {
    return null;
  }
}

export interface OfflineReport {
  secondsAway: number;
  kills: number;
  moneyEarned: number;
  xpEarned: number;
}

export function calculateOfflineProgress(
  state: GameState,
  nowMs = Date.now()
): OfflineReport | null {
  if (!state.starter || !state.lastSavedAt) return null;
  const elapsedSeconds = Math.floor((nowMs - state.lastSavedAt) / 1000);
  if (elapsedSeconds < 15) return null;

  const stats = computeCombatStats(state);
  if (stats.totalDps <= 0) return null;

  const effectiveSeconds = Math.min(elapsedSeconds, 8 * 3600);
  let route = KANTO_ROUTES[state.currentRouteIndex] || KANTO_ROUTES[0];
  if (route.isGym && state.currentRouteIndex > 0) {
    route = KANTO_ROUTES[state.currentRouteIndex - 1];
  }

  const avgHp =
    route.spawns.reduce((acc, s) => acc + s.hp, 0) / Math.max(1, route.spawns.length);
  const avgMoney =
    route.spawns.reduce((acc, s) => acc + s.rewardMoney, 0) /
    Math.max(1, route.spawns.length);
  const avgXp =
    route.spawns.reduce((acc, s) => acc + s.rewardXp, 0) /
    Math.max(1, route.spawns.length);

  const totalDamage = stats.totalDps * effectiveSeconds * 0.75;
  const kills = Math.max(1, Math.floor(totalDamage / avgHp));
  const moneyEarned = Math.max(1, Math.round(kills * avgMoney * stats.moneyMultiplier));
  const xpEarned = Math.max(1, Math.round(kills * avgXp * stats.xpMultiplier));

  return { secondsAway: elapsedSeconds, kills, moneyEarned, xpEarned };
}

function formatCompactDecimal(val: number): string {
  const fixed = val.toFixed(2).replace(/\.?0+$/, '');
  return fixed.replace('.', ',');
}

export function formatNumber(
  n: number,
  notation: 'compact' | 'scientific' = 'compact'
): string {
  if (!Number.isFinite(n)) return '0';
  if (n < 0) return `-${formatNumber(Math.abs(n), notation)}`;
  if (n < 10_000) return Math.floor(n).toLocaleString('pt-BR');

  if (notation === 'scientific') {
    const exp = Math.floor(Math.log10(n));
    const mantissa = n / Math.pow(10, exp);
    return `${formatCompactDecimal(mantissa)}e${exp}`;
  }

  if (n >= 1e36) {
    const exp = Math.floor(Math.log10(n));
    const mantissa = n / Math.pow(10, exp);
    return `${formatCompactDecimal(mantissa)}e${exp}`;
  }
  if (n >= 1e33) return `${formatCompactDecimal(n / 1e33)}Dc`;
  if (n >= 1e30) return `${formatCompactDecimal(n / 1e30)}No`;
  if (n >= 1e27) return `${formatCompactDecimal(n / 1e27)}Oc`;
  if (n >= 1e24) return `${formatCompactDecimal(n / 1e24)}Sp`;
  if (n >= 1e21) return `${formatCompactDecimal(n / 1e21)}Sx`;
  if (n >= 1e18) return `${formatCompactDecimal(n / 1e18)}Qi`;
  if (n >= 1e15) return `${formatCompactDecimal(n / 1e15)}Qa`;
  if (n >= 1e12) return `${formatCompactDecimal(n / 1e12)}T`;
  if (n >= 1e9) return `${formatCompactDecimal(n / 1e9)}B`;
  if (n >= 1e6) return `${formatCompactDecimal(n / 1e6)}M`;
  return `${formatCompactDecimal(n / 1e3)}K`;
}

export function getBallContextBonus(
  ballId: PokeballId,
  enemyInfo: KantoPokemonInfo,
  routeTheme: RouteTheme,
  capturedSpecies: Record<number, number>,
  timeOfDay: string
): { extraCatch: number; moneyMult: number; xpMult: number } {
  const ball = POKEBALL_TIERS.find((b) => b.id === ballId);
  if (!ball) return { extraCatch: 0, moneyMult: 1, xpMult: 1 };

  let extraCatch = 0;
  const cond = ball.conditionalCatchBonus || 0;

  if (ballId === 'diveball') {
    if (routeTheme === 'water' || enemyInfo.types.some((t) => t === 'Água' || t === 'Gelo')) {
      extraCatch = cond;
    }
  } else if (ballId === 'netball') {
    if (enemyInfo.types.some((t) => t === 'Inseto' || t === 'Água')) {
      extraCatch = cond;
    }
  } else if (ballId === 'duskball') {
    if (
      routeTheme === 'cave' ||
      routeTheme === 'gym' ||
      timeOfDay === 'night' ||
      enemyInfo.types.some((t) => t === 'Fantasma' || t === 'Pedra' || t === 'Veneno')
    ) {
      extraCatch = cond;
    }
  } else if (ballId === 'quickball') {
    const r = getPokemonRarity(enemyInfo.id);
    if (r === 'Comum' || r === 'Incomum') {
      extraCatch = cond;
    }
  } else if (ballId === 'repeatball') {
    if ((capturedSpecies[enemyInfo.id] || 0) > 0) {
      extraCatch = cond;
    }
  }

  return {
    extraCatch,
    moneyMult: 1 + (ball.moneyCatchBonus || 0),
    xpMult: 1 + (ball.xpCatchBonus || 0),
  };
}
