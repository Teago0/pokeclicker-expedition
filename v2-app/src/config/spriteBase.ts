/**
 * Sprites publicados ficam na raiz do site (public/sprites do repo,
 * servidos em /pokeclicker-expedition/sprites/...), fora da pasta /v2/.
 * O bundle do v2 roda com BASE_URL=/pokeclicker-expedition/v2/, então a
 * base dos sprites remove o sufixo v2/ — sem isso, todo sprite dá 404
 * (regressão da revisão 21).
 */
export function spriteBaseFrom(baseUrl: string | undefined): string {
  return (baseUrl ?? '/').replace(/v2\/$/, '');
}

export const SPRITE_BASE = spriteBaseFrom(import.meta.env.BASE_URL);

import { EMBEDDED_SPRITES } from '../data/embeddedSprites';

/**
 * URL de um sprite pelo caminho relativo a public/sprites/.
 * Subconjuntos ausentes na raiz publicada (costas, ui, ícones, badges,
 * tipos) vêm embutidos no bundle; o resto resolve na raiz do site.
 */
export function spriteUrl(path: string): string {
  return EMBEDDED_SPRITES[path] ?? `${SPRITE_BASE}sprites/${path}`;
}
