import { getPokemonPowerMultiplier } from '../data/kantoPokedex';
import type { GameState, RouteData } from '../types/game';

/**
 * Sistemas de batalha da rodada Rebirth/Ginásios (2026-12-09):
 * - HP do parceiro (fração persistida no save, máximo derivado);
 * - dano dos Pokémon de ginásio contra o parceiro;
 * - travas de ginásio (multiplicador de HP + ritmo de dano);
 * - dica de Rebirth após derrotas repetidas;
 * - concessão do Rayquaza shiny da roleta (com conversão de duplicado).
 *
 * O dano inimigo é expresso como % do HP máximo do parceiro por segundo.
 * Isso mantém a pressão justa em qualquer ponto da curva (os números
 * absolutos do jogo crescem por ordens de magnitude), enquanto o HP
 * máximo exibido escala com nível, espécie, evolução, insígnias,
 * Rebirths e Constelação.
 */

export type GymDifficultyTier = 'normal' | 'wall' | 'elite';

export interface GymDifficulty {
  tier: GymDifficultyTier;
  /** Multiplicador sobre o HP já escalado da tabela de campanha. */
  hpMultiplier: number;
  /** Fração do HP máximo do parceiro removida por segundo de ginásio. */
  enemyDamagePctPerSec: number;
  label: string;
}

/**
 * Travas reais: ginásios-chave têm HP muito maior que a curva anterior.
 * Sem preparo (farm/treino) ou sem Rebirth, o TTK de entrada fica acima
 * do timer (45s+) e o parceiro desmaia antes; com a Constelação de um
 * Rebirth o mesmo ginásio volta a ser vencível. Ginásios de Johto/Hoenn
 * ganham multiplicadores grandes porque antes colapsavam (TTK 2–8s).
 */
const GYM_DIFFICULTY: Record<string, GymDifficulty> = {
  'pewter-gym': { tier: 'normal', hpMultiplier: 1.15, enemyDamagePctPerSec: 0.012, label: 'Desafio' },
  'cerulean-gym': { tier: 'normal', hpMultiplier: 0.95, enemyDamagePctPerSec: 0.014, label: 'Desafio' },
  'vermilion-gym': { tier: 'normal', hpMultiplier: 0.9, enemyDamagePctPerSec: 0.015, label: 'Desafio' },
  'celadon-gym': { tier: 'wall', hpMultiplier: 3.4, enemyDamagePctPerSec: 0.024, label: 'Trava de Ginásio' },
  'fuchsia-gym': { tier: 'wall', hpMultiplier: 3.6, enemyDamagePctPerSec: 0.025, label: 'Trava de Ginásio' },
  'saffron-gym': { tier: 'wall', hpMultiplier: 3.8, enemyDamagePctPerSec: 0.027, label: 'Trava de Ginásio' },
  'cinnabar-gym': { tier: 'normal', hpMultiplier: 2.2, enemyDamagePctPerSec: 0.02, label: 'Desafio' },
  'viridian-gym': { tier: 'wall', hpMultiplier: 2.6, enemyDamagePctPerSec: 0.028, label: 'Trava de Ginásio' },
  'elite-four-lorelei': { tier: 'elite', hpMultiplier: 3.2, enemyDamagePctPerSec: 0.026, label: 'Elite Four' },
  'elite-four-bruno': { tier: 'elite', hpMultiplier: 2.0, enemyDamagePctPerSec: 0.027, label: 'Elite Four' },
  'elite-four-agatha': { tier: 'elite', hpMultiplier: 1.5, enemyDamagePctPerSec: 0.028, label: 'Elite Four' },
  'elite-four-lance': { tier: 'elite', hpMultiplier: 1.8, enemyDamagePctPerSec: 0.029, label: 'Elite Four' },
  'champion-blue': { tier: 'wall', hpMultiplier: 2.1, enemyDamagePctPerSec: 0.03, label: 'Campeão' },
  'johto-violet-gym': { tier: 'normal', hpMultiplier: 5.6, enemyDamagePctPerSec: 0.018, label: 'Desafio' },
  'johto-azalea-gym': { tier: 'normal', hpMultiplier: 7, enemyDamagePctPerSec: 0.018, label: 'Desafio' },
  'johto-goldenrod-gym': { tier: 'normal', hpMultiplier: 8.4, enemyDamagePctPerSec: 0.019, label: 'Desafio' },
  'johto-ecruteak-gym': { tier: 'normal', hpMultiplier: 9, enemyDamagePctPerSec: 0.019, label: 'Desafio' },
  'johto-cianwood-gym': { tier: 'normal', hpMultiplier: 9, enemyDamagePctPerSec: 0.02, label: 'Desafio' },
  'johto-olivine-gym': { tier: 'normal', hpMultiplier: 4.5, enemyDamagePctPerSec: 0.02, label: 'Desafio' },
  'johto-mahogany-gym': { tier: 'normal', hpMultiplier: 9.8, enemyDamagePctPerSec: 0.021, label: 'Desafio' },
  'johto-blackthorn-gym': { tier: 'wall', hpMultiplier: 13, enemyDamagePctPerSec: 0.028, label: 'Trava de Ginásio' },
  'johto-champion-red': { tier: 'wall', hpMultiplier: 5.5, enemyDamagePctPerSec: 0.032, label: 'Lenda' },
  'hoenn-rustboro-gym': { tier: 'normal', hpMultiplier: 16, enemyDamagePctPerSec: 0.02, label: 'Desafio' },
  'hoenn-dewford-gym': { tier: 'normal', hpMultiplier: 12, enemyDamagePctPerSec: 0.02, label: 'Desafio' },
  'hoenn-mauville-gym': { tier: 'normal', hpMultiplier: 9, enemyDamagePctPerSec: 0.021, label: 'Desafio' },
  'hoenn-lavaridge-gym': { tier: 'normal', hpMultiplier: 9, enemyDamagePctPerSec: 0.021, label: 'Desafio' },
  'hoenn-petalburg-gym': { tier: 'wall', hpMultiplier: 5, enemyDamagePctPerSec: 0.028, label: 'Trava de Ginásio' },
  'hoenn-fortree-gym': { tier: 'normal', hpMultiplier: 12, enemyDamagePctPerSec: 0.022, label: 'Desafio' },
  'hoenn-mossdeep-gym': { tier: 'wall', hpMultiplier: 45, enemyDamagePctPerSec: 0.029, label: 'Trava de Ginásio' },
  'hoenn-sootopolis-gym': { tier: 'wall', hpMultiplier: 22, enemyDamagePctPerSec: 0.03, label: 'Trava de Ginásio' },
  'hoenn-champion-steven': { tier: 'wall', hpMultiplier: 10, enemyDamagePctPerSec: 0.032, label: 'Campeão' },
};

const DEFAULT_GYM_DIFFICULTY: GymDifficulty = {
  tier: 'normal',
  hpMultiplier: 1,
  enemyDamagePctPerSec: 0.016,
  label: 'Desafio',
};

export function getGymDifficulty(route: Pick<RouteData, 'id' | 'isGym'>): GymDifficulty {
  if (!route.isGym) {
    return { tier: 'normal', hpMultiplier: 1, enemyDamagePctPerSec: 0, label: 'Rota' };
  }
  return GYM_DIFFICULTY[route.id] || DEFAULT_GYM_DIFFICULTY;
}

/**
 * A placa de HP do parceiro só aparece em boss battle (ginásio, Elite
 * Four, campeão/lenda — rotas isGym, onde há contra-ataque e o HP
 * importa). Em rota comum/farm ela fica oculta, como pedido; a
 * regeneração fora de ginásio continua valendo por baixo.
 */
export function shouldShowPartnerHpPlate(
  route: Pick<RouteData, 'isGym'>
): boolean {
  return route.isGym;
}

/** Segundos extras de timer em todos os ginásios (pedido: "um pouco mais"). */
export const GYM_TIMER_BONUS_SECONDS = 15;

/**
 * HP máximo do parceiro.
 * base = 90 + nível^1.35 * 16
 * × raiz do multiplicador de espécie (lendários aguentam mais)
 * × estágio evolutivo (1 / 1.6 / 2.4)
 * × 1.18^insígnias × (1 + 0.35 × Rebirths) × (1 + 0.04 × ranks da Constelação)
 * × 1.25 se shiny. Mega não muda o máximo: reduz o dano recebido (defesa).
 */
export function getPartnerMaxHp(state: GameState, partnerId: number): number {
  const level = Math.max(1, state.starterLevel || 1);
  const speciesMult = Math.sqrt(Math.max(0.25, getPokemonPowerMultiplier(partnerId)));
  const evoMult = level >= 36 ? 2.4 : level >= 16 ? 1.6 : 1;
  const badgeMult = Math.pow(1.18, state.badges.length);
  const rebirthMult = 1 + 0.35 * Math.max(0, state.totalRebirths || 0);
  const skillRanks = Object.values(state.skillTree || {}).reduce(
    (sum, rank) => sum + Math.max(0, rank || 0),
    0
  );
  const skillMult = 1 + 0.04 * skillRanks;
  const shinyMult = (state.shinySpecies[partnerId] || 0) > 0 ? 1.25 : 1;
  const base = 90 + Math.pow(level, 1.35) * 16;
  return Math.max(
    10,
    Math.round(base * speciesMult * evoMult * badgeMult * rebirthMult * skillMult * shinyMult)
  );
}

export function clampHpFraction(value: unknown, fallback = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

export interface EnemyAttackInput {
  route: Pick<RouteData, 'id' | 'isGym'>;
  partnerLevel: number;
  enemyLevel: number;
  /** Parceiro tem vantagem de tipo sobre o inimigo. */
  typeAdvantage: boolean;
  megaActive: boolean;
  adminMode: boolean;
  /** Segundos desde o último golpe inimigo. */
  dtSec: number;
}

/**
 * Fração do HP máximo removida por um golpe inimigo.
 * Ajustes: diferença de nível (±2%/nível, clamp 0.6–1.6), vantagem de
 * tipo do parceiro reduz 25%, Mega Evolução reduz 45% (defesa mega),
 * ADM não sofre dano. Rotas normais nunca atacam (só ginásios/liga).
 */
export function getEnemyAttackDamageFraction(input: EnemyAttackInput): number {
  if (!input.route.isGym || input.adminMode || input.dtSec <= 0) return 0;
  const difficulty = getGymDifficulty(input.route);
  const levelFactor = Math.min(
    1.6,
    Math.max(0.6, 1 + (input.enemyLevel - input.partnerLevel) * 0.02)
  );
  const typeFactor = input.typeAdvantage ? 0.75 : 1;
  const megaFactor = input.megaActive ? 0.55 : 1;
  return (
    difficulty.enemyDamagePctPerSec *
    input.dtSec *
    levelFactor *
    typeFactor *
    megaFactor
  );
}

/** Segundos que o parceiro aguenta apanhando neste ginásio (HP cheio). */
export function getPartnerSurvivalSeconds(input: Omit<EnemyAttackInput, 'dtSec'>): number {
  const perSec = getEnemyAttackDamageFraction({ ...input, dtSec: 1 });
  return perSec > 0 ? 1 / perSec : Number.POSITIVE_INFINITY;
}

/** Aplica dano (fração) e devolve a nova fração + se desmaiou. */
export function applyPartnerDamage(
  currentFraction: number,
  damageFraction: number
): { fraction: number; fainted: boolean } {
  const fraction = clampHpFraction(currentFraction - Math.max(0, damageFraction), 0);
  return { fraction, fainted: fraction <= 0 };
}

/** Cura por fração do máximo (clamp 0–1). */
export function healPartnerFraction(currentFraction: number, healFraction: number): number {
  return clampHpFraction(currentFraction + Math.max(0, healFraction));
}

/** Regen fora de ginásio: 10% do HP máximo por segundo. */
export const PARTNER_REGEN_PCT_PER_SEC = 0.1;
/** Cura ao derrotar um Pokémon do ginásio (entre estágios). */
export const GYM_STAGE_HEAL_FRACTION = 0.18;
/** HP com que o parceiro volta após desmaiar / perder no timer. */
export const PARTNER_DEFEAT_RECOVERY_FRACTION = 0.5;

/** Intervalo entre golpes do Pokémon do ginásio. */
export const ENEMY_ATTACK_INTERVAL_SEC = 2.5;

export const REBIRTH_HINT_DEFEATS = 2;
export const REBIRTH_HINT_COOLDOWN_MS = 10 * 60 * 1000;

export interface RebirthHintInput {
  gymDefeats: number;
  canRebirthNow: boolean;
  lastHintAt: number;
  nowMs: number;
}

/**
 * Dica de Rebirth sem spam: só após derrotas repetidas no mesmo ginásio,
 * só se o Rebirth já estiver desbloqueado e no máximo 1x a cada 10 min.
 */
export function shouldShowRebirthHint(input: RebirthHintInput): boolean {
  if (!input.canRebirthNow) return false;
  if (input.gymDefeats < REBIRTH_HINT_DEFEATS) return false;
  return input.nowMs - (input.lastHintAt || 0) >= REBIRTH_HINT_COOLDOWN_MS;
}

export const RAYQUAZA_ID = 384;
/** Prêmio alternativo quando o Rayquaza shiny já é do jogador. */
export const SHINY_RAYQUAZA_DUPLICATE_REWARD = {
  questPoints: 150,
  rareCandies: 3,
  masterBallCharges: 1,
} as const;

export interface ShinyRayquazaGrant {
  state: GameState;
  /** true se o shiny foi concedido agora; false se virou prêmio alternativo. */
  grantedShiny: boolean;
}

/**
 * Concede o Rayquaza shiny da roleta.
 * - Registra captura/visto/shiny e estatísticas (dispara conquistas).
 * - Não entra automaticamente no time/parceiro (evita trivializar a
 *   progressão cedo; o jogador equipa quando quiser).
 * - Se já tiver Rayquaza shiny, converte em QP + Rare Candies + Master
 *   Ball, sem inflar contadores de shiny.
 */
export function grantShinyRayquaza(prev: GameState): ShinyRayquazaGrant {
  const alreadyShiny = (prev.shinySpecies[RAYQUAZA_ID] || 0) > 0;
  if (alreadyShiny) {
    return {
      grantedShiny: false,
      state: {
        ...prev,
        questPoints: prev.questPoints + SHINY_RAYQUAZA_DUPLICATE_REWARD.questPoints,
        rareCandies:
          (prev.rareCandies || 0) + SHINY_RAYQUAZA_DUPLICATE_REWARD.rareCandies,
        masterBallCharges:
          prev.masterBallCharges + SHINY_RAYQUAZA_DUPLICATE_REWARD.masterBallCharges,
      },
    };
  }
  return {
    grantedShiny: true,
    state: {
      ...prev,
      seenSpecies: { ...prev.seenSpecies, [RAYQUAZA_ID]: 1 },
      capturedSpecies: {
        ...prev.capturedSpecies,
        [RAYQUAZA_ID]: (prev.capturedSpecies[RAYQUAZA_ID] || 0) + 1,
      },
      shinySpecies: {
        ...prev.shinySpecies,
        [RAYQUAZA_ID]: (prev.shinySpecies[RAYQUAZA_ID] || 0) + 1,
      },
      squadLevels: {
        ...prev.squadLevels,
        [RAYQUAZA_ID]: prev.squadLevels[RAYQUAZA_ID] || 1,
      },
      stats: {
        ...prev.stats,
        totalCaptured: prev.stats.totalCaptured + 1,
        totalShiniesCaught: prev.stats.totalShiniesCaught + 1,
      },
    },
  };
}
