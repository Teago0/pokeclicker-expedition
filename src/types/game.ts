export type StarterId = 'charmander' | 'bulbasaur' | 'squirtle';

export type RegionId = 'kanto' | 'johto' | 'hoenn';

export type PokemonRarity = 'Comum' | 'Incomum' | 'Raro' | 'Épico' | 'Lendário';

export type PokemonType =
  | 'Normal'
  | 'Fogo'
  | 'Água'
  | 'Planta'
  | 'Elétrico'
  | 'Gelo'
  | 'Lutador'
  | 'Veneno'
  | 'Terra'
  | 'Voador'
  | 'Psíquico'
  | 'Inseto'
  | 'Pedra'
  | 'Fantasma'
  | 'Dragão'
  | 'Sombrio'
  | 'Aço'
  | 'Fada';

export type RouteTheme =
  | 'grass'
  | 'forest'
  | 'cave'
  | 'water'
  | 'gym'
  | 'elite-four';

export interface KantoPokemonInfo {
  id: number;
  name: string;
  types: PokemonType[];
  baseCatchRate: number; // 0.05 to 0.25
}

export interface RouteSpawnEntry {
  pokemonId: number;
  hp: number;
  rewardMoney: number;
  rewardXp: number;
  levelLabel?: number;
}

export interface RouteData {
  id: string;
  region?: RegionId;
  order: number;
  shortLabel: string;
  name: string;
  subtitle: string;
  theme: RouteTheme;
  accentColor: string;
  isGym: boolean;
  isBossRoute?: boolean;
  isEliteFour?: boolean;
  gymLeader?: string;
  gymType?: PokemonType;
  badgeName?: string;
  badgeIcon?: string;
  requiredKillsToUnlockNext: number;
  timerSeconds?: number;
  spawns: RouteSpawnEntry[];
}

export interface TeamHelper {
  id: string;
  pokemonId: number;
  name: string;
  type: PokemonType;
  description: string;
  baseCost: number;
  baseDps: number;
  unlockRouteOrder: number;
}

export type PokeballId =
  | 'pokeball'
  | 'greatball'
  | 'diveball'
  | 'netball'
  | 'duskball'
  | 'quickball'
  | 'ultraball'
  | 'repeatball'
  | 'luxuryball';

export interface PokeballTier {
  id: PokeballId;
  variant:
    | 'poke'
    | 'great'
    | 'dive'
    | 'net'
    | 'dusk'
    | 'quick'
    | 'ultra'
    | 'repeat'
    | 'luxury';
  name: string;
  description: string;
  specialtyTag?: string;
  bonusCatchRate: number;
  bonusTypes?: PokemonType[];
  conditionalCatchBonus?: number;
  moneyCatchBonus?: number;
  xpCatchBonus?: number;
  cost: number;
  color: string;
}

export interface SpecialUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  icon: string;
  itemSlug: string;
  effectType:
    | 'crit_chance'
    | 'crit_mult'
    | 'double_money'
    | 'shiny_charm'
    | 'click_boost'
    | 'click_dps_ratio'
    | 'dps_boost'
    | 'xp_boost'
    | 'synergy_pidgey_butterfree'
    | 'synergy_pikachu_geodude'
    | 'synergy_trainer_instinct'
    | 'synergy_pokedex_dps';
  value: number;
  minRouteOrder?: number;
}

export type SkillBranch = 'center' | 'north' | 'east' | 'south' | 'west';
export type SkillTier = 'keystone' | 'medium' | 'minor';

export type HeldItemId =
  | 'charcoal'
  | 'mystic-water'
  | 'magnet'
  | 'choice-band'
  | 'lucky-egg'
  | 'amulet-coin';

export interface HeldItemDef {
  id: HeldItemId;
  name: string;
  description: string;
  bpCost: number;
  targetType?: PokemonType;
}

export interface ResearchDef {
  id: string;
  name: string;
  description: string;
  goalType: 'kills' | 'captures';
  target: number;
  rewardText: string;
  bonusType: 'super_eff' | 'egg_speed' | 'catch_rate' | 'global_dps';
  bonusValue: number;
}

export interface ActiveResearch {
  id: string;
  progress: number;
}

export interface CombatLogEntry {
  id: number;
  text: string;
  tone: 'money' | 'shiny' | 'egg' | 'evo' | 'info';
}

export interface SkillNode {
  id: string;
  branch: SkillBranch;
  tier: SkillTier;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  itemSlug: string;
  cost: number;
  maxRank: number;
  parentId?: string;
  x: number; // 0..600 SVG canvas
  y: number; // 0..520 SVG canvas
  effectType:
    | 'center_root'
    | 'skill_click_mult'
    | 'skill_crit_chance'
    | 'skill_crit_mult'
    | 'skill_super_eff'
    | 'skill_auto_click'
    | 'skill_dps_mult'
    | 'skill_attack_speed'
    | 'skill_evo_speed'
    | 'skill_money_mult'
    | 'skill_qp_mult'
    | 'skill_shop_discount'
    | 'skill_egg_speed'
    | 'skill_catch_rate'
    | 'skill_shiny_chance'
    | 'keystone_golpe_devastador'
    | 'keystone_mestre_estrategista'
    | 'keystone_imperio_silph'
    | 'keystone_bencao_arceus'
    | 'skill_mega_power'
    | 'skill_mega_duration';
  valuePerRank: number;
  minRebirths?: number;
}

export interface MegaStoneDef {
  id: string;
  name: string;
  basePokemonId: number;
  megaPokemonId: number;
  megaName: string;
  cost: number;
  qpCost: number;
  color: string;
  damageMult: number;
  /** Mega evolução inata: não exige comprar nem equipar uma Mega Stone. */
  stoneFree?: boolean;
}

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'master';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: AchievementTier;
}

export type EggRarity = 'comum' | 'raro' | 'fossil' | 'misterioso';

export interface EggItem {
  uid: string;
  rarity: EggRarity;
  name: string;
  progress: number;
  requiredKills: number;
  pool: number[];
}

export type QuestType = 'route_kills' | 'catch_type' | 'crit_clicks' | 'gym_wins';

export interface QuestItem {
  uid: string;
  type: QuestType;
  title: string;
  target: number;
  progress: number;
  rewardQp: number;
  targetRouteId?: string;
  targetType?: PokemonType;
}

export interface ActiveSkillCooldowns {
  xAttackUntil: number;
  xAttackCdUntil: number;
  tacticalBallArmed: boolean;
  tacticalBallCdUntil: number;
  payDayUntil: number;
  payDayCdUntil: number;
}

export interface ActiveBuff {
  id: string;
  label: string;
  type: 'frenzy' | 'click_frenzy' | 'money' | 'crit' | 'shiny';
  multiplier: number;
  expiresAt: number;
}

export interface SkyEvent {
  id: number;
  kind: 'rocket' | 'pidgey';
  yPct: number;
  buffType: 'frenzy' | 'click_frenzy' | 'money';
  expiresAt?: number;
}

export interface FloatingDamage {
  id: number;
  x: number;
  y: number;
  amount: number;
  isCrit: boolean;
  isSuperEffective?: boolean;
}

export interface AttackProjectile {
  id: number;
  pokemonId: number;
  type: PokemonType;
  startX: number;
  startY: number;
}

export interface HitParticle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  color: string;
}

export interface GameSettings {
  theme: 'light' | 'rotom-dark' | 'oled-night';
  timeOfDay: 'auto' | 'day' | 'sunset' | 'night';
  autoAdvanceRoute: boolean;
  showCaptureToasts: boolean;
  showFloatingDamage: boolean;
  soundEnabled: boolean;
  volume: number;
  numberNotation?: 'compact' | 'scientific';
  reducedMotion?: boolean;
  assistAutoClick?: boolean;
  holdToAttack?: boolean;
  highContrastText?: boolean;
  assistAutoCollect?: boolean;
}

export interface GameStats {
  totalClicks: number;
  totalKills: number;
  totalMoneyEarned: number;
  runMoneyEarned: number;
  totalShiniesCaught: number;
  totalCaptured: number;
  totalEggsHatched: number;
  totalQuestsCompleted: number;
  highestCrit: number;
  totalPlaySeconds: number;
  trainerAvatarId: number;
}

export type EvolutionStoneId =
  | 'fire-stone'
  | 'water-stone'
  | 'thunder-stone'
  | 'leaf-stone'
  | 'moon-stone'
  | 'link-cable';

export type ElementShardId =
  | 'fogo'
  | 'agua'
  | 'planta'
  | 'eletrico'
  | 'psiquico'
  | 'pedra';

export type BerryId = 'oran' | 'sitrus' | 'leppa' | 'lum' | 'razz' | 'starf';

export interface BerryPlotState {
  plotIndex: number;
  berryId: BerryId | null;
  plantedAt: number;
  growSeconds: number;
}

export interface ActiveExpedition {
  uid: string;
  missionId: string;
  pokemonId: number;
  startedAt: number;
  endsAt: number;
}

export interface HallOfFameEntry {
  id: string;
  completedAt: number;
  rebirthsCount: number;
  partnerId: number;
  squadIds: number[];
  badgesCount: number;
}

export interface GameState {
  saveVersion?: number;
  freeSpinReadyAt?: number;
  affectionHearts?: number;
  ownedMegaStones?: string[];
  claimedRegionStarters?: RegionId[];
  /** Fração (0–1) do HP do parceiro; máximo é derivado (battleSystems). */
  partnerHpFraction?: number;
  /** Derrotas por ginásio (timer/desmaio), para a dica de Rebirth. */
  gymDefeats?: Record<string, number>;
  /** Última exibição da dica de Rebirth (anti-spam). */
  rebirthHintLastShownAt?: number;
  starter: StarterId | null;
  activePartnerId: number | null;
  starterLevel: number;
  starterXp: number;
  partnerTrainLevel: number;
  autoClickerLevel: number;
  unlockedSquadSlots: number;
  money: number;
  questPoints: number;
  rareCandies: number;
  masterBallCharges: number;
  currentRouteIndex: number;
  unlockedRouteIndex: number;
  routeKills: Record<string, number>;
  badges: string[];
  helpers: Record<string, number>;
  ownedPokeballs: string[];
  equippedPokeball: PokeballId;
  purchasedUpgrades: string[];
  seenSpecies: Record<number, number>;
  defeatedSpecies: Record<number, number>;
  capturedSpecies: Record<number, number>;
  shinySpecies: Record<number, number>;
  squad: number[]; // up to 6 (or 7 with Keystone) captured Pokémon IDs
  squadLevels: Record<number, number>; // pokemonId -> squad level
  squadXp: Record<number, number>; // pokemonId -> squad XP
  evolvedSquadIds: number[]; // pokemonIds that evolved in squad (2.5x DPS!)
  ownedHeldItems: Record<string, number>; // HeldItemId -> total owned count
  equippedHeldItems: Record<number, HeldItemId | null>; // pokemonId -> HeldItemId
  battlePoints: number;
  towerFloor: number;
  vitamins: { protein: number; carbos: number };
  stones: Record<EvolutionStoneId, number>;
  shards: Record<ElementShardId, number>;
  berryPlots: BerryPlotState[];
  berrySeeds: Record<BerryId, number>;
  activeExpeditions: ActiveExpedition[];
  hallOfFame: HallOfFameEntry[];
  activeResearch: ActiveResearch | null;
  completedResearch: string[];
  eggSlots: number;
  incubatingEggs: EggItem[];
  activeQuests: QuestItem[];
  hatchedAttackBonus: number; // +2% per hatched egg
  masterPoints: number;
  totalRebirths: number;
  skillTree: Record<string, number>;
  achievements: string[];
  stats: GameStats;
  settings: GameSettings;
  lastSavedAt: number;
}
