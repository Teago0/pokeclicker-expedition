import type {
  BerryId,
  ElementShardId,
  EvolutionStoneId,
  HeldItemId,
  MegaStoneDef,
  PokemonType,
} from '../types/game';
import { SQUAD_EVOLUTIONS, STONE_EVOLUTIONS } from './kantoPokedex';

export interface StoneDef {
  id: EvolutionStoneId;
  name: string;
  itemSlug: string;
  color: string;
  qpCost: number;
}

export const EVOLUTION_STONES: StoneDef[] = [
  { id: 'fire-stone', name: 'Pedra do Fogo', itemSlug: 'fire-stone', color: '#F97316', qpCost: 40 },
  { id: 'water-stone', name: 'Pedra da Água', itemSlug: 'water-stone', color: '#38BDF8', qpCost: 40 },
  { id: 'thunder-stone', name: 'Pedra do Trovão', itemSlug: 'thunder-stone', color: '#FACC15', qpCost: 40 },
  { id: 'leaf-stone', name: 'Pedra da Folha', itemSlug: 'leaf-stone', color: '#22C55E', qpCost: 40 },
  { id: 'moon-stone', name: 'Pedra da Lua', itemSlug: 'moon-stone', color: '#A855F7', qpCost: 50 },
  { id: 'link-cable', name: 'Cabo Link', itemSlug: 'linking-cord', color: '#EC4899', qpCost: 65 },
];

export interface ShardDef {
  id: ElementShardId;
  name: string;
  color: string;
  itemSlug: string;
}

export const ELEMENT_SHARDS: ShardDef[] = [
  { id: 'fogo', name: 'Frag. Fogo', color: '#EF4444', itemSlug: 'red-shard' },
  { id: 'agua', name: 'Frag. Água', color: '#3B82F6', itemSlug: 'blue-shard' },
  { id: 'planta', name: 'Frag. Planta', color: '#22C55E', itemSlug: 'green-shard' },
  { id: 'eletrico', name: 'Frag. Elétrico', color: '#FACC15', itemSlug: 'yellow-shard' },
  { id: 'psiquico', name: 'Frag. Psíquico', color: '#EC4899', itemSlug: 'heart-scale' },
  { id: 'pedra', name: 'Frag. Rocha', color: '#A87C4F', itemSlug: 'hard-stone' },
];

export function mapTypeToShard(type: PokemonType): ElementShardId {
  switch (type) {
    case 'Fogo':
      return 'fogo';
    case 'Água':
    case 'Gelo':
      return 'agua';
    case 'Planta':
    case 'Inseto':
    case 'Veneno':
      return 'planta';
    case 'Elétrico':
      return 'eletrico';
    case 'Psíquico':
    case 'Fantasma':
    case 'Dragão':
      return 'psiquico';
    default:
      return 'pedra';
  }
}

export interface CraftRecipe {
  itemId: HeldItemId;
  name: string;
  shardId: ElementShardId;
  shardCost: number;
  moneyCost: number;
  description: string;
}

export const CRAFTING_RECIPES: CraftRecipe[] = [
  {
    itemId: 'charcoal',
    name: 'Carvão (Charcoal)',
    shardId: 'fogo',
    shardCost: 12,
    moneyCost: 5000,
    description: '+35% DPS para Pokémon de Fogo.',
  },
  {
    itemId: 'mystic-water',
    name: 'Água Mística',
    shardId: 'agua',
    shardCost: 12,
    moneyCost: 5000,
    description: '+35% DPS para Pokémon de Água.',
  },
  {
    itemId: 'magnet',
    name: 'Ímã (Magnet)',
    shardId: 'eletrico',
    shardCost: 12,
    moneyCost: 5000,
    description: '+35% DPS para Pokémon Elétricos.',
  },
  {
    itemId: 'lucky-egg',
    name: 'Ovo da Sorte',
    shardId: 'planta',
    shardCost: 18,
    moneyCost: 15000,
    description: '+50% XP para o Pokémon equipado.',
  },
  {
    itemId: 'amulet-coin',
    name: 'Moeda Amuleto',
    shardId: 'pedra',
    shardCost: 20,
    moneyCost: 25000,
    description: '+25% Pokédollars (₽) nos abates.',
  },
  {
    itemId: 'choice-band',
    name: 'Faixa de Escolha',
    shardId: 'psiquico',
    shardCost: 25,
    moneyCost: 45000,
    description: '+50% DPS bruto para qualquer Pokémon.',
  },
];

export interface BerryDef {
  id: BerryId;
  name: string;
  itemSlug: string;
  growSeconds: number;
  seedCost: number;
  auraLabel: string;
  auraDesc: string;
  color: string;
}

export const BERRIES: Record<BerryId, BerryDef> = {
  oran: {
    id: 'oran',
    name: 'Oran Berry',
    itemSlug: 'oran-berry',
    growSeconds: 60,
    seedCost: 400,
    auraLabel: '+12% DPS',
    auraDesc: 'Enquanto madura no canteiro, aumenta o DPS global em +12%.',
    color: '#38BDF8',
  },
  sitrus: {
    id: 'sitrus',
    name: 'Sitrus Berry',
    itemSlug: 'sitrus-berry',
    growSeconds: 90,
    seedCost: 900,
    auraLabel: '+15% ₽',
    auraDesc: 'Enquanto madura, aumenta os Pokédollars (₽) em +15%.',
    color: '#FACC15',
  },
  razz: {
    id: 'razz',
    name: 'Razz Berry',
    itemSlug: 'razz-berry',
    growSeconds: 120,
    seedCost: 1500,
    auraLabel: '+12% Captura',
    auraDesc: 'Enquanto madura, aumenta a taxa de captura em +12%.',
    color: '#F43F5E',
  },
  leppa: {
    id: 'leppa',
    name: 'Leppa Berry',
    itemSlug: 'leppa-berry',
    growSeconds: 150,
    seedCost: 2200,
    auraLabel: '+20% Recarga Skills',
    auraDesc: 'Enquanto madura, acelera a recarga de X-Attack, Ultra Tática e Pay Day.',
    color: '#FB923C',
  },
  lum: {
    id: 'lum',
    name: 'Lum Berry',
    itemSlug: 'lum-berry',
    growSeconds: 210,
    seedCost: 4000,
    auraLabel: '+25% Vel. Ovos',
    auraDesc: 'Enquanto madura, acelera o progresso de incubação dos ovos em +25%.',
    color: '#4ADE80',
  },
  starf: {
    id: 'starf',
    name: 'Starf Berry',
    itemSlug: 'starf-berry',
    growSeconds: 300,
    seedCost: 8500,
    auraLabel: '+45% Chance Shiny',
    auraDesc: 'Fruta raríssima! Aumenta a chance de Shiny em +45% enquanto madura.',
    color: '#C084FC',
  },
};

export interface ExpeditionMissionDef {
  id: string;
  name: string;
  durationSeconds: number;
  rewardText: string;
  minPokedex: number;
  icon: string;
}

export const EXPEDITION_MISSIONS: ExpeditionMissionDef[] = [
  {
    id: 'exp-diglett',
    name: 'Explorar Caverna Diglett',
    durationSeconds: 180,
    rewardText: 'Fragmentos de Rocha + 12 QP + chance de Pedra',
    minPokedex: 3,
    icon: '🕳️',
  },
  {
    id: 'exp-seafoam',
    name: 'Patrulhar Ilhas Seafoam',
    durationSeconds: 480,
    rewardText: 'Fragmentos de Água + 28 QP + Ovo Raro',
    minPokedex: 10,
    icon: '🌊',
  },
  {
    id: 'exp-mansion',
    name: 'Investigar Mansão Pokémon',
    durationSeconds: 900,
    rewardText: 'Fragmentos Raros + 55 QP + Pedra Evolutiva garantida',
    minPokedex: 20,
    icon: '🏚️',
  },
];

export interface GymFieldEffect {
  name: string;
  description: string;
  kind: 'rock_skin' | 'rain_heal' | 'electric_para' | 'solar_regen' | 'toxic_mist' | 'psychic_wall' | 'heat_burn' | 'sandstorm' | 'champion_aura';
  color: string;
  icon: string;
}

export const GYM_FIELD_EFFECTS: Record<string, GymFieldEffect> = {
  'pewter-gym': {
    name: 'Pele de Rocha',
    description: 'Reduz dano de clique normal em 20%, mas toma +80% de dano de Água/Planta!',
    kind: 'rock_skin',
    color: '#A87C4F',
    icon: '🪨',
  },
  'cerulean-gym': {
    name: 'Chuva Torrencial',
    description: 'Regenera 1% do HP máximo a cada 3 segundos se o DPS for baixo.',
    kind: 'rain_heal',
    color: '#38BDF8',
    icon: '🌧️',
  },
  'vermilion-gym': {
    name: 'Campo Eletromagnético',
    description: 'Paralisa 1 slot aleatório do seu Time Ativo por 3s periodicamente.',
    kind: 'electric_para',
    color: '#FACC15',
    icon: '⚡',
  },
  'celadon-gym': {
    name: 'Síntese Solar',
    description: 'Luz intensa regenera HP leve e fortalece golpes de Fogo (+25% dano)!',
    kind: 'solar_regen',
    color: '#22C55E',
    icon: '☀️',
  },
  'fuchsia-gym': {
    name: 'Névoa Tóxica',
    description: 'Névoa espessa reduz velocidade de combo em 25%.',
    kind: 'toxic_mist',
    color: '#A855F7',
    icon: '☠️',
  },
  'saffron-gym': {
    name: 'Barreira Psíquica',
    description: 'Escudo mental reduz dano passivo de DPS em 20%; cliques críticos rompem!',
    kind: 'psychic_wall',
    color: '#EC4899',
    icon: '🔮',
  },
  'cinnabar-gym': {
    name: 'Calor Intenso',
    description: 'O vulcão acelera habilidades e reduz dano de Gelo/Planta.',
    kind: 'heat_burn',
    color: '#EF4444',
    icon: '🌋',
  },
  'viridian-gym': {
    name: 'Tempestade de Areia',
    description: 'Areia feroz reduz cliques não-críticos em 15%.',
    kind: 'sandstorm',
    color: '#D97706',
    icon: '🌪️',
  },
  'champion-blue': {
    name: 'Aura do Campeão',
    description: 'Desafio supremo da Liga Pokémon! Derrote Blue para entrar no Hall da Fama!',
    kind: 'champion_aura',
    color: '#FACC15',
    icon: '👑',
  },
  // Johto Gyms
  'violet-gym': {
    name: 'Correntes Aéreas',
    description: 'Ventos fortes aceleram Pokémon Voadores e reduzem cliques lentos em 15%.',
    kind: 'sandstorm',
    color: '#93C5FD',
    icon: '🪶',
  },
  'azalea-gym': {
    name: 'Enxame da Floresta',
    description: 'Hordas de insetos exigem dano rápido em área e cliques críticos.',
    kind: 'toxic_mist',
    color: '#84CC16',
    icon: '🪲',
  },
  'goldenrod-gym': {
    name: 'Atraente & Rolo',
    description: 'A cada turno o poder defensivo aumenta — use bursts e X-Attack!',
    kind: 'rock_skin',
    color: '#F472B6',
    icon: '🥛',
  },
  'ecruteak-gym': {
    name: 'Névoa Espectral',
    description: 'Ilusões fantasmagóricas reduzem DPS passivo em 20%; cliques críticos brilham!',
    kind: 'psychic_wall',
    color: '#A855F7',
    icon: '👻',
  },
  'cianwood-gym': {
    name: 'Foco Marcial',
    description: 'Golpes concentrados aumentam a resistência física em 20%.',
    kind: 'rock_skin',
    color: '#DC2626',
    icon: '🥊',
  },
  'olivine-gym': {
    name: 'Blindagem de Aço',
    description: 'Armadura metálica reduz dano normal em 25%; Fogo e Lutador são letais!',
    kind: 'rock_skin',
    color: '#94A3B8',
    icon: '🛡️',
  },
  'mahogany-gym': {
    name: 'Nevasca Glacial',
    description: 'Gelo intenso reduz a velocidade de ataque em 20% e regenera HP leve.',
    kind: 'rain_heal',
    color: '#38BDF8',
    icon: '❄️',
  },
  'blackthorn-gym': {
    name: 'Fúria Dracônica',
    description: 'Escamas ancestrais resistem a elementos básicos; Gelo e Dragão causam dano massivo!',
    kind: 'heat_burn',
    color: '#6366F1',
    icon: '🐉',
  },
  'champion-red': {
    name: 'Cume do Mt. Silver',
    description: 'A lenda silenciosa Red! Derrote seu time para conquistar Johto!',
    kind: 'champion_aura',
    color: '#EF4444',
    icon: '🏔️',
  },
  // Hoenn Gyms
  'rustboro-gym': {
    name: 'Muralha de Pedra',
    description: 'Rochas antigas reduzem cliques físicos em 20%; Água e Planta destroem!',
    kind: 'rock_skin',
    color: '#A87C4F',
    icon: '🪨',
  },
  'dewford-gym': {
    name: 'Espírito de Luta',
    description: 'Treinamento intenso em caverna escura — críticos são decisivos.',
    kind: 'sandstorm',
    color: '#EA580C',
    icon: '🥋',
  },
  'mauville-gym': {
    name: 'Sobrecarga Elétrica',
    description: 'Descargas elétricas paralisam temporariamente um slot aleatório.',
    kind: 'electric_para',
    color: '#FACC15',
    icon: '⚡',
  },
  'lavaridge-gym': {
    name: 'Vapor Vulcânico',
    description: 'Calor do Mt. Chimney fortalece Fogo e exige burst rápido.',
    kind: 'heat_burn',
    color: '#EF4444',
    icon: '🌋',
  },
  'petalburg-gym': {
    name: 'Pressão do Mestre',
    description: 'Norman aplica pressão constante que reduz DPS passivo em 15%.',
    kind: 'psychic_wall',
    color: '#E2E8F0',
    icon: '💪',
  },
  'fortree-gym': {
    name: 'Dossel dos Ventos',
    description: 'Rajadas aéreas entre as árvores favorecem Elétrico e Gelo.',
    kind: 'toxic_mist',
    color: '#38BDF8',
    icon: '🌪️',
  },
  'mossdeep-gym': {
    name: 'Sincronia Dupla',
    description: 'Tate & Liza erguem barreira psíquica dupla — Sombrio e Fantasma rompem!',
    kind: 'psychic_wall',
    color: '#EC4899',
    icon: '🌙',
  },
  'sootopolis-gym': {
    name: 'Dilúvio Abissal',
    description: 'Águas profundas regeneram 1% HP periodicamente — use Planta/Elétrico!',
    kind: 'rain_heal',
    color: '#0284C7',
    icon: '🌊',
  },
  'champion-steven': {
    name: 'Campeão de Hoenn',
    description: 'Steven Stone e sua equipe de Aço/Fósseis! Vitória libera o Hall da Fama de Hoenn!',
    kind: 'champion_aura',
    color: '#38BDF8',
    icon: '💎',
  },
};

export const MEGA_STONES: MegaStoneDef[] = [
  // Kanto (14)
  { id: 'venusaurite', name: 'Venusaurite', basePokemonId: 3, megaPokemonId: 10033, megaName: 'Mega Venusaur', cost: 250000000000, qpCost: 180, color: '#22C55E', damageMult: 3.2 },
  { id: 'charizardite-x', name: 'Charizardite X', basePokemonId: 6, megaPokemonId: 10034, megaName: 'Mega Charizard X', cost: 350000000000, qpCost: 220, color: '#38BDF8', damageMult: 3.6 },
  { id: 'charizardite-y', name: 'Charizardite Y', basePokemonId: 6, megaPokemonId: 10035, megaName: 'Mega Charizard Y', cost: 350000000000, qpCost: 220, color: '#F97316', damageMult: 3.6 },
  { id: 'blastoisinite', name: 'Blastoisinite', basePokemonId: 9, megaPokemonId: 10036, megaName: 'Mega Blastoise', cost: 280000000000, qpCost: 190, color: '#3B82F6', damageMult: 3.3 },
  { id: 'beedrillite', name: 'Beedrillite', basePokemonId: 15, megaPokemonId: 10090, megaName: 'Mega Beedrill', cost: 180000000000, qpCost: 160, color: '#EAB308', damageMult: 3.4 },
  { id: 'pidgeotite', name: 'Pidgeotite', basePokemonId: 18, megaPokemonId: 10073, megaName: 'Mega Pidgeot', cost: 200000000000, qpCost: 170, color: '#F59E0B', damageMult: 3.4 },
  { id: 'alakazite', name: 'Alakazite', basePokemonId: 65, megaPokemonId: 10037, megaName: 'Mega Alakazam', cost: 500000000000, qpCost: 250, color: '#EC4899', damageMult: 3.8 },
  { id: 'slowbronite', name: 'Slowbronite', basePokemonId: 80, megaPokemonId: 10071, megaName: 'Mega Slowbro', cost: 480000000000, qpCost: 240, color: '#FB7185', damageMult: 3.6 },
  { id: 'gengarite', name: 'Gengarite', basePokemonId: 94, megaPokemonId: 10038, megaName: 'Mega Gengar', cost: 550000000000, qpCost: 260, color: '#A855F7', damageMult: 3.9 },
  { id: 'kangaskhanite', name: 'Kangaskhanite', basePokemonId: 115, megaPokemonId: 10039, megaName: 'Mega Kangaskhan', cost: 650000000000, qpCost: 270, color: '#A16207', damageMult: 3.9 },
  { id: 'pinsirite', name: 'Pinsirite', basePokemonId: 127, megaPokemonId: 10040, megaName: 'Mega Pinsir', cost: 700000000000, qpCost: 280, color: '#84CC16', damageMult: 4.0 },
  { id: 'gyaradosite', name: 'Gyaradosite', basePokemonId: 130, megaPokemonId: 10041, megaName: 'Mega Gyarados', cost: 900000000000, qpCost: 300, color: '#0284C7', damageMult: 4.0 },
  { id: 'aerodactylite', name: 'Aerodactylite', basePokemonId: 142, megaPokemonId: 10042, megaName: 'Mega Aerodactyl', cost: 1200000000000, qpCost: 320, color: '#A87C4F', damageMult: 4.0 },
  { id: 'mewtwonite-x', name: 'Mewtwonite X', basePokemonId: 150, megaPokemonId: 10043, megaName: 'Mega Mewtwo X', cost: 25000000000000, qpCost: 600, color: '#A855F7', damageMult: 5.0 },
  { id: 'mewtwonite-y', name: 'Mewtwonite Y', basePokemonId: 150, megaPokemonId: 10044, megaName: 'Mega Mewtwo Y', cost: 25000000000000, qpCost: 600, color: '#C084FC', damageMult: 5.0 },
  // Johto (6)
  { id: 'ampharosite', name: 'Ampharosite', basePokemonId: 181, megaPokemonId: 10045, megaName: 'Mega Ampharos', cost: 1800000000000, qpCost: 340, color: '#FACC15', damageMult: 4.0 },
  { id: 'steelixite', name: 'Steelixite', basePokemonId: 208, megaPokemonId: 10072, megaName: 'Mega Steelix', cost: 2400000000000, qpCost: 350, color: '#94A3B8', damageMult: 4.1 },
  { id: 'scizorite', name: 'Scizorite', basePokemonId: 212, megaPokemonId: 10046, megaName: 'Mega Scizor', cost: 2800000000000, qpCost: 360, color: '#EF4444', damageMult: 4.2 },
  { id: 'heracronite', name: 'Heracronite', basePokemonId: 214, megaPokemonId: 10047, megaName: 'Mega Heracross', cost: 3200000000000, qpCost: 380, color: '#3B82F6', damageMult: 4.2 },
  { id: 'houndoominite', name: 'Houndoominite', basePokemonId: 229, megaPokemonId: 10048, megaName: 'Mega Houndoom', cost: 4000000000000, qpCost: 400, color: '#DC2626', damageMult: 4.3 },
  { id: 'tyranitarite', name: 'Tyranitarite', basePokemonId: 248, megaPokemonId: 10049, megaName: 'Mega Tyranitar', cost: 12000000000000, qpCost: 480, color: '#65A30D', damageMult: 4.6 },
  // Hoenn (20)
  { id: 'sceptilite', name: 'Sceptilite', basePokemonId: 254, megaPokemonId: 10065, megaName: 'Mega Sceptile', cost: 15000000000000, qpCost: 450, color: '#16A34A', damageMult: 4.5 },
  { id: 'blazikenite', name: 'Blazikenite', basePokemonId: 257, megaPokemonId: 10050, megaName: 'Mega Blaziken', cost: 18000000000000, qpCost: 460, color: '#EA580C', damageMult: 4.6 },
  { id: 'swampertite', name: 'Swampertite', basePokemonId: 260, megaPokemonId: 10064, megaName: 'Mega Swampert', cost: 18000000000000, qpCost: 460, color: '#0EA5E9', damageMult: 4.6 },
  { id: 'gardevoirite', name: 'Gardevoirite', basePokemonId: 282, megaPokemonId: 10051, megaName: 'Mega Gardevoir', cost: 25000000000000, qpCost: 500, color: '#F472B6', damageMult: 4.7 },
  { id: 'sablenite', name: 'Sablenite', basePokemonId: 302, megaPokemonId: 10066, megaName: 'Mega Sableye', cost: 20000000000000, qpCost: 470, color: '#7C3AED', damageMult: 4.5 },
  { id: 'mawilite', name: 'Mawilite', basePokemonId: 303, megaPokemonId: 10052, megaName: 'Mega Mawile', cost: 22000000000000, qpCost: 480, color: '#EC4899', damageMult: 4.6 },
  { id: 'aggronite', name: 'Aggronite', basePokemonId: 306, megaPokemonId: 10053, megaName: 'Mega Aggron', cost: 40000000000000, qpCost: 520, color: '#94A3B8', damageMult: 4.8 },
  { id: 'medichamite', name: 'Medichamite', basePokemonId: 308, megaPokemonId: 10054, megaName: 'Mega Medicham', cost: 28000000000000, qpCost: 490, color: '#E11D48', damageMult: 4.7 },
  { id: 'manectite', name: 'Manectite', basePokemonId: 310, megaPokemonId: 10055, megaName: 'Mega Manectric', cost: 30000000000000, qpCost: 500, color: '#FACC15', damageMult: 4.7 },
  { id: 'sharpedonite', name: 'Sharpedonite', basePokemonId: 319, megaPokemonId: 10070, megaName: 'Mega Sharpedo', cost: 34000000000000, qpCost: 510, color: '#0284C7', damageMult: 4.8 },
  { id: 'cameruptite', name: 'Cameruptite', basePokemonId: 323, megaPokemonId: 10087, megaName: 'Mega Camerupt', cost: 34000000000000, qpCost: 510, color: '#EA580C', damageMult: 4.8 },
  { id: 'altarianite', name: 'Altarianite', basePokemonId: 334, megaPokemonId: 10067, megaName: 'Mega Altaria', cost: 38000000000000, qpCost: 520, color: '#38BDF8', damageMult: 4.8 },
  { id: 'banettite', name: 'Banettite', basePokemonId: 354, megaPokemonId: 10056, megaName: 'Mega Banette', cost: 42000000000000, qpCost: 530, color: '#9333EA', damageMult: 4.9 },
  { id: 'absolite', name: 'Absolite', basePokemonId: 359, megaPokemonId: 10057, megaName: 'Mega Absol', cost: 48000000000000, qpCost: 540, color: '#CBD5E1', damageMult: 4.9 },
  { id: 'glalitite', name: 'Glalitite', basePokemonId: 362, megaPokemonId: 10074, megaName: 'Mega Glalie', cost: 46000000000000, qpCost: 540, color: '#22D3EE', damageMult: 4.9 },
  { id: 'salamencite', name: 'Salamencite', basePokemonId: 373, megaPokemonId: 10089, megaName: 'Mega Salamence', cost: 85000000000000, qpCost: 580, color: '#2563EB', damageMult: 5.0 },
  { id: 'metagrossite', name: 'Metagrossite', basePokemonId: 376, megaPokemonId: 10076, megaName: 'Mega Metagross', cost: 110000000000000, qpCost: 620, color: '#6366F1', damageMult: 5.2 },
  { id: 'latiasite', name: 'Latiasite', basePokemonId: 380, megaPokemonId: 10062, megaName: 'Mega Latias', cost: 180000000000000, qpCost: 700, color: '#EF4444', damageMult: 5.4 },
  { id: 'latiosite', name: 'Latiosite', basePokemonId: 381, megaPokemonId: 10063, megaName: 'Mega Latios', cost: 180000000000000, qpCost: 700, color: '#3B82F6', damageMult: 5.4 },
  // Rayquaza mega evolui pelo próprio poder (Ascensão do Dragão), sem Mega Stone.
  // O id antigo é mantido para saves que já compraram a esfera continuarem válidos.
  { id: 'rayquazite', name: 'Ascensão Inata de Rayquaza', basePokemonId: 384, megaPokemonId: 10079, megaName: 'Mega Rayquaza', cost: 0, qpCost: 0, color: '#10B981', damageMult: 6.0, stoneFree: true },
];

export function getMegaStoneForPokemon(
  pokemonId: number,
  ownedMegaStones: string[] = []
): MegaStoneDef | null {
  const candidates = MEGA_STONES.filter((m) => m.basePokemonId === pokemonId);
  if (candidates.length === 0) return null;
  const owned = candidates.find((m) => ownedMegaStones.includes(m.id));
  return owned ?? candidates[0];
}

export function isMegaEvolutionUnlocked(
  mega: MegaStoneDef | null | undefined,
  ownedMegaStones: string[] = [],
  capturedSpecies: Record<string, number> = {}
): boolean {
  if (!mega) return false;
  if (mega.stoneFree) return (capturedSpecies[mega.basePokemonId] || 0) > 0;
  return ownedMegaStones.includes(mega.id);
}

/**
 * Ativação mega vinculada a quem mega evoluiu. Antes o estado mega era só um
 * temporizador global (`megaActiveUntil`): ao trocar de parceiro, o novo
 * Pokémon herdava a mega forma se tivesse pedra própria (exploit de
 * "compartilhar" Mega Stones). Agora a ativação carrega parceiro + pedra e
 * só vale para esse parceiro, com a pedra/condição desbloqueada.
 */
export interface MegaActivation {
  partnerId: number;
  megaStoneId: string;
  megaPokemonId: number;
  activeUntil: number;
}

export function createMegaActivation(
  partnerId: number,
  stone: MegaStoneDef,
  activeUntil: number
): MegaActivation {
  return {
    partnerId,
    megaStoneId: stone.id,
    megaPokemonId: stone.megaPokemonId,
    activeUntil,
  };
}

/** Pedra mega efetivamente ativa para o parceiro atual, ou null. */
export function getActiveMegaStone(
  activation: MegaActivation | null | undefined,
  partnerId: number,
  ownedMegaStones: string[] = [],
  capturedSpecies: Record<string, number> = {},
  now: number = Date.now()
): MegaStoneDef | null {
  if (!activation || now >= activation.activeUntil) return null;
  if (activation.partnerId !== partnerId) return null;
  const stone = MEGA_STONES.find((m) => m.id === activation.megaStoneId);
  if (!stone) return null;
  if (stone.basePokemonId !== partnerId) return null;
  if (stone.megaPokemonId !== activation.megaPokemonId) return null;
  if (!isMegaEvolutionUnlocked(stone, ownedMegaStones, capturedSpecies)) return null;
  return stone;
}

/**
 * Regra justa: durante a mega evolução (incluindo a animação de
 * transformação) não é possível trocar de parceiro. Vale também no ADM,
 * para o modo teste não mascarar o exploit.
 */
export function isPartnerSwitchBlockedByMega(args: {
  activation: MegaActivation | null | undefined;
  transformingPartnerId?: number | null;
  currentPartnerId: number;
  nextPartnerId: number;
  now?: number;
}): boolean {
  const { activation, transformingPartnerId, currentPartnerId, nextPartnerId } = args;
  const now = args.now ?? Date.now();
  if (nextPartnerId === currentPartnerId) return false;
  if (transformingPartnerId != null && transformingPartnerId === currentPartnerId) {
    return true;
  }
  return (
    activation != null &&
    activation.partnerId === currentPartnerId &&
    now < activation.activeUntil
  );
}

/**
 * Dimensionamento do parceiro na arena. O inimigo usa caixa de 96px; o
 * parceiro normal usava 144px e o mega 215px (conteúdo até 215px, +49%
 * sobre o normal e muito além da plataforma de 144px — "todo mundo
 * gigante"). Como os GIFs mega preenchem o canvas, o conteúdo exibido é
 * praticamente a caixa. Normalizamos com tetos de conteúdo: parceiro
 * normal 132px; mega imponente, mas com largura ≤180px e altura ≤165px,
 * usando o aspecto real do canvas de cada mega (medido nos GIFs Showdown
 * de costas) para formas largas não ficarem baixas demais nem as altas
 * estourarem a arena.
 */
export const PARTNER_ARENA_SPRITE_BOX = 132;
export const MEGA_PARTNER_MAX_CONTENT_WIDTH = 180;
export const MEGA_PARTNER_MAX_CONTENT_HEIGHT = 165;

/** Canvas (largura x altura) dos GIFs mega de costas (Showdown/PokéAPI). */
export const MEGA_SPRITE_CANVAS: Record<number, readonly [number, number]> = {
  10033: [131, 92],
  10034: [186, 100],
  10035: [256, 184],
  10036: [107, 108],
  10037: [109, 109],
  10038: [123, 94],
  10039: [131, 86],
  10040: [130, 103],
  10041: [184, 127],
  10042: [164, 145],
  10043: [56, 99],
  10044: [71, 103],
  10045: [127, 116],
  10046: [70, 104],
  10047: [113, 100],
  10048: [98, 105],
  10049: [126, 119],
  10050: [110, 110],
  10051: [106, 101],
  10052: [86, 79],
  10053: [155, 98],
  10054: [127, 115],
  10055: [77, 122],
  10056: [86, 104],
  10057: [101, 101],
  10062: [192, 80],
  10063: [195, 83],
  10064: [128, 81],
  10065: [123, 96],
  10066: [77, 72],
  10067: [136, 151],
  10070: [92, 107],
  10071: [78, 87],
  10072: [128, 125],
  10073: [219, 64],
  10074: [64, 89],
  10076: [158, 101],
  10079: [244, 173],
  10087: [107, 89],
  10089: [243, 84],
  10090: [77, 78],
};

/** Caixa quadrada (object-contain) do sprite mega do parceiro. */
export function getMegaPartnerSpriteBoxSize(megaPokemonId: number): number {
  const canvas = MEGA_SPRITE_CANVAS[megaPokemonId];
  if (!canvas) return MEGA_PARTNER_MAX_CONTENT_HEIGHT;
  const aspect = canvas[0] / canvas[1];
  return Math.round(
    Math.min(
      MEGA_PARTNER_MAX_CONTENT_WIDTH,
      MEGA_PARTNER_MAX_CONTENT_HEIGHT * Math.max(1, aspect)
    )
  );
}

/** Tamanho do conteúdo exibido (canvas ajustado à caixa, object-contain). */
export function getMegaPartnerSpriteContentSize(megaPokemonId: number): {
  box: number;
  width: number;
  height: number;
} {
  const box = getMegaPartnerSpriteBoxSize(megaPokemonId);
  const canvas = MEGA_SPRITE_CANVAS[megaPokemonId];
  if (!canvas) return { box, width: box, height: box };
  const scale = box / Math.max(canvas[0], canvas[1]);
  return {
    box,
    width: Math.round(canvas[0] * scale),
    height: Math.round(canvas[1] * scale),
  };
}

export function isFinalEvolution(pokemonId: number): boolean {
  if (SQUAD_EVOLUTIONS[pokemonId]) return false;
  if (STONE_EVOLUTIONS.some((r) => r.fromId === pokemonId)) return false;
  return true;
}
