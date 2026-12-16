import { describe, expect, it, vi } from 'vitest';
import { HoldAttackController } from '../../src/ui/holdAttack';

/** Scheduler manual: o teste decide quando cada tick do hold dispara. */
function manualScheduler() {
  let tick: (() => void) | null = null;
  const cleared: unknown[] = [];
  return {
    scheduler: {
      setInterval: (fn: () => void) => {
        tick = fn;
        return 1;
      },
      clearInterval: (handle: unknown) => {
        cleared.push(handle);
        tick = null;
      },
    },
    fire: () => tick?.(),
    cleared,
    get armed() {
      return tick !== null;
    },
  };
}

describe('hold-to-attack (regressão Marco 2.5)', () => {
  it('segurar ataque → lançar Pokébola (captura) → ataque contínuo interrompido', () => {
    const attack = vi.fn();
    const manual = manualScheduler();
    const hold = new HoldAttackController(attack, 240, manual.scheduler);

    // Jogador segura o clique: golpe imediato + cadência armada.
    hold.start();
    expect(attack).toHaveBeenCalledTimes(1);
    expect(hold.holding).toBe(true);
    manual.fire();
    manual.fire();
    expect(attack).toHaveBeenCalledTimes(3);

    // A Pokébola é lançada (evento captureAttempt no App chama stop()).
    // Mesmo sem pointerup — o overlay de captura cobre o palco — o
    // ataque contínuo tem que morrer aqui, não virar auto-clicker.
    hold.stop();
    expect(hold.holding).toBe(false);
    expect(manual.armed).toBe(false);
    expect(manual.cleared).toEqual([1]);

    // Nenhum tick fantasma depois da captura.
    manual.fire();
    expect(attack).toHaveBeenCalledTimes(3);
  });

  it('start repetido não empilha timers e stop é idempotente', () => {
    const attack = vi.fn();
    const manual = manualScheduler();
    const hold = new HoldAttackController(attack, 240, manual.scheduler);

    hold.start();
    hold.start(); // key-repeat / segundo pointerdown
    expect(attack).toHaveBeenCalledTimes(1);

    hold.stop();
    hold.stop(); // pointerup + blur + modal podem chamar todos
    expect(manual.cleared).toEqual([1]);
    expect(hold.holding).toBe(false);
  });

  it('depois de parar, segurar de novo volta a atacar', () => {
    const attack = vi.fn();
    const manual = manualScheduler();
    const hold = new HoldAttackController(attack, 240, manual.scheduler);

    hold.start();
    hold.stop();
    hold.start();
    expect(attack).toHaveBeenCalledTimes(2);
    expect(hold.holding).toBe(true);
    hold.stop();
  });
});
