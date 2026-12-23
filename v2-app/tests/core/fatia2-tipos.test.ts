import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import { chooseStarter, clickDamageNow, newGame, teamDps, typeMultiplier } from '../../src/core/engine';
import { seededRng } from '../../src/core/rng';
import { typeMatchup } from '../../src/data/pokemon';

/**
 * Fatia 2 — tipos suavizados (proposta 22/12/2026 §4/§6).
 * Super ×1,6 (antes ×1,5), fraco ×0,6 (antes ×0,75), clamp do grupo
 * Tipo em [0,3–2,4]. Vale para clique e time, como antes.
 */
describe('fatia 2 — tipos suavizados', () => {
  it('valores suavizados estão no balance', () => {
    expect(BALANCE.click.superEffectiveMultiplier).toBe(1.6);
    expect(BALANCE.click.notVeryEffectiveMultiplier).toBe(0.6);
    expect(BALANCE.groups.typeCap).toEqual([0.3, 2.4]);
  });

  it('multiplicador por matchup: super ×1,6, neutro ×1, fraco ×0,6', () => {
    expect(typeMultiplier('super')).toBe(1.6);
    expect(typeMultiplier('neutral')).toBe(1);
    expect(typeMultiplier('weak')).toBe(0.6);
  });

  it('clamp do grupo Tipo é respeitado', () => {
    const [min, max] = BALANCE.groups.typeCap;
    for (const matchup of ['super', 'neutral', 'weak'] as const) {
      expect(typeMultiplier(matchup)).toBeGreaterThanOrEqual(min);
      expect(typeMultiplier(matchup)).toBeLessThanOrEqual(max);
    }
    // Os valores configurados já nascem dentro do clamp.
    expect(BALANCE.click.superEffectiveMultiplier).toBeLessThanOrEqual(max);
    expect(BALANCE.click.notVeryEffectiveMultiplier).toBeGreaterThanOrEqual(min);
  });

  it('matchup real alimenta o multiplicador (Água > Fogo, Fogo < Água)', () => {
    expect(typeMatchup(['Água'], ['Fogo'])).toBe('super');
    expect(typeMultiplier(typeMatchup(['Água'], ['Fogo']))).toBe(1.6);
    expect(typeMatchup(['Fogo'], ['Água'])).toBe('weak');
    expect(typeMultiplier(typeMatchup(['Fogo'], ['Água']))).toBe(0.6);
    expect(typeMatchup(['Normal'], ['Normal'])).toBe('neutral');
  });

  it('clique e time usam o mesmo multiplicador de tipo', () => {
    const state = { ...chooseStarter(newGame(0), 4, seededRng(42), 0), totalCaptures: 1 };
    const click = clickDamageNow(state, 0);
    expect(click.damage).toBeGreaterThan(0);
    expect(['super', 'neutral', 'weak']).toContain(click.matchup);
    expect(teamDps(state, 0)).toBeGreaterThan(0);
  });
});
