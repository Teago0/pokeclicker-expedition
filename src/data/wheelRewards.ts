/**
 * Prêmios ponderados da Poké-Roleta (2026-12-09).
 * `weight` é a probabilidade em % — a soma é exatamente 100 e a UI mostra
 * cada porcentagem na legenda. O Rayquaza shiny é o jackpot raro (0,5%).
 */
export type WheelRewardType =
  | 'frenzy'
  | 'money'
  | 'money_jackpot'
  | 'qp'
  | 'egg'
  | 'shiny_boost'
  | 'rare_candy'
  | 'shards'
  | 'master_ball'
  | 'heal'
  | 'rayquaza_shiny';

export interface WheelReward {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  type: WheelRewardType;
  /** Probabilidade em % (peso). */
  weight: number;
  /** Prêmio chamativo/raro (destaque visual na legenda e no resultado). */
  jackpot?: boolean;
}

export const WHEEL_REWARDS: WheelReward[] = [
  { id: 'w-money', label: '💰 Chuva de ₽!', shortLabel: 'Chuva ₽', color: '#EAB308', type: 'money', weight: 18 },
  { id: 'w-frenzy', label: '🔥 Frenesi 3x (30s)', shortLabel: '3x Dano', color: '#EF4444', type: 'frenzy', weight: 16 },
  { id: 'w-qp', label: '📜 +25 Quest Points', shortLabel: '+25 QP', color: '#3B82F6', type: 'qp', weight: 14 },
  { id: 'w-egg', label: '🥚 Ovo Raro Grátis', shortLabel: 'Ovo Raro', color: '#22C55E', type: 'egg', weight: 10 },
  { id: 'w-shiny', label: '✨ Sorte Shiny 8x (60s)', shortLabel: 'Shiny 8x', color: '#A855F7', type: 'shiny_boost', weight: 10 },
  { id: 'w-jackpot-money', label: '💎 Super Bônus ₽ (3x)', shortLabel: 'Mega ₽', color: '#F97316', type: 'money_jackpot', weight: 8 },
  { id: 'w-candy', label: '🍬 +2 Rare Candies', shortLabel: 'Candies', color: '#EC4899', type: 'rare_candy', weight: 8 },
  { id: 'w-shards', label: '🔷 +5 Fragmentos Elementais', shortLabel: 'Frag. x5', color: '#06B6D4', type: 'shards', weight: 7 },
  { id: 'w-heal', label: '💚 Cura Total do Parceiro', shortLabel: 'Cura', color: '#10B981', type: 'heal', weight: 4.5 },
  { id: 'w-master-ball', label: '🟣 +1 Master Ball', shortLabel: 'Master', color: '#7C3AED', type: 'master_ball', weight: 4 },
  {
    id: 'w-rayquaza-shiny',
    label: '🐉✨ RAYQUAZA SHINY!',
    shortLabel: '★',
    color: '#111827',
    type: 'rayquaza_shiny',
    weight: 0.5,
    jackpot: true,
  },
];

export const WHEEL_TOTAL_WEIGHT = WHEEL_REWARDS.reduce((sum, r) => sum + r.weight, 0);

/** Sorteio ponderado; `roll` em [0,1) injetável para testes. */
export function pickWheelReward(roll: number = Math.random()): WheelReward {
  const clamped = Math.min(0.999999, Math.max(0, roll));
  let cursor = clamped * WHEEL_TOTAL_WEIGHT;
  for (const reward of WHEEL_REWARDS) {
    if (cursor < reward.weight) return reward;
    cursor -= reward.weight;
  }
  return WHEEL_REWARDS[WHEEL_REWARDS.length - 1];
}

export interface WheelSliceGeometry {
  reward: WheelReward;
  /** Ângulos em graus, 0 = topo, sentido horário. */
  startDeg: number;
  endDeg: number;
  midDeg: number;
}

/** Geometria proporcional ao peso (fatia do jackpot é uma lasca dourada). */
export function getWheelSlices(): WheelSliceGeometry[] {
  let cursor = 0;
  return WHEEL_REWARDS.map((reward) => {
    const span = (reward.weight / WHEEL_TOTAL_WEIGHT) * 360;
    const slice = {
      reward,
      startDeg: cursor,
      endDeg: cursor + span,
      midDeg: cursor + span / 2,
    };
    cursor += span;
    return slice;
  });
}

export function formatWheelChance(weight: number): string {
  return `${weight.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}

/** Custo de um giro pago, em Quest Points. */
export const WHEEL_QP_COST = 20;

/** Limite de giros pagos por lote (pedido do Thiago: no máximo 100). */
export const MAX_WHEEL_BATCH_SPINS = 100;

/** Atalhos de quantidade exibidos no seletor de giros múltiplos. */
export const WHEEL_BATCH_PRESETS = [1, 5, 10, 20, 50, 100] as const;

/** Quantos giros pagos o saldo atual permite (respeitando o teto de 100). */
export function maxAffordableWheelSpins(questPoints: number): number {
  if (!Number.isFinite(questPoints) || questPoints < WHEEL_QP_COST) return 0;
  return Math.min(MAX_WHEEL_BATCH_SPINS, Math.floor(questPoints / WHEEL_QP_COST));
}

/**
 * Normaliza a quantidade pedida: inteiro entre 1 e 100 e, quando o saldo é
 * informado, nunca acima do que o saldo paga. Retorna 0 se o saldo não paga
 * nem um giro (a UI mantém o botão desabilitado nesse caso).
 */
export function clampWheelBatchCount(count: number, questPoints?: number): number {
  const requested = Number.isFinite(count) ? Math.floor(count) : 1;
  const capped = Math.min(MAX_WHEEL_BATCH_SPINS, Math.max(1, requested));
  if (questPoints === undefined) return capped;
  return Math.min(capped, maxAffordableWheelSpins(questPoints));
}

/** Custo total do lote em QP (cobrado inteiro no início do lote). */
export function wheelBatchCost(count: number): number {
  return clampWheelBatchCount(count) * WHEEL_QP_COST;
}

export interface WheelRewardSummaryEntry {
  reward: WheelReward;
  count: number;
}

/**
 * Agrupa os prêmios de um lote para o resumo final: jackpot primeiro, depois
 * os mais frequentes; empates seguem a ordem da tabela de prêmios.
 */
export function summarizeWheelRewards(rewards: WheelReward[]): WheelRewardSummaryEntry[] {
  const counts = new Map<string, number>();
  for (const reward of rewards) {
    counts.set(reward.id, (counts.get(reward.id) || 0) + 1);
  }
  return WHEEL_REWARDS.filter((reward) => counts.has(reward.id))
    .map((reward) => ({ reward, count: counts.get(reward.id) || 0 }))
    .sort((a, b) => {
      const jackpotDelta = Number(Boolean(b.reward.jackpot)) - Number(Boolean(a.reward.jackpot));
      if (jackpotDelta !== 0) return jackpotDelta;
      return b.count - a.count;
    });
}
