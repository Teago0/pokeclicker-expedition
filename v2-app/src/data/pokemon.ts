/**
 * Snapshot de dados de Kanto — 151 espécies.
 * GERADO por scripts/generate-kanto-snapshot.mjs em 2026-12-15 a partir do
 * clone de referência do jogo atual (autorizado pelo Thiago); não editar à
 * mão — regenere. Runtime não chama PokéAPI. Tipagem no padrão da Gen I
 * (ex.: Clefairy Normal), como no jogo de referência.
 */

export type PokemonType =
  | 'Normal' | 'Fogo' | 'Água' | 'Planta' | 'Elétrico' | 'Gelo' | 'Lutador'
  | 'Veneno' | 'Terra' | 'Voador' | 'Psíquico' | 'Inseto' | 'Pedra'
  | 'Fantasma' | 'Dragão' | 'Sombrio' | 'Aço' | 'Fada';

export type Evolution =
  | { kind: 'level'; toId: number; level: number }
  | { kind: 'item'; toId: number; itemId: string };

export interface Species {
  id: number;
  name: string;
  types: readonly PokemonType[];
  /** Poder relativo → DPS do time e dano de clique do parceiro derivam daqui. */
  power: number;
  /** Chance base de captura ao derrotar (antes do bônus da bola). */
  captureChance: number;
  legendary?: boolean;
  evolution?: Evolution;
}

export const DATA_SNAPSHOT = { source: 'clone-referencia-kanto', generatedAt: '2026-12-15' } as const;

export const SPECIES: readonly Species[] = [
  { id: 1, name: 'Bulbasaur', types: ['Planta', 'Veneno'], power: 10, captureChance: 0.1, evolution: { kind: 'level', toId: 2, level: 16 } },
  { id: 2, name: 'Ivysaur', types: ['Planta', 'Veneno'], power: 28, captureChance: 0.08, evolution: { kind: 'level', toId: 3, level: 32 } },
  { id: 3, name: 'Venusaur', types: ['Planta', 'Veneno'], power: 44, captureChance: 0.05 },
  { id: 4, name: 'Charmander', types: ['Fogo'], power: 10, captureChance: 0.1, evolution: { kind: 'level', toId: 5, level: 16 } },
  { id: 5, name: 'Charmeleon', types: ['Fogo'], power: 28, captureChance: 0.08, evolution: { kind: 'level', toId: 6, level: 36 } },
  { id: 6, name: 'Charizard', types: ['Fogo', 'Voador'], power: 44, captureChance: 0.05 },
  { id: 7, name: 'Squirtle', types: ['Água'], power: 10, captureChance: 0.1, evolution: { kind: 'level', toId: 8, level: 16 } },
  { id: 8, name: 'Wartortle', types: ['Água'], power: 28, captureChance: 0.08, evolution: { kind: 'level', toId: 9, level: 36 } },
  { id: 9, name: 'Blastoise', types: ['Água'], power: 44, captureChance: 0.05 },
  { id: 10, name: 'Caterpie', types: ['Inseto'], power: 9, captureChance: 0.25, evolution: { kind: 'level', toId: 11, level: 7 } },
  { id: 11, name: 'Metapod', types: ['Inseto'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 12, level: 10 } },
  { id: 12, name: 'Butterfree', types: ['Inseto', 'Voador'], power: 18, captureChance: 0.12 },
  { id: 13, name: 'Weedle', types: ['Inseto', 'Veneno'], power: 9, captureChance: 0.25, evolution: { kind: 'level', toId: 14, level: 7 } },
  { id: 14, name: 'Kakuna', types: ['Inseto', 'Veneno'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 15, level: 10 } },
  { id: 15, name: 'Beedrill', types: ['Inseto', 'Veneno'], power: 18, captureChance: 0.12 },
  { id: 16, name: 'Pidgey', types: ['Normal', 'Voador'], power: 9, captureChance: 0.25, evolution: { kind: 'level', toId: 17, level: 18 } },
  { id: 17, name: 'Pidgeotto', types: ['Normal', 'Voador'], power: 15, captureChance: 0.15, evolution: { kind: 'level', toId: 18, level: 36 } },
  { id: 18, name: 'Pidgeot', types: ['Normal', 'Voador'], power: 28, captureChance: 0.08 },
  { id: 19, name: 'Rattata', types: ['Normal'], power: 9, captureChance: 0.25, evolution: { kind: 'level', toId: 20, level: 20 } },
  { id: 20, name: 'Raticate', types: ['Normal'], power: 14, captureChance: 0.16 },
  { id: 21, name: 'Spearow', types: ['Normal', 'Voador'], power: 10, captureChance: 0.23, evolution: { kind: 'level', toId: 22, level: 20 } },
  { id: 22, name: 'Fearow', types: ['Normal', 'Voador'], power: 18, captureChance: 0.12 },
  { id: 23, name: 'Ekans', types: ['Veneno'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 24, level: 22 } },
  { id: 24, name: 'Arbok', types: ['Veneno'], power: 18, captureChance: 0.12 },
  { id: 25, name: 'Pikachu', types: ['Elétrico'], power: 15, captureChance: 0.15, evolution: { kind: 'item', toId: 26, itemId: 'thunder-stone' } },
  { id: 26, name: 'Raichu', types: ['Elétrico'], power: 28, captureChance: 0.08 },
  { id: 27, name: 'Sandshrew', types: ['Terra'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 28, level: 22 } },
  { id: 28, name: 'Sandslash', types: ['Terra'], power: 18, captureChance: 0.12 },
  { id: 29, name: 'Nidoran♀', types: ['Veneno'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 30, level: 16 } },
  { id: 30, name: 'Nidorina', types: ['Veneno'], power: 16, captureChance: 0.14, evolution: { kind: 'item', toId: 31, itemId: 'moon-stone' } },
  { id: 31, name: 'Nidoqueen', types: ['Veneno', 'Terra'], power: 31, captureChance: 0.07 },
  { id: 32, name: 'Nidoran♂', types: ['Veneno'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 33, level: 16 } },
  { id: 33, name: 'Nidorino', types: ['Veneno'], power: 16, captureChance: 0.14, evolution: { kind: 'item', toId: 34, itemId: 'moon-stone' } },
  { id: 34, name: 'Nidoking', types: ['Veneno', 'Terra'], power: 31, captureChance: 0.07 },
  { id: 35, name: 'Clefairy', types: ['Normal'], power: 15, captureChance: 0.15, evolution: { kind: 'item', toId: 36, itemId: 'moon-stone' } },
  { id: 36, name: 'Clefable', types: ['Normal'], power: 28, captureChance: 0.08 },
  { id: 37, name: 'Vulpix', types: ['Fogo'], power: 12, captureChance: 0.18, evolution: { kind: 'item', toId: 38, itemId: 'fire-stone' } },
  { id: 38, name: 'Ninetales', types: ['Fogo'], power: 24, captureChance: 0.09 },
  { id: 39, name: 'Jigglypuff', types: ['Normal'], power: 11, captureChance: 0.2, evolution: { kind: 'item', toId: 40, itemId: 'moon-stone' } },
  { id: 40, name: 'Wigglytuff', types: ['Normal'], power: 24, captureChance: 0.09 },
  { id: 41, name: 'Zubat', types: ['Veneno', 'Voador'], power: 9, captureChance: 0.24, evolution: { kind: 'level', toId: 42, level: 22 } },
  { id: 42, name: 'Golbat', types: ['Veneno', 'Voador'], power: 18, captureChance: 0.12 },
  { id: 43, name: 'Oddish', types: ['Planta', 'Veneno'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 44, level: 21 } },
  { id: 44, name: 'Gloom', types: ['Planta', 'Veneno'], power: 16, captureChance: 0.14, evolution: { kind: 'item', toId: 45, itemId: 'leaf-stone' } },
  { id: 45, name: 'Vileplume', types: ['Planta', 'Veneno'], power: 28, captureChance: 0.08 },
  { id: 46, name: 'Paras', types: ['Inseto', 'Planta'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 47, level: 24 } },
  { id: 47, name: 'Parasect', types: ['Inseto', 'Planta'], power: 18, captureChance: 0.12 },
  { id: 48, name: 'Venonat', types: ['Inseto', 'Veneno'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 49, level: 31 } },
  { id: 49, name: 'Venomoth', types: ['Inseto', 'Veneno'], power: 22, captureChance: 0.1 },
  { id: 50, name: 'Diglett', types: ['Terra'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 51, level: 26 } },
  { id: 51, name: 'Dugtrio', types: ['Terra'], power: 22, captureChance: 0.1 },
  { id: 52, name: 'Meowth', types: ['Normal'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 53, level: 28 } },
  { id: 53, name: 'Persian', types: ['Normal'], power: 18, captureChance: 0.12 },
  { id: 54, name: 'Psyduck', types: ['Água'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 55, level: 33 } },
  { id: 55, name: 'Golduck', types: ['Água'], power: 22, captureChance: 0.1 },
  { id: 56, name: 'Mankey', types: ['Lutador'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 57, level: 28 } },
  { id: 57, name: 'Primeape', types: ['Lutador'], power: 22, captureChance: 0.1 },
  { id: 58, name: 'Growlithe', types: ['Fogo'], power: 14, captureChance: 0.16, evolution: { kind: 'item', toId: 59, itemId: 'fire-stone' } },
  { id: 59, name: 'Arcanine', types: ['Fogo'], power: 28, captureChance: 0.08 },
  { id: 60, name: 'Poliwag', types: ['Água'], power: 9, captureChance: 0.24, evolution: { kind: 'level', toId: 61, level: 25 } },
  { id: 61, name: 'Poliwhirl', types: ['Água'], power: 16, captureChance: 0.14, evolution: { kind: 'item', toId: 62, itemId: 'water-stone' } },
  { id: 62, name: 'Poliwrath', types: ['Água', 'Lutador'], power: 28, captureChance: 0.08 },
  { id: 63, name: 'Abra', types: ['Psíquico'], power: 16, captureChance: 0.14, evolution: { kind: 'level', toId: 64, level: 16 } },
  { id: 64, name: 'Kadabra', types: ['Psíquico'], power: 24, captureChance: 0.09, evolution: { kind: 'item', toId: 65, itemId: 'link-cable' } },
  { id: 65, name: 'Alakazam', types: ['Psíquico'], power: 37, captureChance: 0.06 },
  { id: 66, name: 'Machop', types: ['Lutador'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 67, level: 28 } },
  { id: 67, name: 'Machoke', types: ['Lutador'], power: 16, captureChance: 0.14, evolution: { kind: 'item', toId: 68, itemId: 'link-cable' } },
  { id: 68, name: 'Machamp', types: ['Lutador'], power: 28, captureChance: 0.08 },
  { id: 69, name: 'Bellsprout', types: ['Planta', 'Veneno'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 70, level: 21 } },
  { id: 70, name: 'Weepinbell', types: ['Planta', 'Veneno'], power: 16, captureChance: 0.14, evolution: { kind: 'item', toId: 71, itemId: 'leaf-stone' } },
  { id: 71, name: 'Victreebel', types: ['Planta', 'Veneno'], power: 28, captureChance: 0.08 },
  { id: 72, name: 'Tentacool', types: ['Água', 'Veneno'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 73, level: 30 } },
  { id: 73, name: 'Tentacruel', types: ['Água', 'Veneno'], power: 22, captureChance: 0.1 },
  { id: 74, name: 'Geodude', types: ['Pedra', 'Terra'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 75, level: 25 } },
  { id: 75, name: 'Graveler', types: ['Pedra', 'Terra'], power: 16, captureChance: 0.14, evolution: { kind: 'item', toId: 76, itemId: 'link-cable' } },
  { id: 76, name: 'Golem', types: ['Pedra', 'Terra'], power: 28, captureChance: 0.08 },
  { id: 77, name: 'Ponyta', types: ['Fogo'], power: 12, captureChance: 0.18, evolution: { kind: 'level', toId: 78, level: 40 } },
  { id: 78, name: 'Rapidash', types: ['Fogo'], power: 24, captureChance: 0.09 },
  { id: 79, name: 'Slowpoke', types: ['Água', 'Psíquico'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 80, level: 37 } },
  { id: 80, name: 'Slowbro', types: ['Água', 'Psíquico'], power: 22, captureChance: 0.1 },
  { id: 81, name: 'Magnemite', types: ['Elétrico'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 82, level: 30 } },
  { id: 82, name: 'Magneton', types: ['Elétrico'], power: 22, captureChance: 0.1 },
  { id: 83, name: 'Farfetch’d', types: ['Normal', 'Voador'], power: 18, captureChance: 0.12 },
  { id: 84, name: 'Doduo', types: ['Normal', 'Voador'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 85, level: 31 } },
  { id: 85, name: 'Dodrio', types: ['Normal', 'Voador'], power: 22, captureChance: 0.1 },
  { id: 86, name: 'Seel', types: ['Água'], power: 12, captureChance: 0.18, evolution: { kind: 'level', toId: 87, level: 34 } },
  { id: 87, name: 'Dewgong', types: ['Água', 'Gelo'], power: 24, captureChance: 0.09 },
  { id: 88, name: 'Grimer', types: ['Veneno'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 89, level: 38 } },
  { id: 89, name: 'Muk', types: ['Veneno'], power: 22, captureChance: 0.1 },
  { id: 90, name: 'Shellder', types: ['Água'], power: 11, captureChance: 0.2, evolution: { kind: 'item', toId: 91, itemId: 'water-stone' } },
  { id: 91, name: 'Cloyster', types: ['Água', 'Gelo'], power: 24, captureChance: 0.09 },
  { id: 92, name: 'Gastly', types: ['Fantasma', 'Veneno'], power: 12, captureChance: 0.18, evolution: { kind: 'level', toId: 93, level: 25 } },
  { id: 93, name: 'Haunter', types: ['Fantasma', 'Veneno'], power: 18, captureChance: 0.12, evolution: { kind: 'item', toId: 94, itemId: 'link-cable' } },
  { id: 94, name: 'Gengar', types: ['Fantasma', 'Veneno'], power: 31, captureChance: 0.07 },
  { id: 95, name: 'Onix', types: ['Pedra', 'Terra'], power: 22, captureChance: 0.1, evolution: { kind: 'item', toId: 208, itemId: 'metal-coat' } },
  { id: 96, name: 'Drowzee', types: ['Psíquico'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 97, level: 26 } },
  { id: 97, name: 'Hypno', types: ['Psíquico'], power: 22, captureChance: 0.1 },
  { id: 98, name: 'Krabby', types: ['Água'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 99, level: 28 } },
  { id: 99, name: 'Kingler', types: ['Água'], power: 22, captureChance: 0.1 },
  { id: 100, name: 'Voltorb', types: ['Elétrico'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 101, level: 30 } },
  { id: 101, name: 'Electrode', types: ['Elétrico'], power: 22, captureChance: 0.1 },
  { id: 102, name: 'Exeggcute', types: ['Planta', 'Psíquico'], power: 14, captureChance: 0.16, evolution: { kind: 'item', toId: 103, itemId: 'leaf-stone' } },
  { id: 103, name: 'Exeggutor', types: ['Planta', 'Psíquico'], power: 28, captureChance: 0.08 },
  { id: 104, name: 'Cubone', types: ['Terra'], power: 12, captureChance: 0.18, evolution: { kind: 'level', toId: 105, level: 28 } },
  { id: 105, name: 'Marowak', types: ['Terra'], power: 24, captureChance: 0.09 },
  { id: 106, name: 'Hitmonlee', types: ['Lutador'], power: 28, captureChance: 0.08 },
  { id: 107, name: 'Hitmonchan', types: ['Lutador'], power: 28, captureChance: 0.08 },
  { id: 108, name: 'Lickitung', types: ['Normal'], power: 22, captureChance: 0.1 },
  { id: 109, name: 'Koffing', types: ['Veneno'], power: 11, captureChance: 0.2, evolution: { kind: 'level', toId: 110, level: 35 } },
  { id: 110, name: 'Weezing', types: ['Veneno'], power: 22, captureChance: 0.1 },
  { id: 111, name: 'Rhyhorn', types: ['Terra', 'Pedra'], power: 15, captureChance: 0.15, evolution: { kind: 'level', toId: 112, level: 42 } },
  { id: 112, name: 'Rhydon', types: ['Terra', 'Pedra'], power: 28, captureChance: 0.08 },
  { id: 113, name: 'Chansey', types: ['Normal'], power: 18, captureChance: 0.07 },
  { id: 114, name: 'Tangela', types: ['Planta'], power: 18, captureChance: 0.12 },
  { id: 115, name: 'Kangaskhan', types: ['Normal'], power: 28, captureChance: 0.08 },
  { id: 116, name: 'Horsea', types: ['Água'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 117, level: 32 } },
  { id: 117, name: 'Seadra', types: ['Água'], power: 22, captureChance: 0.1 },
  { id: 118, name: 'Goldeen', types: ['Água'], power: 10, captureChance: 0.22, evolution: { kind: 'level', toId: 119, level: 33 } },
  { id: 119, name: 'Seaking', types: ['Água'], power: 22, captureChance: 0.1 },
  { id: 120, name: 'Staryu', types: ['Água'], power: 12, captureChance: 0.18, evolution: { kind: 'item', toId: 121, itemId: 'water-stone' } },
  { id: 121, name: 'Starmie', types: ['Água', 'Psíquico'], power: 24, captureChance: 0.09 },
  { id: 122, name: 'Mr. Mime', types: ['Psíquico'], power: 24, captureChance: 0.09 },
  { id: 123, name: 'Scyther', types: ['Inseto', 'Voador'], power: 28, captureChance: 0.08, evolution: { kind: 'item', toId: 212, itemId: 'metal-coat' } },
  { id: 124, name: 'Jynx', types: ['Gelo', 'Psíquico'], power: 24, captureChance: 0.09 },
  { id: 125, name: 'Electabuzz', types: ['Elétrico'], power: 24, captureChance: 0.09 },
  { id: 126, name: 'Magmar', types: ['Fogo'], power: 24, captureChance: 0.09 },
  { id: 127, name: 'Pinsir', types: ['Inseto'], power: 28, captureChance: 0.08 },
  { id: 128, name: 'Tauros', types: ['Normal'], power: 28, captureChance: 0.08 },
  { id: 129, name: 'Magikarp', types: ['Água'], power: 2, captureChance: 0.25, evolution: { kind: 'level', toId: 130, level: 20 } },
  { id: 130, name: 'Gyarados', types: ['Água', 'Voador'], power: 31, captureChance: 0.07 },
  { id: 131, name: 'Lapras', types: ['Água', 'Gelo'], power: 31, captureChance: 0.07 },
  { id: 132, name: 'Ditto', types: ['Normal'], power: 14, captureChance: 0.12 },
  { id: 133, name: 'Eevee', types: ['Normal'], power: 22, captureChance: 0.1, evolution: { kind: 'item', toId: 136, itemId: 'fire-stone' } },
  { id: 134, name: 'Vaporeon', types: ['Água'], power: 31, captureChance: 0.07 },
  { id: 135, name: 'Jolteon', types: ['Elétrico'], power: 31, captureChance: 0.07 },
  { id: 136, name: 'Flareon', types: ['Fogo'], power: 31, captureChance: 0.07 },
  { id: 137, name: 'Porygon', types: ['Normal'], power: 24, captureChance: 0.09 },
  { id: 138, name: 'Omanyte', types: ['Pedra', 'Água'], power: 24, captureChance: 0.09, evolution: { kind: 'level', toId: 139, level: 40 } },
  { id: 139, name: 'Omastar', types: ['Pedra', 'Água'], power: 37, captureChance: 0.06 },
  { id: 140, name: 'Kabuto', types: ['Pedra', 'Água'], power: 24, captureChance: 0.09, evolution: { kind: 'level', toId: 141, level: 40 } },
  { id: 141, name: 'Kabutops', types: ['Pedra', 'Água'], power: 37, captureChance: 0.06 },
  { id: 142, name: 'Aerodactyl', types: ['Pedra', 'Voador'], power: 37, captureChance: 0.06 },
  { id: 143, name: 'Snorlax', types: ['Normal'], power: 38, captureChance: 0.06 },
  { id: 144, name: 'Articuno', types: ['Gelo', 'Voador'], power: 44, captureChance: 0.05, legendary: true },
  { id: 145, name: 'Zapdos', types: ['Elétrico', 'Voador'], power: 44, captureChance: 0.05, legendary: true },
  { id: 146, name: 'Moltres', types: ['Fogo', 'Voador'], power: 44, captureChance: 0.05, legendary: true },
  { id: 147, name: 'Dratini', types: ['Dragão'], power: 22, captureChance: 0.1, evolution: { kind: 'level', toId: 148, level: 30 } },
  { id: 148, name: 'Dragonair', types: ['Dragão'], power: 31, captureChance: 0.07, evolution: { kind: 'level', toId: 149, level: 55 } },
  { id: 149, name: 'Dragonite', types: ['Dragão', 'Voador'], power: 46, captureChance: 0.05 },
  { id: 150, name: 'Mewtwo', types: ['Psíquico'], power: 52, captureChance: 0.05, legendary: true },
  { id: 151, name: 'Mew', types: ['Psíquico'], power: 48, captureChance: 0.05, legendary: true },
  // Linhas de Kanto com evolução posterior (gate Fase 3): Metal Coat resolve sem troca.
  { id: 208, name: 'Steelix', types: ['Aço', 'Terra'], power: 37, captureChance: 0.06 },
  { id: 212, name: 'Scizor', types: ['Inseto', 'Aço'], power: 37, captureChance: 0.06 },
];

export const STARTER_IDS = [1, 4, 7] as const;

const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));

export function speciesById(id: number): Species {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Espécie desconhecida no snapshot: ${id}`);
  return found;
}

/** Formas-base capturáveis em ovo: não são evolução de ninguém, nem lendárias. */
const EVOLUTION_TARGETS = new Set(
  SPECIES.flatMap((s) => (s.evolution ? [s.evolution.toId] : [])),
);
export const EGG_POOL: readonly number[] = SPECIES.filter(
  (s) => !s.legendary && !EVOLUTION_TARGETS.has(s.id),
).map((s) => s.id);

/** Vantagem de tipo (tabela clássica): super-efetivo e pouco efetivo. */
const SUPER_EFFECTIVE: Record<PokemonType, readonly PokemonType[]> = {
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

const NOT_VERY_EFFECTIVE: Record<PokemonType, readonly PokemonType[]> = {
  Normal: ['Pedra', 'Aço'],
  Fogo: ['Fogo', 'Água', 'Pedra', 'Dragão'],
  Água: ['Água', 'Planta', 'Dragão'],
  Planta: ['Fogo', 'Planta', 'Veneno', 'Voador', 'Inseto', 'Dragão', 'Aço'],
  Elétrico: ['Planta', 'Elétrico', 'Dragão'],
  Gelo: ['Fogo', 'Água', 'Gelo', 'Aço'],
  Lutador: ['Veneno', 'Voador', 'Psíquico', 'Inseto', 'Fada'],
  Veneno: ['Veneno', 'Terra', 'Pedra', 'Fantasma'],
  Terra: ['Planta', 'Inseto'],
  Voador: ['Elétrico', 'Pedra', 'Aço'],
  Psíquico: ['Psíquico', 'Aço'],
  Inseto: ['Fogo', 'Lutador', 'Veneno', 'Voador', 'Fantasma', 'Aço', 'Fada'],
  Pedra: ['Lutador', 'Terra', 'Aço'],
  Fantasma: ['Sombrio'],
  Dragão: ['Aço'],
  Sombrio: ['Lutador', 'Sombrio', 'Fada'],
  Aço: ['Fogo', 'Água', 'Elétrico', 'Aço'],
  Fada: ['Fogo', 'Veneno', 'Aço'],
};

export type TypeMatchup = 'super' | 'neutral' | 'weak';

/** Como os tipos do atacante se saem contra os do defensor (melhor caso). */
export function typeMatchup(
  attackerTypes: readonly PokemonType[],
  defenderTypes: readonly PokemonType[],
): TypeMatchup {
  let weak = false;
  for (const atk of attackerTypes) {
    if (defenderTypes.some((def) => SUPER_EFFECTIVE[atk].includes(def))) return 'super';
    if (defenderTypes.every((def) => NOT_VERY_EFFECTIVE[atk].includes(def))) weak = true;
  }
  return weak ? 'weak' : 'neutral';
}

export const TYPE_COLORS: Record<PokemonType, string> = {
  Normal: '#A8A77A', Fogo: '#EE8130', Água: '#6390F0', Planta: '#7AC74C',
  Elétrico: '#F7D02C', Gelo: '#96D9D6', Lutador: '#C22E28', Veneno: '#A33EA1',
  Terra: '#E2BF65', Voador: '#A98FF3', Psíquico: '#F95587', Inseto: '#A6B91A',
  Pedra: '#B6A136', Fantasma: '#735797', Dragão: '#6F35FC', Sombrio: '#705746',
  Aço: '#B7B7CE', Fada: '#D685AD',
};
