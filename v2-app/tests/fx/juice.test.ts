import { describe, expect, it, vi } from 'vitest';
import {
  FLOATER_POOL_SIZE,
  animateCaptureTada,
  animateEnemyImpact,
  animatePartnerLunge,
  confettiPlan,
  floaterSlotForSequence,
  isRareRoulettePrize,
  shouldConfettiCapture,
} from '../../src/fx/juice';

describe('pacote de beleza — juice contido', () => {
  it('floaters usam pool fixo e reutilizam slots em rodízio', () => {
    expect(FLOATER_POOL_SIZE).toBe(14);
    expect(floaterSlotForSequence(0)).toBe(0);
    expect(floaterSlotForSequence(13)).toBe(13);
    expect(floaterSlotForSequence(14)).toBe(0);
    expect(floaterSlotForSequence(29)).toBe(1);
  });

  it('confetti só em marcos raros, menor no mobile e desligado em reduced-motion', () => {
    expect(confettiPlan('boss', 1440, false)?.particleCount).toBeLessThanOrEqual(90);
    expect(confettiPlan('boss', 390, false)?.particleCount).toBeLessThan(
      confettiPlan('boss', 1440, false)?.particleCount ?? 0,
    );
    expect(confettiPlan('league', 390, true)).toBeNull();
    expect(confettiPlan('roulette', 390, false)?.colors).toContain('#e3350d');
    expect(isRareRoulettePrize('master-ball')).toBe(true);
    expect(isRareRoulettePrize('money-jackpot')).toBe(true);
    expect(isRareRoulettePrize('money')).toBe(false);
    expect(shouldConfettiCapture({ success: true, shiny: true, legendary: false })).toBe(true);
    expect(shouldConfettiCapture({ success: true, shiny: false, legendary: true })).toBe(true);
    expect(shouldConfettiCapture({ success: true, shiny: false, legendary: false })).toBe(false);
    expect(shouldConfettiCapture({ success: false, shiny: true, legendary: true })).toBe(false);
  });

  it('WAAPI usa só transform/opacity e respeita reduced-motion', () => {
    const animate = vi.fn();
    const element = { animate } as unknown as HTMLElement;

    animateEnemyImpact(element, { crit: true, superEffective: true, reducedMotion: false });
    animatePartnerLunge(element, false);
    animateCaptureTada(element, false);

    expect(animate).toHaveBeenCalledTimes(3);
    for (const [keyframes] of animate.mock.calls) {
      for (const frame of keyframes as Keyframe[]) {
        expect(Object.keys(frame).every((key) => ['transform', 'opacity', 'offset'].includes(key))).toBe(true);
      }
    }

    animate.mockClear();
    animateEnemyImpact(element, { crit: false, superEffective: false, reducedMotion: true });
    animatePartnerLunge(element, true);
    animateCaptureTada(element, true);
    expect(animate).not.toHaveBeenCalled();
  });
});
