import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  HOLD_ATTACK_INTERVAL_MS,
  createKeyboardHoldTracker,
  startHoldAttackTimer,
} from '../src/utils/holdAttack';

describe('segurar para atacar: cadência do teclado igual à do mouse', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('usa o mesmo intervalo de 240ms do mouse segurado', () => {
    expect(HOLD_ATTACK_INTERVAL_MS).toBe(240);
  });

  it('primeiro keydown ataca e inicia o hold; repeats do SO são ignorados', () => {
    const tracker = createKeyboardHoldTracker();
    expect(tracker.press('Space', false, true)).toBe('attack-and-hold');
    // Segurar a tecla gera dezenas de repeats/s: nenhum vira ataque.
    for (let i = 0; i < 60; i++) {
      expect(tracker.press('Space', true, true)).toBe('ignore');
    }
    expect(tracker.isHolding()).toBe(true);
  });

  it('Space+Enter simultâneos não dobram a cadência e soltar uma mantém o hold', () => {
    const tracker = createKeyboardHoldTracker();
    expect(tracker.press('Space', false, true)).toBe('attack-and-hold');
    expect(tracker.press('Enter', false, true)).toBe('ignore');
    expect(tracker.release('Space')).toBe(false);
    expect(tracker.isHolding()).toBe(true);
    expect(tracker.release('Enter')).toBe(true);
    expect(tracker.isHolding()).toBe(false);
  });

  it('hold desligado: um ataque por pressionamento, repeats ignorados', () => {
    const tracker = createKeyboardHoldTracker();
    expect(tracker.press('Space', false, false)).toBe('attack');
    expect(tracker.press('Space', true, false)).toBe('ignore');
    expect(tracker.isHolding()).toBe(false);
    expect(tracker.press('Enter', false, false)).toBe('attack');
  });

  it('clear (blur/modal) encerra o hold e permite pressionar de novo', () => {
    const tracker = createKeyboardHoldTracker();
    tracker.press('Space', false, true);
    tracker.clear();
    expect(tracker.isHolding()).toBe(false);
    expect(tracker.press('Space', false, true)).toBe('attack-and-hold');
  });

  it('medido: segurar ~2s = ataque imediato + 8 do intervalo; soltar para', () => {
    vi.useFakeTimers();
    const onAttack = vi.fn();
    // Ataque imediato do primeiro keydown (ou clique do mouse).
    onAttack();
    const stop = startHoldAttackTimer(onAttack);
    vi.advanceTimersByTime(2000);
    // 240, 480, ..., 1920 = 8 ataques do intervalo em 2s.
    expect(onAttack).toHaveBeenCalledTimes(9);
    stop();
    vi.advanceTimersByTime(2000);
    expect(onAttack).toHaveBeenCalledTimes(9);
  });
});
