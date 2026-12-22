import { describe, expect, it } from 'vitest';
import {
  BALANCE,
  clickDamage,
  clickUpgradeCost,
  enemyHp,
  moneyReward,
  prestigeGain,
  rouletteBatchCost,
} from '../../src/config/balance';

describe('fórmulas-semente (sem ajudantes)', () => {
  it('HP e recompensa crescem com a rota, renda acompanha poder', () => {
    expect(enemyHp(1)).toBe(BALANCE.enemy.baseHp);
    expect(enemyHp(2)).toBeGreaterThan(enemyHp(1));
    expect(moneyReward(enemyHp(5))).toBeGreaterThan(moneyReward(enemyHp(1)));
  });

  it('upgrade de clique encarece e marcos multiplicam ×1,6 (rev29 fatia 1)', () => {
    expect(clickUpgradeCost(1)).toBeGreaterThan(clickUpgradeCost(0));
    const before = clickDamage(9, 1);
    const after = clickDamage(10, 1);
    expect(after / before).toBeCloseTo((11 / 10) * BALANCE.click.milestoneMultiplier, 5);
  });

  it('roleta: lote limitado a 100 e custo crescente', () => {
    expect(rouletteBatchCost(1)).toBe(Math.ceil(BALANCE.roulette.extraCostKills * moneyReward(enemyHp(1))));
    expect(rouletteBatchCost(100)).toBeGreaterThan(rouletteBatchCost(10) * 10);
    // Custo acompanha a renda da etapa (viável no fim da campanha também).
    expect(rouletteBatchCost(10, 0, 20)).toBeGreaterThan(rouletteBatchCost(10, 0, 1) * 50);
    expect(rouletteBatchCost(500)).toBe(rouletteBatchCost(100));
  });

  it('prestígio é pós-Liga e a 1ª renascença (run completa) rende ~20–28 PM', () => {
    expect(BALANCE.prestige.unlock).toBe('league');
    // Run completa típica: 8 insígnias e ₽ vitalício entre 1M e 4M.
    for (const runMoney of [1_000_000, 2_000_000, 4_000_000]) {
      expect(prestigeGain(runMoney, 8)).toBeGreaterThanOrEqual(20);
      expect(prestigeGain(runMoney, 8)).toBeLessThanOrEqual(28);
    }
    expect(prestigeGain(4_000_000, 8)).toBeGreaterThan(prestigeGain(1_000_000, 8));
  });
});
