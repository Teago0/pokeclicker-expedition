/**
 * Juice visual contido do pacote de beleza.
 *
 * Regras: WAAPI/CSS só com transform/opacity, floaters em pool fixo e
 * confetti apenas em marcos raros. Nada aqui altera estado de jogo.
 */
export const FLOATER_POOL_SIZE = 6;

export type ConfettiKind = 'boss' | 'league' | 'capture' | 'rebirth' | 'roulette';

export interface ConfettiPlan {
  particleCount: number;
  spread: number;
  startVelocity: number;
  scalar: number;
  ticks: number;
  origin: { x: number; y: number };
  colors: string[];
}

const POKEBALL_COLORS = ['#e3350d', '#ffffff', '#2a75bb', '#ffcb05', '#2e2e3e'];
const RARE_ROULETTE_PRIZES = new Set(['master-ball', 'money-jackpot']);

export function floaterSlotForSequence(sequence: number): number {
  const normalized = Math.floor(Math.abs(sequence));
  return normalized % FLOATER_POOL_SIZE;
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function confettiPlan(
  kind: ConfettiKind,
  viewportWidth: number,
  reducedMotion: boolean,
): ConfettiPlan | null {
  if (reducedMotion) return null;
  const mobile = viewportWidth <= 760;
  const base: Record<ConfettiKind, number> = {
    boss: 42,
    league: 56,
    capture: 30,
    rebirth: 48,
    roulette: 34,
  };
  return {
    particleCount: mobile ? Math.round(base[kind] * 0.6) : base[kind],
    spread: kind === 'league' || kind === 'rebirth' ? 58 : 46,
    startVelocity: mobile ? 21 : 26,
    scalar: mobile ? 0.62 : 0.72,
    ticks: 105,
    origin: { x: 0.5, y: kind === 'roulette' ? 0.42 : 0.58 },
    colors: POKEBALL_COLORS,
  };
}

export function isRareRoulettePrize(prizeId: string): boolean {
  return RARE_ROULETTE_PRIZES.has(prizeId);
}

export function shouldConfettiCapture(input: {
  success: boolean;
  shiny: boolean;
  legendary: boolean;
}): boolean {
  return input.success && (input.shiny || input.legendary);
}

let lastConfettiAt = 0;
let lastConfettiKind: ConfettiKind | null = null;

/**
 * Carrega canvas-confetti sob demanda: quem nunca chega num marco raro
 * não paga o peso no boot. Dedupe curto evita boss+league em dobro.
 */
export async function celebrateWithConfetti(kind: ConfettiKind): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  // jsdom/ambientes sem Canvas 2D: confetti é enfeite, nunca exceção.
  try {
    if (!document.createElement('canvas').getContext('2d')) return false;
  } catch {
    return false;
  }
  const plan = confettiPlan(kind, window.innerWidth, prefersReducedMotion());
  if (!plan) return false;
  const now = Date.now();
  if (now - lastConfettiAt < 1400 && (lastConfettiKind === kind || kind === 'league')) return false;
  lastConfettiAt = now;
  lastConfettiKind = kind;
  try {
    const { default: confetti } = await import('canvas-confetti');
    await confetti({
      ...plan,
      angle: 90,
      gravity: 0.92,
      decay: 0.94,
      zIndex: 55,
      disableForReducedMotion: true,
    });
    return true;
  } catch {
    // Confetti é enfeite: falha de chunk/canvas nunca quebra o jogo.
    return false;
  }
}

function animate(
  element: HTMLElement | null,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
  reducedMotion: boolean,
): void {
  if (!element || reducedMotion || typeof element.animate !== 'function') return;
  element.animate(keyframes, { fill: 'none', ...options });
}

/**
 * Impacto por tier da matriz de juice (rev35):
 * - tier 0 clique: squash ~8% + recuo 4px, ≤250ms, sem shake;
 * - tier 1 super: shake curto 2px, flash só no sprite (CSS ≤120ms);
 * - tier 2 crítico: hit-stop visual 60ms (congela o sprite, não a
 *   UI) + shake 4px. Reduced-motion: nada se move.
 */
export function animateEnemyImpact(
  element: HTMLElement | null,
  input: { crit: boolean; superEffective: boolean; reducedMotion: boolean },
): void {
  if (input.crit) {
    animate(
      element,
      [
        { transform: 'translate3d(4px, 0, 0) scale(1.08, 0.92)', offset: 0 },
        { transform: 'translate3d(4px, 0, 0) scale(1.08, 0.92)', offset: 0.12 },
        { transform: 'translate3d(-4px, 0, 0) scale(0.96, 1.04)', offset: 0.35 },
        { transform: 'translate3d(2px, 0, 0) scale(1.02, 0.98)', offset: 0.6 },
        { transform: 'translate3d(0, 0, 0) scale(1, 1)', offset: 1 },
      ],
      { duration: 500, easing: 'steps(6, end)' },
      input.reducedMotion,
    );
    return;
  }
  if (input.superEffective) {
    animate(
      element,
      [
        { transform: 'translate3d(4px, -2px, 0) scale(1.06, 0.94)', offset: 0 },
        { transform: 'translate3d(-2px, 0, 0) scale(0.98, 1.02)', offset: 0.4 },
        { transform: 'translate3d(0, 0, 0) scale(1, 1)', offset: 1 },
      ],
      { duration: 320, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' },
      input.reducedMotion,
    );
    return;
  }
  animate(
    element,
    [
      { transform: 'translate3d(4px, 0, 0) scale(1.04, 0.92)', offset: 0 },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', offset: 1 },
    ],
    { duration: 220, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' },
    input.reducedMotion,
  );
}

export function animatePartnerLunge(element: HTMLElement | null, reducedMotion: boolean): void {
  animate(
    element,
    [
      { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
      { transform: 'translate3d(6px, -2px, 0) scale(1.02, 0.98)', offset: 0.4 },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
    ],
    { duration: 200, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' },
    reducedMotion,
  );
}

export function animateCaptureTada(element: HTMLElement | null, reducedMotion: boolean): void {
  animate(
    element,
    [
      { transform: 'translate3d(0, 3px, 0) scale(0.94) rotate(-0.8deg)', opacity: 0 },
      { transform: 'translate3d(0, -1.5px, 0) scale(1.03) rotate(0.6deg)', opacity: 1, offset: 0.55 },
      { transform: 'translate3d(0, 0.5px, 0) scale(0.995) rotate(-0.25deg)', opacity: 1, offset: 0.78 },
      { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', opacity: 1 },
    ],
    { duration: 280, easing: 'cubic-bezier(0.2, 1.4, 0.4, 1)' },
    reducedMotion,
  );
}
