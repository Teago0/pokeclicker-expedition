import { describe, expect, it } from 'vitest';
import { BALANCE, enemyHp, itemPrice, memberDps, moneyReward } from '../../src/config/balance';
import { activeBuff, applyBuff, newGame } from '../../src/core/engine';
import { priceOf } from '../../src/core/economy';

/**
 * Rev29 fatia 1 — redistribuição clique/time (proposta 22/12/2026 §2.2/§6).
 * dpsPerPower calibrado 0,15 → 0,18: com 0,15 a Liga do bot ia a 53,6 min
 * (fora da faixa 35–50); 0,18 fecha em ~39 min com PM 20.
 */
describe('rev29 fatia 1 — redistribuição', () => {
  it('valores da §2.2 estão no balance', () => {
    expect(BALANCE.team.dpsPerPower).toBe(0.18);
    expect(BALANCE.click.milestoneMultiplier).toBe(1.6);
    expect(BALANCE.team.slotCosts).toEqual([0, 0, 400, 2_500, 18_000, 90_000]);
    expect(BALANCE.partner.damagePerLevel).toBe(0.035);
    expect(BALANCE.partner.powerFactorBase).toBe(0.85);
    expect(BALANCE.partner.powerFactorDivisor).toBe(60);
    expect(BALANCE.synchrony.damageMultiplier).toBe(2.0);
    expect(BALANCE.offline.efficiency).toBe(0.3);
    expect(BALANCE.balls['ultra-ball']).toEqual({ price: 350, multiplier: 4 });
    expect(BALANCE.buffs.xAttack).toEqual({ multiplier: 2, seconds: 45 });
  });

  it('divisão clique/time nos 4 pontos da proposta fica na faixa', () => {
    // Estados analíticos da proposta §5 (clique/time DPS com dpsPerPower 0,15);
    // o time escala linear com a calibração 0,18/0,15.
    const scale = BALANCE.team.dpsPerPower / 0.15;
    const points = [
      { name: 'Pewter', click: 21, team: 5, min: 0.65, max: 0.9 },
      { name: 'Celadon', click: 191, team: 108, min: 0.4, max: 0.65 },
      { name: 'Viridian', click: 420, team: 521, min: 0.4, max: 0.65 },
      { name: 'Campeão', click: 887, team: 1220, min: 0.35, max: 0.65 },
    ];
    for (const p of points) {
      const share = p.click / (p.click + p.team * scale);
      expect(share, p.name).toBeGreaterThanOrEqual(p.min);
      expect(share, p.name).toBeLessThanOrEqual(p.max);
    }
  });

  it('tetos de grupo: Buffs ×3 e Sincronia ×2', () => {
    const state = newGame(0);
    const buffed = applyBuff(state, 'damage', 5, 60, 0);
    expect(activeBuff(buffed, 'damage', 1000)).toBe(BALANCE.groups.buffCap);
    expect(BALANCE.groups.synchronyCap).toBe(2.0);
    expect(BALANCE.synchrony.damageMultiplier).toBeLessThanOrEqual(BALANCE.groups.synchronyCap);
  });

  it('X-Attack tem preço dinâmico em KOs de renda da etapa de referência', () => {
    const early = itemPrice('x-attack', { referenceStage: 3 });
    const late = itemPrice('x-attack', { referenceStage: 19 });
    expect(early).toBe(Math.ceil(8 * moneyReward(enemyHp(3))));
    expect(late).toBeGreaterThan(early * 20);
    const state = { ...newGame(0), stage: 19, maxStageUnlocked: 19 };
    expect(priceOf(state, 'x-attack')).toBe(late);
  });

  it('offline 8h no estado analítico final fica sob o teto da proposta', () => {
    // Time final analítico (proposta §5, calibrado) farmando a etapa 25.
    const teamDpsFinal = 1220 * (BALANCE.team.dpsPerPower / 0.15);
    const hp = enemyHp(25);
    const kills = Math.floor((teamDpsFinal * 8 * 3600 * BALANCE.offline.efficiency) / hp);
    const money = kills * moneyReward(hp);
    expect(money).toBeLessThanOrEqual(3_500_000);
    expect(memberDps(100, 1)).toBeCloseTo(18, 5);
  });
});
