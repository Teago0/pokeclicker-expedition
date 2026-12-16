/**
 * Melhorias do mapa: poucas, com efeito legível e presença visual na cena
 * (decisão do Thiago no lugar da escada de ajudantes). Preço/efeito numérico
 * em config/balance.ts.
 */
export interface ImprovementDef {
  id: string;
  name: string;
  description: string;
  /** Rótulo curto desenhado na cena/mapa quando comprada. */
  sign: string;
}

export const IMPROVEMENTS: readonly ImprovementDef[] = [
  {
    id: 'centro-pokemon',
    name: 'Centro Pokémon',
    description: 'Seu parceiro aguenta +50% de HP nas batalhas de chefe.',
    sign: 'CENTRO',
  },
  {
    id: 'pokemart',
    name: 'PokéMart',
    description: 'Tudo na loja fica 15% mais barato.',
    sign: 'MART',
  },
  {
    id: 'bicicleta',
    name: 'Bicicleta',
    description: 'Ovos chocam com o dobro de passos por batalha.',
    sign: 'BIKE',
  },
  {
    id: 'moeda-amuleto',
    name: 'Moeda Amuleto',
    description: '+20% de ₽ em toda batalha.',
    sign: 'AMULETO',
  },
];

export function improvementById(id: string): ImprovementDef {
  const found = IMPROVEMENTS.find((i) => i.id === id);
  if (!found) throw new Error(`Melhoria desconhecida: ${id}`);
  return found;
}
