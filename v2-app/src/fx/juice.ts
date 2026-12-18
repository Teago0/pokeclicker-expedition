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

export function animateEnemyImpact(
  element: HTMLElement | null,
  input: { crit: boolean; superEffective: boolean; reducedMotion: boolean },
): void {
  const power = input.crit ? 1.18 : input.superEffective ? 1.08 : 1;
  animate(
    element,
    [
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
      {
        transform: `translate3d(${3.5 * power}px, ${-1.5 * power}px, 0) scale(${1 + 0.022 * power}, ${1 - 0.03 * power})`,
        opacity: 0.94,
        offset: 0.32,
      },
      {
        transform: `translate3d(${-2.5 * power}px, 0.5px, 0) scale(${1 - 0.014 * power}, ${1 + 0.018 * power})`,
        opacity: 1,
        offset: 0.62,
      },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
    ],
    { duration: input.crit ? 170 : 135, easing: 'cubic-bezier(0.2, 1.35, 0.35, 1)' },
    input.reducedMotion,
  );
}

export function animatePartnerLunge(element: HTMLElement | null, reducedMotion: boolean): void {
  animate(
    element,
    [
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
      { transform: 'translate3d(8px, -3px, 0) scale(1.018, 0.982)', opacity: 1, offset: 0.38 },
      { transform: 'translate3d(-1.5px, 0.5px, 0) scale(0.994, 1.008)', opacity: 1, offset: 0.72 },
      { transform: 'translate3d(0, 0, 0) scale(1, 1)', opacity: 1 },
    ],
    { duration: 180, easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' },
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
