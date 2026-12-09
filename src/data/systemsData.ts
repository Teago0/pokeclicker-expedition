import type {
  BerryId,
  ElementShardId,
  EvolutionStoneId,
  HeldItemId,
  PokemonType,
} from '../types/game';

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
};
