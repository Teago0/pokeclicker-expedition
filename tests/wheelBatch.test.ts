import { describe, it, expect } from 'vitest';
import {
  MAX_WHEEL_BATCH_SPINS,
  WHEEL_QP_COST,
  clampWheelBatchCount,
  maxAffordableWheelSpins,
  pickWheelReward,
  summarizeWheelRewards,
  wheelBatchCost,
  WHEEL_REWARDS,
} from '../src/data/wheelRewards';

const byId = (id: string) => {
  const reward = WHEEL_REWARDS.find((r) => r.id === id);
  if (!reward) throw new Error(`prêmio ${id} não existe`);
  return reward;
};

describe('roleta: giros múltiplos (lote pago)', () => {
  it('limita o lote a no máximo 100 giros', () => {
    expect(MAX_WHEEL_BATCH_SPINS).toBe(100);
    expect(clampWheelBatchCount(100)).toBe(100);
    expect(clampWheelBatchCount(101)).toBe(100);
    expect(clampWheelBatchCount(9999)).toBe(100);
    expect(clampWheelBatchCount(0)).toBe(1);
    expect(clampWheelBatchCount(-5)).toBe(1);
    expect(clampWheelBatchCount(20.9)).toBe(20);
  });

  it('custo total é 20 QP por giro, cobrado pelo lote inteiro', () => {
    expect(WHEEL_QP_COST).toBe(20);
    expect(wheelBatchCost(1)).toBe(20);
    expect(wheelBatchCost(20)).toBe(400);
    expect(wheelBatchCost(100)).toBe(2000);
    // Acima do teto, cobra só o teto.
    expect(wheelBatchCost(500)).toBe(2000);
  });

  it('saldo insuficiente limita a quantidade ao que o saldo paga', () => {
    expect(maxAffordableWheelSpins(0)).toBe(0);
    expect(maxAffordableWheelSpins(19)).toBe(0);
    expect(maxAffordableWheelSpins(20)).toBe(1);
    expect(maxAffordableWheelSpins(399)).toBe(19);
    expect(maxAffordableWheelSpins(400)).toBe(20);
    // Saldo gigante não passa do teto de 100.
    expect(maxAffordableWheelSpins(999999)).toBe(100);

    expect(clampWheelBatchCount(20, 400)).toBe(20);
    expect(clampWheelBatchCount(20, 399)).toBe(19);
    expect(clampWheelBatchCount(100, 100)).toBe(5);
    expect(clampWheelBatchCount(10, 0)).toBe(0);
  });

  it('agrupa duplicados no resumo, jackpot primeiro e depois frequência', () => {
    const rewards = [
      byId('w-money'),
      byId('w-qp'),
      byId('w-money'),
      byId('w-rayquaza-shiny'),
      byId('w-money'),
      byId('w-qp'),
      byId('w-candy'),
    ];
    const summary = summarizeWheelRewards(rewards);
    expect(summary.map((e) => [e.reward.id, e.count])).toEqual([
      ['w-rayquaza-shiny', 1],
      ['w-money', 3],
      ['w-qp', 2],
      ['w-candy', 1],
    ]);
    // A soma das contagens é o tamanho do lote.
    expect(summary.reduce((sum, e) => sum + e.count, 0)).toBe(rewards.length);
  });

  it('resumo de lote vazio é vazio e lote de 100 sorteios soma 100', () => {
    expect(summarizeWheelRewards([])).toEqual([]);
    const rewards = Array.from({ length: 100 }, (_, i) => pickWheelReward(i / 100));
    const summary = summarizeWheelRewards(rewards);
    expect(summary.reduce((sum, e) => sum + e.count, 0)).toBe(100);
  });
});
