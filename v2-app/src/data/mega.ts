import type { PokemonType } from './pokemon';

/**
 * As 17 Mega Stones clássicas de Kanto (gate aprovado, 15/12/2026).
 * Identidade/fonte/dica moram aqui; TODOS os números (multiplicador,
 * preço da vitrine, pity, timer de desafio) moram em config/balance.ts.
 * Sprites Mega locais em public/sprites/pokemon/<megaSpriteId>.png
 * (snapshot do clone de referência autorizado; ver docs/assets.md).
 */
export type MegaStoneId =
  | 'beedrillite' | 'pidgeotite' | 'venusaurite' | 'charizardite-x'
  | 'charizardite-y' | 'blastoisinite' | 'gyaradosite' | 'gengarite'
  | 'kangaskhanite' | 'pinsirite' | 'slowbronite' | 'steelixite'
  | 'scizorite' | 'alakazite' | 'aerodactylite' | 'mewtwonite-y'
  | 'mewtwonite-x';

export type StoneSourceKind =
  | 'challenge' | 'fuji' | 'dex-claim' | 'capture' | 'stage-claim'
  | 'celadon-shop' | 'blue-free' | 'league-partner';

export interface MegaStoneDef {
  id: MegaStoneId;
  name: string;
  speciesId: number;
  megaName: string;
  megaSpriteId: number;
  megaTypes: readonly PokemonType[];
  /** Pedra de inicial: única categoria vendável na vitrine de Celadon. */
  starterStone?: boolean;
  source: StoneSourceKind;
  /** Etapa onde o evento acontece (desafio/reivindicação no mapa). */
  stage?: number;
  /** Insígnias mínimas para a fonte abrir. */
  badgesNeeded: number;
  /** Espécie que precisa estar registrada (fonte dex-claim/capture). */
  dexSpeciesId?: number;
  /** Time do desafio leve no mesmo motor de chefe (fonte challenge). */
  challengeTeam?: readonly number[];
  /** Metal Coat acompanha a pedra (Steelix/Scizor). */
  grantsMetalCoat?: boolean;
  sourceLabel: string;
  hint: string;
}

export const MEGA_STONES: readonly MegaStoneDef[] = [
  { id: 'beedrillite', name: 'Beedrillite', speciesId: 15, megaName: 'Mega Beedrill', megaSpriteId: 10090, megaTypes: ['Inseto', 'Veneno'], source: 'challenge', stage: 2, badgesNeeded: 1, challengeTeam: [15, 15, 15], sourceLabel: 'Evento "O Enxame" — Floresta de Viridian', hint: 'Dizem que um enxame guarda algo brilhante na Floresta de Viridian…' },
  { id: 'pidgeotite', name: 'Pidgeotite', speciesId: 18, megaName: 'Mega Pidgeot', megaSpriteId: 10073, megaTypes: ['Normal', 'Voador'], source: 'challenge', stage: 5, badgesNeeded: 2, challengeTeam: [17, 17, 18, 17, 18], sourceLabel: 'Ponte Nugget — 5 treinadores, o Bill entrega', hint: 'O Bill, perto da Ponte Nugget, guarda um presente para quem cruza a ponte inteira…' },
  { id: 'venusaurite', name: 'Venusaurite', speciesId: 3, megaName: 'Mega Venusaur', megaSpriteId: 10033, megaTypes: ['Planta', 'Veneno'], starterStone: true, source: 'fuji', badgesNeeded: 4, sourceLabel: 'Sr. Fuji (inicial) ou vitrine de Celadon', hint: 'Uma pedra verde pulsa em Lavender, nas mãos do Sr. Fuji…' },
  { id: 'charizardite-x', name: 'Charizardite X', speciesId: 6, megaName: 'Mega Charizard X', megaSpriteId: 10034, megaTypes: ['Fogo', 'Dragão'], starterStone: true, source: 'fuji', badgesNeeded: 4, sourceLabel: 'Sr. Fuji (escolha X/Y) ou vitrine de Celadon', hint: 'Chamas azuis de dragão dormem numa pedra de Lavender…' },
  { id: 'charizardite-y', name: 'Charizardite Y', speciesId: 6, megaName: 'Mega Charizard Y', megaSpriteId: 10035, megaTypes: ['Fogo', 'Voador'], starterStone: true, source: 'fuji', badgesNeeded: 4, sourceLabel: 'Sr. Fuji (escolha X/Y) ou vitrine de Celadon', hint: 'Um sol em miniatura dorme numa pedra de Lavender…' },
  { id: 'blastoisinite', name: 'Blastoisinite', speciesId: 9, megaName: 'Mega Blastoise', megaSpriteId: 10036, megaTypes: ['Água'], starterStone: true, source: 'fuji', badgesNeeded: 4, sourceLabel: 'Sr. Fuji (inicial) ou vitrine de Celadon', hint: 'Uma pedra azul de canhão espera em Lavender…' },
  { id: 'gyaradosite', name: 'Gyaradosite', speciesId: 130, megaName: 'Mega Gyarados', megaSpriteId: 10041, megaTypes: ['Água', 'Sombrio'], source: 'dex-claim', stage: 7, badgesNeeded: 3, dexSpeciesId: 130, sourceLabel: 'Pescador de Vermilion (mostre um Gyarados registrado)', hint: 'O pescador que vende Magikarp quer ver o monstro em que ele vira…' },
  { id: 'gengarite', name: 'Gengarite', speciesId: 94, megaName: 'Mega Gengar', megaSpriteId: 10038, megaTypes: ['Fantasma', 'Veneno'], source: 'challenge', stage: 9, badgesNeeded: 4, challengeTeam: [93, 94], sourceLabel: 'Torre Pokémon — Gengar chefe opcional', hint: 'Algo ri no topo da Torre Pokémon quando você volta com o Silph Scope…' },
  { id: 'kangaskhanite', name: 'Kangaskhanite', speciesId: 115, megaName: 'Mega Kangaskhan', megaSpriteId: 10039, megaTypes: ['Normal'], source: 'capture', stage: 12, badgesNeeded: 5, dexSpeciesId: 115, sourceLabel: 'Zona do Safari — capture um Kangaskhan (pity visível)', hint: 'Uma mãe Kangaskhan carrega mais que o filhote na bolsa do Safari…' },
  { id: 'pinsirite', name: 'Pinsirite', speciesId: 127, megaName: 'Mega Pinsir', megaSpriteId: 10040, megaTypes: ['Inseto', 'Voador'], source: 'challenge', stage: 12, badgesNeeded: 5, challengeTeam: [127], sourceLabel: 'Zona do Safari profunda — Pinsir territorial', hint: 'No canto mais fundo da Safari, um Pinsir guarda a clareira…' },
  { id: 'slowbronite', name: 'Slowbronite', speciesId: 80, megaName: 'Mega Slowbro', megaSpriteId: 10071, megaTypes: ['Água', 'Psíquico'], source: 'dex-claim', stage: 12, badgesNeeded: 5, dexSpeciesId: 80, sourceLabel: 'Pescador de Fuchsia (mostre um Slowbro registrado)', hint: 'O pescador de Fuchsia ri: "o Shellder aprovou" quem evolui um Slowpoke…' },
  { id: 'steelixite', name: 'Steelixite', speciesId: 208, megaName: 'Mega Steelix', megaSpriteId: 10072, megaTypes: ['Aço', 'Terra'], source: 'challenge', stage: 9, badgesNeeded: 4, challengeTeam: [95], grantsMetalCoat: true, sourceLabel: 'Túnel Rochoso — Onix gigante (Metal Coat + pedra)', hint: 'Um Onix gigante bloqueia uma galeria do Túnel Rochoso…' },
  { id: 'scizorite', name: 'Scizorite', speciesId: 212, megaName: 'Mega Scizor', megaSpriteId: 10046, megaTypes: ['Inseto', 'Aço'], source: 'stage-claim', stage: 14, badgesNeeded: 6, grantsMetalCoat: true, sourceLabel: 'Silph Co. — protótipo resgatado (Metal Coat + pedra)', hint: 'A Equipe Rocket tentava roubar um protótipo da Silph Co.…' },
  { id: 'alakazite', name: 'Alakazite', speciesId: 65, megaName: 'Mega Alakazam', megaSpriteId: 10037, megaTypes: ['Psíquico'], source: 'challenge', stage: 14, badgesNeeded: 6, challengeTeam: [106, 107, 64], sourceLabel: 'Dojô de Luta — Karate King', hint: '"Mente também é arma", diz o Karate King do Dojô de Saffron…' },
  { id: 'aerodactylite', name: 'Aerodactylite', speciesId: 142, megaName: 'Mega Aerodactyl', megaSpriteId: 10042, megaTypes: ['Pedra', 'Voador'], source: 'dex-claim', stage: 17, badgesNeeded: 7, dexSpeciesId: 142, sourceLabel: 'Laboratório de Cinnabar (registre o Aerodactyl)', hint: 'Uma pedra fossilizada dormia junto do Âmbar Antigo…' },
  { id: 'mewtwonite-y', name: 'Mewtwonite Y', speciesId: 150, megaName: 'Mega Mewtwo Y', megaSpriteId: 10044, megaTypes: ['Psíquico'], source: 'capture', stage: 27, badgesNeeded: 8, dexSpeciesId: 150, sourceLabel: 'Caverna de Cerulean — capture o Mewtwo', hint: 'O troféu clássico espera no fundo da Caverna de Cerulean…' },
  { id: 'mewtwonite-x', name: 'Mewtwonite X', speciesId: 150, megaName: 'Mega Mewtwo X', megaSpriteId: 10043, megaTypes: ['Psíquico', 'Lutador'], source: 'league-partner', badgesNeeded: 8, sourceLabel: 'Revanche da Liga vencendo com Mewtwo parceiro', hint: 'Vença a Liga com o Mewtwo ao seu lado: o Carvalho reconhece o vínculo…' },
];

const BY_ID = new Map(MEGA_STONES.map((s) => [s.id, s]));
export function megaStoneById(id: string): MegaStoneDef | undefined {
  return BY_ID.get(id as MegaStoneId);
}
export function stonesForSpecies(speciesId: number): MegaStoneDef[] {
  return MEGA_STONES.filter((s) => s.speciesId === speciesId);
}
export const STARTER_STONE_IDS: readonly MegaStoneId[] = MEGA_STONES
  .filter((s) => s.starterStone)
  .map((s) => s.id);
