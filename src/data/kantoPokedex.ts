import type { KantoPokemonInfo, PokemonRarity, PokemonType, RegionId, StarterId } from '../types/game';
import { EXTRA_POKEDEX_RAW } from './extraPokedex';

export const TYPE_COLORS: Record<PokemonType, string> = {
  Normal: '#A8A77A',
  Fogo: '#EE8130',
  Água: '#6390F0',
  Planta: '#7AC74C',
  Elétrico: '#F7D02C',
  Gelo: '#96D9D6',
  Lutador: '#C22E28',
  Veneno: '#A33EA1',
  Terra: '#E2BF65',
  Voador: '#A98FF3',
  Psíquico: '#F95587',
  Inseto: '#A6B91A',
  Pedra: '#B6A136',
  Fantasma: '#735797',
  Dragão: '#6F35FC',
  Sombrio: '#705746',
  Aço: '#B7B7CE',
  Fada: '#D685AD',
};

const SUPER_EFFECTIVE_CHART: Record<PokemonType, PokemonType[]> = {
  Normal: [],
  Fogo: ['Planta', 'Gelo', 'Inseto', 'Aço'],
  Água: ['Fogo', 'Terra', 'Pedra'],
  Planta: ['Água', 'Terra', 'Pedra'],
  Elétrico: ['Água', 'Voador'],
  Gelo: ['Planta', 'Terra', 'Voador', 'Dragão'],
  Lutador: ['Normal', 'Gelo', 'Pedra', 'Sombrio', 'Aço'],
  Veneno: ['Planta', 'Fada'],
  Terra: ['Fogo', 'Elétrico', 'Veneno', 'Pedra', 'Aço'],
  Voador: ['Planta', 'Lutador', 'Inseto'],
  Psíquico: ['Lutador', 'Veneno'],
  Inseto: ['Planta', 'Psíquico', 'Sombrio'],
  Pedra: ['Fogo', 'Gelo', 'Voador', 'Inseto'],
  Fantasma: ['Psíquico', 'Fantasma'],
  Dragão: ['Dragão'],
  Sombrio: ['Psíquico', 'Fantasma'],
  Aço: ['Gelo', 'Pedra', 'Fada'],
  Fada: ['Lutador', 'Dragão', 'Sombrio'],
};

export function hasTypeAdvantage(
  attackerTypes: PokemonType[],
  defenderTypes: PokemonType[]
): boolean {
  for (const atk of attackerTypes) {
    const strongAgainst = SUPER_EFFECTIVE_CHART[atk] || [];
    for (const def of defenderTypes) {
      if (strongAgainst.includes(def)) return true;
    }
  }
  return false;
}

export const getSpriteUrl = (pokemonId: number, shiny = false): string => {
  if (shiny) {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${pokemonId}.png`;
  }
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonId}.png`;
};

const P = (
  id: number,
  name: string,
  types: PokemonType[],
  baseCatchRate = 0.18
): KantoPokemonInfo => ({ id, name, types, baseCatchRate });

export const KANTO_POKEDEX: KantoPokemonInfo[] = [
  P(1, 'Bulbasaur', ['Planta', 'Veneno'], 0.1),
  P(2, 'Ivysaur', ['Planta', 'Veneno'], 0.08),
  P(3, 'Venusaur', ['Planta', 'Veneno'], 0.05),
  P(4, 'Charmander', ['Fogo'], 0.1),
  P(5, 'Charmeleon', ['Fogo'], 0.08),
  P(6, 'Charizard', ['Fogo', 'Voador'], 0.05),
  P(7, 'Squirtle', ['Água'], 0.1),
  P(8, 'Wartortle', ['Água'], 0.08),
  P(9, 'Blastoise', ['Água'], 0.05),
  P(10, 'Caterpie', ['Inseto'], 0.25),
  P(11, 'Metapod', ['Inseto'], 0.2),
  P(12, 'Butterfree', ['Inseto', 'Voador'], 0.12),
  P(13, 'Weedle', ['Inseto', 'Veneno'], 0.25),
  P(14, 'Kakuna', ['Inseto', 'Veneno'], 0.2),
  P(15, 'Beedrill', ['Inseto', 'Veneno'], 0.12),
  P(16, 'Pidgey', ['Normal', 'Voador'], 0.25),
  P(17, 'Pidgeotto', ['Normal', 'Voador'], 0.15),
  P(18, 'Pidgeot', ['Normal', 'Voador'], 0.08),
  P(19, 'Rattata', ['Normal'], 0.25),
  P(20, 'Raticate', ['Normal'], 0.16),
  P(21, 'Spearow', ['Normal', 'Voador'], 0.23),
  P(22, 'Fearow', ['Normal', 'Voador'], 0.12),
  P(23, 'Ekans', ['Veneno'], 0.22),
  P(24, 'Arbok', ['Veneno'], 0.12),
  P(25, 'Pikachu', ['Elétrico'], 0.15),
  P(26, 'Raichu', ['Elétrico'], 0.08),
  P(27, 'Sandshrew', ['Terra'], 0.22),
  P(28, 'Sandslash', ['Terra'], 0.12),
  P(29, 'Nidoran♀', ['Veneno'], 0.22),
  P(30, 'Nidorina', ['Veneno'], 0.14),
  P(31, 'Nidoqueen', ['Veneno', 'Terra'], 0.07),
  P(32, 'Nidoran♂', ['Veneno'], 0.22),
  P(33, 'Nidorino', ['Veneno'], 0.14),
  P(34, 'Nidoking', ['Veneno', 'Terra'], 0.07),
  P(35, 'Clefairy', ['Normal'], 0.15),
  P(36, 'Clefable', ['Normal'], 0.08),
  P(37, 'Vulpix', ['Fogo'], 0.18),
  P(38, 'Ninetales', ['Fogo'], 0.09),
  P(39, 'Jigglypuff', ['Normal'], 0.2),
  P(40, 'Wigglytuff', ['Normal'], 0.09),
  P(41, 'Zubat', ['Veneno', 'Voador'], 0.24),
  P(42, 'Golbat', ['Veneno', 'Voador'], 0.12),
  P(43, 'Oddish', ['Planta', 'Veneno'], 0.22),
  P(44, 'Gloom', ['Planta', 'Veneno'], 0.14),
  P(45, 'Vileplume', ['Planta', 'Veneno'], 0.08),
  P(46, 'Paras', ['Inseto', 'Planta'], 0.22),
  P(47, 'Parasect', ['Inseto', 'Planta'], 0.12),
  P(48, 'Venonat', ['Inseto', 'Veneno'], 0.2),
  P(49, 'Venomoth', ['Inseto', 'Veneno'], 0.1),
  P(50, 'Diglett', ['Terra'], 0.22),
  P(51, 'Dugtrio', ['Terra'], 0.1),
  P(52, 'Meowth', ['Normal'], 0.22),
  P(53, 'Persian', ['Normal'], 0.12),
  P(54, 'Psyduck', ['Água'], 0.2),
  P(55, 'Golduck', ['Água'], 0.1),
  P(56, 'Mankey', ['Lutador'], 0.2),
  P(57, 'Primeape', ['Lutador'], 0.1),
  P(58, 'Growlithe', ['Fogo'], 0.16),
  P(59, 'Arcanine', ['Fogo'], 0.08),
  P(60, 'Poliwag', ['Água'], 0.24),
  P(61, 'Poliwhirl', ['Água'], 0.14),
  P(62, 'Poliwrath', ['Água', 'Lutador'], 0.08),
  P(63, 'Abra', ['Psíquico'], 0.14),
  P(64, 'Kadabra', ['Psíquico'], 0.09),
  P(65, 'Alakazam', ['Psíquico'], 0.06),
  P(66, 'Machop', ['Lutador'], 0.22),
  P(67, 'Machoke', ['Lutador'], 0.14),
  P(68, 'Machamp', ['Lutador'], 0.08),
  P(69, 'Bellsprout', ['Planta', 'Veneno'], 0.22),
  P(70, 'Weepinbell', ['Planta', 'Veneno'], 0.14),
  P(71, 'Victreebel', ['Planta', 'Veneno'], 0.08),
  P(72, 'Tentacool', ['Água', 'Veneno'], 0.22),
  P(73, 'Tentacruel', ['Água', 'Veneno'], 0.1),
  P(74, 'Geodude', ['Pedra', 'Terra'], 0.22),
  P(75, 'Graveler', ['Pedra', 'Terra'], 0.14),
  P(76, 'Golem', ['Pedra', 'Terra'], 0.08),
  P(77, 'Ponyta', ['Fogo'], 0.18),
  P(78, 'Rapidash', ['Fogo'], 0.09),
  P(79, 'Slowpoke', ['Água', 'Psíquico'], 0.2),
  P(80, 'Slowbro', ['Água', 'Psíquico'], 0.1),
  P(81, 'Magnemite', ['Elétrico'], 0.2),
  P(82, 'Magneton', ['Elétrico'], 0.1),
  P(83, 'Farfetch’d', ['Normal', 'Voador'], 0.12),
  P(84, 'Doduo', ['Normal', 'Voador'], 0.2),
  P(85, 'Dodrio', ['Normal', 'Voador'], 0.1),
  P(86, 'Seel', ['Água'], 0.18),
  P(87, 'Dewgong', ['Água', 'Gelo'], 0.09),
  P(88, 'Grimer', ['Veneno'], 0.2),
  P(89, 'Muk', ['Veneno'], 0.1),
  P(90, 'Shellder', ['Água'], 0.2),
  P(91, 'Cloyster', ['Água', 'Gelo'], 0.09),
  P(92, 'Gastly', ['Fantasma', 'Veneno'], 0.18),
  P(93, 'Haunter', ['Fantasma', 'Veneno'], 0.12),
  P(94, 'Gengar', ['Fantasma', 'Veneno'], 0.07),
  P(95, 'Onix', ['Pedra', 'Terra'], 0.1),
  P(96, 'Drowzee', ['Psíquico'], 0.2),
  P(97, 'Hypno', ['Psíquico'], 0.1),
  P(98, 'Krabby', ['Água'], 0.22),
  P(99, 'Kingler', ['Água'], 0.1),
  P(100, 'Voltorb', ['Elétrico'], 0.22),
  P(101, 'Electrode', ['Elétrico'], 0.1),
  P(102, 'Exeggcute', ['Planta', 'Psíquico'], 0.16),
  P(103, 'Exeggutor', ['Planta', 'Psíquico'], 0.08),
  P(104, 'Cubone', ['Terra'], 0.18),
  P(105, 'Marowak', ['Terra'], 0.09),
  P(106, 'Hitmonlee', ['Lutador'], 0.08),
  P(107, 'Hitmonchan', ['Lutador'], 0.08),
  P(108, 'Lickitung', ['Normal'], 0.1),
  P(109, 'Koffing', ['Veneno'], 0.2),
  P(110, 'Weezing', ['Veneno'], 0.1),
  P(111, 'Rhyhorn', ['Terra', 'Pedra'], 0.15),
  P(112, 'Rhydon', ['Terra', 'Pedra'], 0.08),
  P(113, 'Chansey', ['Normal'], 0.07),
  P(114, 'Tangela', ['Planta'], 0.12),
  P(115, 'Kangaskhan', ['Normal'], 0.08),
  P(116, 'Horsea', ['Água'], 0.22),
  P(117, 'Seadra', ['Água'], 0.1),
  P(118, 'Goldeen', ['Água'], 0.22),
  P(119, 'Seaking', ['Água'], 0.1),
  P(120, 'Staryu', ['Água'], 0.18),
  P(121, 'Starmie', ['Água', 'Psíquico'], 0.09),
  P(122, 'Mr. Mime', ['Psíquico'], 0.09),
  P(123, 'Scyther', ['Inseto', 'Voador'], 0.08),
  P(124, 'Jynx', ['Gelo', 'Psíquico'], 0.09),
  P(125, 'Electabuzz', ['Elétrico'], 0.09),
  P(126, 'Magmar', ['Fogo'], 0.09),
  P(127, 'Pinsir', ['Inseto'], 0.08),
  P(128, 'Tauros', ['Normal'], 0.08),
  P(129, 'Magikarp', ['Água'], 0.25),
  P(130, 'Gyarados', ['Água', 'Voador'], 0.07),
  P(131, 'Lapras', ['Água', 'Gelo'], 0.07),
  P(132, 'Ditto', ['Normal'], 0.12),
  P(133, 'Eevee', ['Normal'], 0.1),
  P(134, 'Vaporeon', ['Água'], 0.07),
  P(135, 'Jolteon', ['Elétrico'], 0.07),
  P(136, 'Flareon', ['Fogo'], 0.07),
  P(137, 'Porygon', ['Normal'], 0.09),
  P(138, 'Omanyte', ['Pedra', 'Água'], 0.09),
  P(139, 'Omastar', ['Pedra', 'Água'], 0.06),
  P(140, 'Kabuto', ['Pedra', 'Água'], 0.09),
  P(141, 'Kabutops', ['Pedra', 'Água'], 0.06),
  P(142, 'Aerodactyl', ['Pedra', 'Voador'], 0.06),
  P(143, 'Snorlax', ['Normal'], 0.06),
  P(144, 'Articuno', ['Gelo', 'Voador'], 0.05),
  P(145, 'Zapdos', ['Elétrico', 'Voador'], 0.05),
  P(146, 'Moltres', ['Fogo', 'Voador'], 0.05),
  P(147, 'Dratini', ['Dragão'], 0.1),
  P(148, 'Dragonair', ['Dragão'], 0.07),
  P(149, 'Dragonite', ['Dragão', 'Voador'], 0.05),
  P(150, 'Mewtwo', ['Psíquico'], 0.05),
  P(151, 'Mew', ['Psíquico'], 0.05),
  ...EXTRA_POKEDEX_RAW.map((e) =>
    P(
      e.id,
      e.name,
      e.types,
      e.bst >= 580 ? 0.05 : e.bst >= 490 ? 0.07 : e.bst >= 410 ? 0.1 : e.bst >= 330 ? 0.15 : 0.22
    )
  ),
];

export const EXTRA_BST_MAP: Record<number, number> = Object.fromEntries(
  EXTRA_POKEDEX_RAW.map((e) => [e.id, e.bst])
);

export function getPokemonGeneration(id: number): 1 | 2 | 3 {
  if (id <= 151) return 1;
  if (id <= 251) return 2;
  return 3;
}

export const POKEDEX_MAP: Record<number, KantoPokemonInfo> = Object.fromEntries(
  KANTO_POKEDEX.map((p) => [p.id, p])
);

export function getPokemonById(id: number): KantoPokemonInfo {
  return POKEDEX_MAP[id] || KANTO_POKEDEX[0];
}

export const RARITY_META: Record<
  PokemonRarity,
  { color: string; bg: string; order: number; label: string }
> = {
  Comum: { color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.16)', order: 1, label: 'Comum' },
  Incomum: { color: '#4ADE80', bg: 'rgba(34, 197, 94, 0.16)', order: 2, label: 'Incomum' },
  Raro: { color: '#60A5FA', bg: 'rgba(59, 130, 246, 0.18)', order: 3, label: 'Raro' },
  Épico: { color: '#C084FC', bg: 'rgba(168, 85, 247, 0.22)', order: 4, label: 'Épico' },
  Lendário: { color: '#FBBF24', bg: 'rgba(245, 158, 11, 0.24)', order: 5, label: 'Lendário' },
};

const LEGENDARY_IDS = new Set([
  144, 145, 146, 150, 151,
  243, 244, 245, 249, 250, 251,
  377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
]);
const EPIC_IDS = new Set([
  3, 6, 9, 31, 34, 45, 59, 62, 65, 68, 71, 76, 94, 103, 130, 131, 134, 135, 136,
  139, 141, 142, 143, 148, 149,
]);
const RARE_IDS = new Set([
  1, 2, 4, 5, 7, 8, 12, 15, 18, 25, 26, 38, 55, 57, 64, 67, 73, 78, 80, 82, 87,
  89, 91, 93, 99, 101, 105, 106, 107, 110, 112, 113, 115, 121, 122, 123, 124,
  125, 126, 127, 128, 133, 137, 138, 140, 147,
]);

export function getPokemonRarity(pokemonId: number): PokemonRarity {
  if (LEGENDARY_IDS.has(pokemonId)) return 'Lendário';
  if (EPIC_IDS.has(pokemonId)) return 'Épico';
  const bst = EXTRA_BST_MAP[pokemonId];
  if (bst !== undefined) {
    if (bst >= 500) return 'Épico';
    if (bst >= 420) return 'Raro';
    if (bst >= 330) return 'Incomum';
    return 'Comum';
  }
  const info = getPokemonById(pokemonId);
  if (RARE_IDS.has(pokemonId) || info.baseCatchRate <= 0.1) return 'Raro';
  if (info.baseCatchRate <= 0.16) return 'Incomum';
  return 'Comum';
}

const CUSTOM_POWER_MULT: Record<number, number> = {
  129: 0.6, // Magikarp (fraco até evoluir para Gyarados!)
  130: 2.35, // Gyarados
  149: 2.6, // Dragonite (Pseudo-lendário)
  144: 3.1, // Articuno
  145: 3.15, // Zapdos
  146: 3.2, // Moltres
  151: 3.35, // Mew
  150: 3.6, // Mewtwo
};

export function getPokemonPowerMultiplier(pokemonId: number): number {
  if (CUSTOM_POWER_MULT[pokemonId]) return CUSTOM_POWER_MULT[pokemonId];
  const rarity = getPokemonRarity(pokemonId);
  switch (rarity) {
    case 'Lendário':
      return 3.2;
    case 'Épico':
      return 2.25;
    case 'Raro':
      return 1.6;
    case 'Incomum':
      return 1.25;
    case 'Comum':
    default:
      return 1.0;
  }
}

export const STARTERS: Record<
  StarterId,
  {
    label: string;
    typeLabel: string;
    color: string;
    stages: [number, number, number];
  }
> = {
  bulbasaur: {
    label: 'Bulbasaur',
    typeLabel: 'Planta / Veneno',
    color: '#22C55E',
    stages: [1, 2, 3],
  },
  charmander: {
    label: 'Charmander',
    typeLabel: 'Fogo',
    color: '#F97316',
    stages: [4, 5, 6],
  },
  squirtle: {
    label: 'Squirtle',
    typeLabel: 'Água',
    color: '#3B82F6',
    stages: [7, 8, 9],
  },
};

export const REGIONAL_STARTERS: Record<
  Exclude<RegionId, 'kanto'>,
  Array<{ id: number; name: string; typeLabel: string; color: string }>
> = {
  johto: [
    { id: 152, name: 'Chikorita', typeLabel: 'Planta', color: '#22C55E' },
    { id: 155, name: 'Cyndaquil', typeLabel: 'Fogo', color: '#F97316' },
    { id: 158, name: 'Totodile', typeLabel: 'Água', color: '#3B82F6' },
  ],
  hoenn: [
    { id: 252, name: 'Treecko', typeLabel: 'Planta', color: '#22C55E' },
    { id: 255, name: 'Torchic', typeLabel: 'Fogo', color: '#F97316' },
    { id: 258, name: 'Mudkip', typeLabel: 'Água', color: '#3B82F6' },
  ],
};

export function getStarterEvolutionId(starter: StarterId, level: number): number {
  const stages = STARTERS[starter].stages;
  if (level >= 36) return stages[2];
  if (level >= 16) return stages[1];
  return stages[0];
}

export function getXpForNextLevel(level: number): number {
  return Math.floor(70 * Math.pow(1.26, Math.max(0, level - 1)));
}

export interface StoneEvolutionRecipe {
  fromId: number;
  toId: number;
  stoneName: string;
  stoneId: import('../types/game').EvolutionStoneId;
}

export const STONE_EVOLUTIONS: StoneEvolutionRecipe[] = [
  { fromId: 25, toId: 26, stoneName: 'Pedra do Trovão', stoneId: 'thunder-stone' },
  { fromId: 58, toId: 59, stoneName: 'Pedra do Fogo', stoneId: 'fire-stone' },
  { fromId: 37, toId: 38, stoneName: 'Pedra do Fogo', stoneId: 'fire-stone' },
  { fromId: 133, toId: 134, stoneName: 'Pedra da Água', stoneId: 'water-stone' },
  { fromId: 133, toId: 135, stoneName: 'Pedra do Trovão', stoneId: 'thunder-stone' },
  { fromId: 133, toId: 136, stoneName: 'Pedra do Fogo', stoneId: 'fire-stone' },
  { fromId: 44, toId: 45, stoneName: 'Pedra da Folha', stoneId: 'leaf-stone' },
  { fromId: 70, toId: 71, stoneName: 'Pedra da Folha', stoneId: 'leaf-stone' },
  { fromId: 102, toId: 103, stoneName: 'Pedra da Folha', stoneId: 'leaf-stone' },
  { fromId: 61, toId: 62, stoneName: 'Pedra da Água', stoneId: 'water-stone' },
  { fromId: 90, toId: 91, stoneName: 'Pedra da Água', stoneId: 'water-stone' },
  { fromId: 120, toId: 121, stoneName: 'Pedra da Água', stoneId: 'water-stone' },
  { fromId: 35, toId: 36, stoneName: 'Pedra da Lua', stoneId: 'moon-stone' },
  { fromId: 39, toId: 40, stoneName: 'Pedra da Lua', stoneId: 'moon-stone' },
  { fromId: 64, toId: 65, stoneName: 'Cabo Link', stoneId: 'link-cable' },
  { fromId: 67, toId: 68, stoneName: 'Cabo Link', stoneId: 'link-cable' },
  { fromId: 75, toId: 76, stoneName: 'Cabo Link', stoneId: 'link-cable' },
  { fromId: 93, toId: 94, stoneName: 'Cabo Link', stoneId: 'link-cable' },
  { fromId: 123, toId: 212, stoneName: 'Cabo Link', stoneId: 'link-cable' },
  { fromId: 95, toId: 208, stoneName: 'Cabo Link', stoneId: 'link-cable' },
  { fromId: 117, toId: 230, stoneName: 'Cabo Link', stoneId: 'link-cable' },
  { fromId: 271, toId: 272, stoneName: 'Pedra da Água', stoneId: 'water-stone' },
  { fromId: 274, toId: 275, stoneName: 'Pedra da Folha', stoneId: 'leaf-stone' },
];

export const SQUAD_EVOLUTIONS: Record<number, { toId: number; level: number }> = {
  1: { toId: 2, level: 16 },
  2: { toId: 3, level: 32 },
  4: { toId: 5, level: 16 },
  5: { toId: 6, level: 36 },
  7: { toId: 8, level: 16 },
  8: { toId: 9, level: 36 },
  10: { toId: 11, level: 7 },
  11: { toId: 12, level: 10 },
  13: { toId: 14, level: 7 },
  14: { toId: 15, level: 10 },
  16: { toId: 17, level: 18 },
  17: { toId: 18, level: 36 },
  19: { toId: 20, level: 20 },
  21: { toId: 22, level: 20 },
  23: { toId: 24, level: 22 },
  27: { toId: 28, level: 22 },
  29: { toId: 30, level: 16 },
  32: { toId: 33, level: 16 },
  41: { toId: 42, level: 22 },
  43: { toId: 44, level: 21 },
  46: { toId: 47, level: 24 },
  48: { toId: 49, level: 31 },
  50: { toId: 51, level: 26 },
  52: { toId: 53, level: 28 },
  54: { toId: 55, level: 33 },
  56: { toId: 57, level: 28 },
  60: { toId: 61, level: 25 },
  63: { toId: 64, level: 16 },
  66: { toId: 67, level: 28 },
  69: { toId: 70, level: 21 },
  72: { toId: 73, level: 30 },
  74: { toId: 75, level: 25 },
  77: { toId: 78, level: 40 },
  79: { toId: 80, level: 37 },
  81: { toId: 82, level: 30 },
  84: { toId: 85, level: 31 },
  86: { toId: 87, level: 34 },
  88: { toId: 89, level: 38 },
  92: { toId: 93, level: 25 },
  96: { toId: 97, level: 26 },
  98: { toId: 99, level: 28 },
  100: { toId: 101, level: 30 },
  104: { toId: 105, level: 28 },
  109: { toId: 110, level: 35 },
  111: { toId: 112, level: 42 },
  116: { toId: 117, level: 32 },
  118: { toId: 119, level: 33 },
  129: { toId: 130, level: 20 },
  138: { toId: 139, level: 40 },
  140: { toId: 141, level: 40 },
  147: { toId: 148, level: 30 },
  148: { toId: 149, level: 55 },
  // Johto (Gen 2)
  152: { toId: 153, level: 16 },
  153: { toId: 154, level: 32 },
  155: { toId: 156, level: 14 },
  156: { toId: 157, level: 36 },
  158: { toId: 159, level: 18 },
  159: { toId: 160, level: 30 },
  161: { toId: 162, level: 15 },
  163: { toId: 164, level: 20 },
  165: { toId: 166, level: 18 },
  167: { toId: 168, level: 22 },
  179: { toId: 180, level: 15 },
  180: { toId: 181, level: 30 },
  183: { toId: 184, level: 18 },
  194: { toId: 195, level: 20 },
  228: { toId: 229, level: 24 },
  246: { toId: 247, level: 30 },
  247: { toId: 248, level: 55 },
  // Hoenn (Gen 3)
  252: { toId: 253, level: 16 },
  253: { toId: 254, level: 36 },
  255: { toId: 256, level: 16 },
  256: { toId: 257, level: 36 },
  258: { toId: 259, level: 16 },
  259: { toId: 260, level: 36 },
  261: { toId: 262, level: 18 },
  263: { toId: 264, level: 20 },
  270: { toId: 271, level: 14 },
  273: { toId: 274, level: 14 },
  276: { toId: 277, level: 22 },
  280: { toId: 281, level: 20 },
  281: { toId: 282, level: 30 },
  285: { toId: 286, level: 23 },
  287: { toId: 288, level: 18 },
  288: { toId: 289, level: 36 },
  304: { toId: 305, level: 32 },
  305: { toId: 306, level: 42 },
  328: { toId: 329, level: 35 },
  329: { toId: 330, level: 45 },
  363: { toId: 364, level: 32 },
  364: { toId: 365, level: 44 },
  371: { toId: 372, level: 30 },
  372: { toId: 373, level: 50 },
  374: { toId: 375, level: 20 },
  375: { toId: 376, level: 45 },
};
