import type { BallId } from '../data/items';

/** Estado do jogo — serializável, versionado. Sem campos de UI aqui. */
export const SCHEMA_VERSION = 3;

export interface MemberState {
  speciesId: number;
  level: number;
  xp: number;
  shiny: boolean;
  /** Apelido opcional do treinador; ausente em saves antigos. */
  nickname?: string;
}

export interface EnemyState {
  speciesId: number;
  hp: number;
  maxHp: number;
  shiny: boolean;
  level: number;
  /** true quando é Pokémon do time de um líder/Elite/campeão (não capturável). */
  boss: boolean;
}

/** Batalha de chefe em andamento: timer é a pressão principal. */
export interface BossBattle {
  stageIndex: number;
  kind: 'gym' | 'elite' | 'champion' | 'event';
  /** Desafio de Mega Stone (marco leve no mesmo motor): pedra em jogo. */
  stoneId?: string;
  /** Espécies restantes do time do chefe (a atual é `enemy`). */
  queue: number[];
  /** HP pré-calculado de cada restante, alinhado com `queue`. */
  queueHp: number[];
  timerMs: number;
  timerTotalMs: number;
  partnerHp: number;
  partnerMaxHp: number;
  /** Evento de Mega Stone: etapa/KOs de origem para onde voltar ao fim. */
  returnStage?: number;
  returnStageKos?: number;
}

/** Buffs temporários por timestamp; repetidos somam duração. */
export interface BuffsState {
  damageUntil: number;
  damageMult: number;
  moneyUntil: number;
  moneyMult: number;
  xpUntil: number;
  xpMult: number;
  shinyUntil: number;
  shinyMult: number;
}

export interface EggState {
  speciesId: number;
  shiny: boolean;
  stepsDone: number;
  stepsNeeded: number;
}

/** Captura automática no KO: atalhos sempre/nunca ou regras combináveis (OU). */
export interface AutoCaptureConfig {
  mode: 'always' | 'rules' | 'never';
  shiny: boolean;
  newSpecies: boolean;
  rare: boolean;
  /** Corte de raridade: rara (chance ≤8%), muito rara (≤5%) ou só lendário. */
  rareTier: 'rare' | 'very-rare' | 'legendary';
}

export const DEFAULT_AUTO_CAPTURE: AutoCaptureConfig = {
  mode: 'always', shiny: true, newSpecies: true, rare: false, rareTier: 'very-rare',
};

export interface GameState {
  schemaVersion: number;
  /** false até o jogador escolher o inicial. */
  started: boolean;
  /** ₽ — moeda única de loja. */
  money: number;
  /** PM — pontos de mestre (prestígio opcional pós-Liga). */
  masterPoints: number;
  /** Etapa atual da jornada (1..27) e maior já desbloqueada. */
  stage: number;
  maxStageUnlocked: number;
  /** KOs na etapa atual rumo a limpá-la. */
  stageKos: number;
  clearedStages: number[];
  autoAdvance: boolean;
  totalKos: number;
  totalCaptures: number;
  totalClicks: number;
  clickUpgradeLevel: number;
  /** Time ativo (DPS idle) e caixa (capturados fora do time). */
  team: MemberState[];
  box: MemberState[];
  partnerIndex: number;
  slotsUnlocked: number;
  enemy: EnemyState;
  boss: BossBattle | null;
  inventory: Record<string, number>;
  selectedBall: BallId;
  /** Config da Pokébola automática (ausente em save antigo = sempre). */
  autoCapture: AutoCaptureConfig;
  /** Pokédex — coleção sagrada, nunca reseta no Rebirth. */
  dexSeen: number[];
  dexCaught: number[];
  dexShiny: number[];
  /** Insígnias (registro permanente) e as desta run (base do PM). */
  badges: string[];
  runBadges: number;
  /** Vitórias na Liga — gatilho do Rebirth pós-campanha. */
  leagueWins: number;
  runLifetimeMoney: number;
  eggs: EggState[];
  buffs: BuffsState;
  roulette: { freeReadyAt: number; extrasToday: number; extrasDay: string };
  improvements: string[];
  candiesBought: number;
  eggsBought: number;
  claimedGoals: string[];
  legacyClaimed: boolean;
  legacyTitle: boolean;
  // --- Fase 3: Mega, Sincronia, Rebirth, Talentos ---
  starterId: number;
  keyStone: boolean;
  /** Mega Stones conquistadas — coleção sagrada, atravessa o Rebirth. */
  megaStones: string[];
  /** Pedra equipada escolhida (Charizard/Mewtwo têm duas). */
  selectedMegaStone: string | null;
  fujiClaimed: boolean;
  celadonFreeStoneClaimed: boolean;
  blueRematchWon: boolean;
  mewtwoLeaguePartnerWon: boolean;
  /** Medidor Mega 0–100, forma ativa e trava de 1 por batalha. */
  megaMeter: number;
  megaActiveUntil: number;
  megaActiveStone: string | null;
  megaActiveSpeciesId: number;
  battleId: number;
  megaUsedBattleId: number;
  seenMegaAnimation: boolean;
  seenRebirthAnimation: boolean;
  /** Sincronia: medidor único clique→pico (fundiu COMBO+FEVER). */
  synchronyMeter: number;
  synchronyUntil: number;
  synchronyReserve: number;
  synchronyExtensionUsed: number;
  lastClickAt: number;
  /** Talentos comprados (permanentes) e Keystone ativo da run. */
  talents: string[];
  activeKeystone: string | null;
  /** Janela entre runs: respec e troca de Keystone liberados. */
  betweenRuns: boolean;
  runNumber: number;
  runLeagueWon: boolean;
  /** Espécies capturadas pela 1ª vez NESTA run (Lenda Viva). */
  runSpeciesCaught: number[];
  lendaCandiesGranted: number;
  lendaLegendaryGranted: boolean;
  /** Pity visível: captura (por espécie), shiny e Safari. */
  capturePity: Record<string, number>;
  shinyPityDefeats: number;
  shinyEscapeMark: { speciesId: number; encountersLeft: number } | null;
  safariEncounters: number;
  targetSpeciesId: number | null;
  targetEncounters: number;
  offlineFocus: 'money' | 'xp' | 'capture';
  /** Presets de time (Equipe Pronta): espécies + parceiro. */
  teamPresets: ({ speciesIds: number[]; partnerSpeciesId: number } | null)[];
  pilotoEnabled: boolean;
  martTarget: number;
  martSpendCap: number;
  martSpentThisRun: number;
  autoCaptureBall: BallId;
  autoCaptureSpendCap: number;
  autoCaptureSpentThisRun: number;
  /** Timestamp (ms) do último save/tick, para offline progress. */
  lastSeenAt: number;
}

/** Eventos do core → ponte para som/partículas/toast. A lógica nunca chama efeito. */
export type GameEvent =
  | { type: 'enemyHit'; damage: number; crit: boolean; matchup: 'super' | 'neutral' | 'weak' }
  | { type: 'enemyDefeated'; speciesId: number; money: number; xp: number; boss: boolean }
  | {
      type: 'captureAttempt';
      speciesId: number;
      ball: BallId;
      success: boolean;
      shiny: boolean;
      isNew: boolean;
      toBox: boolean;
      /** Motivo do lançamento automático ("shiny!", "espécie nova"…). */
      autoReason?: string;
      /** Bola escolhida zerada: caiu para esta comum (avisar, nunca calado). */
      fallbackBall?: string;
    }
  | { type: 'stageCleared'; stage: number; eventText?: string }
  | { type: 'stageAdvanced'; stage: number }
  | { type: 'bossStarted'; leader: string; kind: 'gym' | 'elite' | 'champion' }
  | { type: 'bossWon'; leader: string; badge?: string; prize: number; kind: 'gym' | 'elite' | 'champion' }
  | { type: 'bossLost'; leader: string; reason: 'timer' | 'partnerFainted' }
  | { type: 'leagueWon'; prize: number }
  | { type: 'levelUp'; speciesId: number; level: number; isPartner: boolean }
  | { type: 'evolved'; fromId: number; toId: number }
  | { type: 'eggReceived' }
  | { type: 'eggHatched'; speciesId: number; shiny: boolean; isNew: boolean }
  | { type: 'goalCompleted'; text: string; reward: number }
  | { type: 'shinySpawned'; speciesId: number }
  | { type: 'synchronyStarted' }
  | { type: 'megaActivated'; stoneId: string; speciesId: number; megaName: string }
  | { type: 'megaStoneObtained'; stoneId: string; stoneName: string; keyStone?: boolean }
  | { type: 'talentBought'; talentId: string; talentName: string }
  | { type: 'captureSkipped'; masterOnly: boolean }
  | { type: 'rebirth'; pmGained: number; runNumber: number };
