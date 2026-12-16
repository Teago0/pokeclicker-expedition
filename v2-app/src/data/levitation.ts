/**
 * Revisão 14 — quem levita na arena (pedido do Thiago: tirar o
 * flutuar sobe/desce genérico do Pokémon do jogador; o inimigo usava o
 * mesmo idle, então a regra vale para os dois lados).
 *
 * Regra: todo Pokémon fica ASSENTADO na plataforma (pés no chão, sem
 * animação de flutuação — o GIF Gen V já dá vida ao sprite). Só levita
 * quem, pelo sprite/cânone, não toca o chão:
 *
 * - Fantasmas/veneno gasoso: Gastly (92), Haunter (93), Gengar (94),
 *   Koffing (109), Weezing (110).
 * - Ímãs e pedra com Levitate: Magnemite (81), Magneton (82),
 *   Geodude (74), Graveler (75) — Golem (76) anda no chão.
 * - Psíquicos que meditam/planam: Abra (63), Kadabra (64),
 *   Alakazam (65), Mew (151), Mewtwo (150).
 * - Digital: Porygon (137).
 * - Megas voadoras/planadoras (spriteId Mega): Mega Beedrill (10090),
 *   Mega Pidgeot (10073), Mega Charizard X (10034) e Y (10035),
 *   Mega Alakazam (10037), Mega Pinsir (10040), Mega Aerodactyl
 *   (10042), Mega Mewtwo Y (10044). Mega Gengar (10038) emerge da
 *   sombra no chão e Mega Mewtwo X (10043) luta no chão: assentados.
 *
 * Aves e voadores comuns (Pidgey, Charizard, Dragonite…) pousam na
 * plataforma, como nos jogos clássicos. prefers-reduced-motion desliga
 * a levitação (CSS) e troca o GIF pelo sprite estático.
 */
export const LEVITATING_SPECIES: ReadonlySet<number> = new Set([
  63, 64, 65, // Abra, Kadabra, Alakazam
  74, 75, // Geodude, Graveler
  81, 82, // Magnemite, Magneton
  92, 93, 94, // Gastly, Haunter, Gengar
  109, 110, // Koffing, Weezing
  137, // Porygon
  150, 151, // Mewtwo, Mew
  // Megas (megaSpriteId de data/mega.ts)
  10034, 10035, // Mega Charizard X/Y
  10037, // Mega Alakazam
  10040, // Mega Pinsir
  10042, // Mega Aerodactyl
  10044, // Mega Mewtwo Y
  10073, // Mega Pidgeot
  10090, // Mega Beedrill
]);

export function isLevitating(speciesId: number): boolean {
  return LEVITATING_SPECIES.has(speciesId);
}
