/**
 * Catálogo de itens (identidade/descrição). Preços e efeitos numéricos são
 * balanceamento e moram em config/balance.ts — aqui só o que o item É.
 * Sprites locais em public/sprites/items/ (ver docs/assets.md).
 */
export type ItemKind = 'ball' | 'stone' | 'consumable';

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  description: string;
  /** Arquivo em public/sprites/items/; ausente = ícone desenhado em CSS. */
  sprite?: string;
}

export const ITEMS: readonly ItemDef[] = [
  { id: 'poke-ball', name: 'Poké Ball', kind: 'ball', description: 'A bola clássica de captura.', sprite: 'poke-ball.png' },
  { id: 'great-ball', name: 'Great Ball', kind: 'ball', description: 'Captura melhor que a Poké Ball.', sprite: 'great-ball.png' },
  { id: 'ultra-ball', name: 'Ultra Ball', kind: 'ball', description: 'Captura de alto desempenho.', sprite: 'ultra-ball.png' },
  { id: 'master-ball', name: 'Master Ball', kind: 'ball', description: 'Captura garantida. Guarde para um lendário!', sprite: 'master-ball.png' },
  { id: 'fire-stone', name: 'Pedra do Fogo', kind: 'stone', description: 'Evolui Vulpix, Growlithe e Eevee.', sprite: 'fire-stone.png' },
  { id: 'water-stone', name: 'Pedra da Água', kind: 'stone', description: 'Evolui Poliwhirl, Shellder, Staryu e Eevee.', sprite: 'water-stone.png' },
  { id: 'thunder-stone', name: 'Pedra do Trovão', kind: 'stone', description: 'Evolui Pikachu e Eevee.', sprite: 'thunder-stone.png' },
  { id: 'leaf-stone', name: 'Pedra da Folha', kind: 'stone', description: 'Evolui Gloom, Weepinbell e Exeggcute.', sprite: 'leaf-stone.png' },
  { id: 'moon-stone', name: 'Pedra da Lua', kind: 'stone', description: 'Evolui Clefairy, Jigglypuff, Nidorina e Nidorino.', sprite: 'moon-stone.png' },
  { id: 'metal-coat', name: 'Metal Coat', kind: 'stone', description: 'Evolui Onix para Steelix e Scyther para Scizor. Não é vendido: vem dos eventos de pedra.' },
  { id: 'link-cable', name: 'Cabo Link', kind: 'stone', description: 'Evolui Kadabra, Machoke, Graveler e Haunter.' },
  { id: 'rare-candy', name: 'Rare Candy', kind: 'consumable', description: 'Sobe 1 nível de um Pokémon do time.', sprite: 'rare-candy.png' },
  { id: 'x-attack', name: 'X-Attack', kind: 'consumable', description: 'Dano dobrado por 60 segundos.', sprite: 'x-attack.png' },
  { id: 'lucky-egg', name: 'Ovo da Sorte', kind: 'consumable', description: 'XP dobrado por 5 minutos.', sprite: 'lucky-egg.png' },
  { id: 'oran-berry', name: 'Fruta Oran', kind: 'consumable', description: 'Cura metade do HP do parceiro em batalha de chefe.', sprite: 'oran-berry.png' },
  { id: 'sacred-ash', name: 'Cinza Sagrada', kind: 'consumable', description: 'Cura todo o HP do parceiro em batalha de chefe.', sprite: 'sacred-ash.png' },
  { id: 'egg', name: 'Ovo Pokémon', kind: 'consumable', description: 'Choca com passos de batalha e revela um Pokémon.' },
];

export const BALL_IDS = ['poke-ball', 'great-ball', 'ultra-ball', 'master-ball'] as const;
export type BallId = (typeof BALL_IDS)[number];

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export function itemById(id: string): ItemDef {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Item desconhecido: ${id}`);
  return found;
}
