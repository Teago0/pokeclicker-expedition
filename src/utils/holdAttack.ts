/**
 * Cadência única do "segurar para atacar" (mouse, toque e teclado).
 * O teclado NÃO usa a taxa de repetição do sistema operacional:
 * o primeiro keydown ataca uma vez e o restante vem deste intervalo,
 * igual ao mouse segurado.
 */
export const HOLD_ATTACK_INTERVAL_MS = 240;

export type KeyboardHoldPressAction = 'ignore' | 'attack' | 'attack-and-hold';

/**
 * Rastreia Space/Enter segurados para que repeats do SO sejam ignorados
 * e Space+Enter simultâneos não dobrem a cadência.
 */
export function createKeyboardHoldTracker() {
  const heldCodes = new Set<string>();

  return {
    press(code: string, repeat: boolean, holdEnabled: boolean): KeyboardHoldPressAction {
      if (repeat) return 'ignore';
      if (!holdEnabled) return 'attack';
      if (heldCodes.size > 0) {
        // Segunda tecla com a primeira ainda segurada: entra no conjunto
        // (para o keyup da primeira não parar o hold), sem ataque extra.
        heldCodes.add(code);
        return 'ignore';
      }
      heldCodes.add(code);
      return 'attack-and-hold';
    },
    /** Retorna true quando nenhuma tecla de ataque continua segurada. */
    release(code: string): boolean {
      heldCodes.delete(code);
      return heldCodes.size === 0;
    },
    clear(): void {
      heldCodes.clear();
    },
    isHolding(): boolean {
      return heldCodes.size > 0;
    },
  };
}

export type KeyboardHoldTracker = ReturnType<typeof createKeyboardHoldTracker>;

/** Inicia os ataques repetidos do hold; retorna a função que para o timer. */
export function startHoldAttackTimer(onAttack: () => void): () => void {
  const id = setInterval(onAttack, HOLD_ATTACK_INTERVAL_MS);
  return () => clearInterval(id);
}
