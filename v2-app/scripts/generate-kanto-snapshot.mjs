/**
 * Gera o snapshot de dados de Kanto (src/data/pokemon.ts e routes.ts) a
 * partir do clone de referência do jogo atual, autorizado pelo Thiago.
 * Runtime NUNCA chama PokéAPI: o snapshot gerado é commitado e revisável.
 *
 * Uso: POKECLICKER_REFERENCE=/caminho/do/clone node scripts/generate-kanto-snapshot.mjs
 * (padrão: ../../pokeclicker-roulette-multi-2026-12-15 relativo ao app/)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..');
const reference =
  process.env.POKECLICKER_REFERENCE ??
  join(appRoot, '..', '..', 'pokeclicker-roulette-multi-2026-12-15');

const pokedexSrc = readFileSync(join(reference, 'src/data/kantoPokedex.ts'), 'utf8');
const campaignSrc = readFileSync(join(reference, 'src/data/kantoCampaign.ts'), 'utf8');

// --- Espécies 1–151: P(id, 'Nome', ['Tipo', ...], chanceCaptura) ---
const species = [];
for (const m of pokedexSrc.matchAll(/P\((\d+), '([^']+)', \[([^\]]+)\], ([\d.]+)\)/g)) {
  const id = Number(m[1]);
  if (id > 151) continue;
  species.push({
    id,
    name: m[2],
    types: [...m[3].matchAll(/'([^']+)'/g)].map((t) => t[1]),
    captureChance: Number(m[4]),
  });
}
if (species.length !== 151) throw new Error(`Esperava 151 espécies, achei ${species.length}`);

// --- Evoluções por nível (SQUAD_EVOLUTIONS do clone, só alvos ≤151) ---
const levelEvo = {};
const squadBlock = pokedexSrc.split('SQUAD_EVOLUTIONS')[1].split('};')[0];
for (const m of squadBlock.matchAll(/(\d+): \{ toId: (\d+), level: (\d+) \}/g)) {
  const [from, to, level] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (from <= 151 && to <= 151) levelEvo[from] = { toId: to, level };
}

// --- Evoluções por pedra/item (STONE_EVOLUTIONS, só Kanto) ---
// Correção em relação ao clone: Nidorina/Nidorino evoluem com Pedra da Lua
// (faltava lá). Scyther/Onix/Seadra só evoluem fora de Kanto: sem evolução aqui.
const stoneEvo = { 30: { toId: 31, itemId: 'moon-stone' }, 33: { toId: 34, itemId: 'moon-stone' } };
const stoneBlock = pokedexSrc.split('STONE_EVOLUTIONS')[1].split('];')[0];
for (const m of stoneBlock.matchAll(/fromId: (\d+), toId: (\d+), stoneName: '[^']+', stoneId: '([^']+)'/g)) {
  const [from, to] = [Number(m[1]), Number(m[2])];
  if (from <= 151 && to <= 151) stoneEvo[from] = { toId: to, itemId: m[3] };
}

// Poder (DPS do time): derivado da raridade (inverso da chance de captura),
// com ajustes manuais onde a chance não reflete força (starters, Magikarp…).
const POWER_OVERRIDES = { 1: 10, 4: 10, 7: 10, 129: 2, 132: 14, 113: 18, 143: 38, 149: 46, 150: 52, 151: 48 };
for (const s of species) {
  s.power = POWER_OVERRIDES[s.id] ?? Math.max(4, Math.round(2.2 / s.captureChance));
  s.legendary = [144, 145, 146, 150, 151].includes(s.id);
  const evo = levelEvo[s.id]
    ? { kind: 'level', ...levelEvo[s.id] }
    : stoneEvo[s.id]
      ? { kind: 'item', ...stoneEvo[s.id] }
      : null;
  s.evolution = evo;
}

// --- Jornada: etapas da campanha de Kanto do clone ---
const GYM_WILD_POOLS = {
  'pewter-gym': [16, 19, 74],
  'cerulean-gym': [54, 60, 118],
  'vermilion-gym': [52, 81, 100],
  'celadon-gym': [43, 48, 69],
  'fuchsia-gym': [48, 84, 102],
  'saffron-gym': [63, 66, 96],
  'cinnabar-gym': [58, 77, 109],
  'viridian-gym': [23, 50, 111],
};
const EVENTS = {
  'mt-moon': 'mt-moon',
  'nugget-bridge': 'ponte-nugget',
  'vermilion-ss-anne': 'ss-anne',
  'lavender-rock-tunnel': 'torre-pokemon',
  'celadon-rocket': 'esconderijo-rocket',
  'fuchsia-safari': 'zona-safari',
  'saffron-silph': 'silph-co',
  'cinnabar-mansion': 'mansao-pokemon',
};
const stages = [];
for (const block of campaignSrc.split(/\n  \{\n    id: '/).slice(1)) {
  const id = block.split("'")[0];
  const name = block.match(/name: '([^']+)'/)?.[1];
  const subtitle = block.match(/subtitle: '([^']+)'/)?.[1] ?? '';
  const theme = block.match(/theme: '([^']+)'/)?.[1] ?? 'grass';
  const leader = block.match(/gymLeader: '([^']+)'/)?.[1];
  const badge = block.match(/badgeName: '([^']+)'/)?.[1];
  const spawnsPart = block.split('spawns: [')[1]?.split(']')[0] ?? '';
  const team = [...spawnsPart.matchAll(/[SG]\((\d+),/g)].map((m) => Number(m[1]));
  let kind = 'route';
  if (id.startsWith('elite-four')) kind = 'elite';
  else if (id === 'champion-blue') kind = 'champion';
  else if (leader) kind = 'gym';
  else if (id === 'legendary-birds' || id === 'cerulean-cave') kind = 'bonus';
  stages.push({ id, name, subtitle, theme, kind, leader, badge, team, event: EVENTS[id] });
}
if (stages.length !== 27) throw new Error(`Esperava 27 etapas, achei ${stages.length}`);

const today = new Date().toISOString().slice(0, 10);
const header = (what) => `/**
 * Snapshot de dados de Kanto — ${what}.
 * GERADO por scripts/generate-kanto-snapshot.mjs em ${today} a partir do
 * clone de referência do jogo atual (autorizado pelo Thiago); não editar à
 * mão — regenere. Runtime não chama PokéAPI. Tipagem no padrão da Gen I
 * (ex.: Clefairy Normal), como no jogo de referência.
 */\n`;

const speciesLines = species
  .map((s) => {
    const evo = s.evolution
      ? s.evolution.kind === 'level'
        ? `, evolution: { kind: 'level', toId: ${s.evolution.toId}, level: ${s.evolution.level} }`
        : `, evolution: { kind: 'item', toId: ${s.evolution.toId}, itemId: '${s.evolution.itemId}' }`
      : '';
    const leg = s.legendary ? ', legendary: true' : '';
    return `  { id: ${s.id}, name: '${s.name}', types: [${s.types.map((t) => `'${t}'`).join(', ')}], power: ${s.power}, captureChance: ${s.captureChance}${leg}${evo} },`;
  })
  .join('\n');

writeFileSync(
  join(appRoot, 'src/data/pokemon.ts'),
  `${header('151 espécies')}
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

export const DATA_SNAPSHOT = { source: 'clone-referencia-kanto', generatedAt: '${today}' } as const;

export const SPECIES: readonly Species[] = [
${speciesLines}
];

export const STARTER_IDS = [1, 4, 7] as const;

const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));

export function speciesById(id: number): Species {
  const found = BY_ID.get(id);
  if (!found) throw new Error(\`Espécie desconhecida no snapshot: \${id}\`);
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
`,
);

const stageLines = stages
  .map((s, i) => {
    const level = Math.min(60, Math.round(3 + (i + 1) * 2.1));
    const wild = s.kind === 'gym' ? GYM_WILD_POOLS[s.id] : s.kind === 'elite' || s.kind === 'champion' ? [42, 75, 95, 148] : s.team;
    const parts = [
      `index: ${i + 1}`,
      `id: '${s.id}'`,
      `name: '${s.name}'`,
      `subtitle: '${s.subtitle}'`,
      `theme: '${s.theme}'`,
      `kind: '${s.kind}'`,
      `level: ${level}`,
      `spawnIds: [${wild.join(', ')}]`,
    ];
    if (s.leader) parts.push(`leader: '${s.leader}'`);
    if (s.badge && s.kind === 'gym') parts.push(`badge: '${s.badge}'`);
    if (s.kind !== 'route' && s.kind !== 'bonus') parts.push(`bossTeam: [${s.team.join(', ')}]`);
    if (s.event) parts.push(`event: '${s.event}'`);
    return `  { ${parts.join(', ')} },`;
  })
  .join('\n');

writeFileSync(
  join(appRoot, 'src/data/routes.ts'),
  `${header('jornada de Kanto (27 etapas)')}
export type StageKind = 'route' | 'gym' | 'elite' | 'champion' | 'bonus';

export interface Stage {
  /** 1-indexado; o HP/recompensa escalam por este índice (config/balance.ts). */
  index: number;
  id: string;
  name: string;
  subtitle: string;
  theme: string;
  kind: StageKind;
  /** Nível exibido dos Pokémon selvagens/chefe desta etapa. */
  level: number;
  /** Pool selvagem (farm/captura). Em ginásio/Liga é o entorno, não o líder. */
  spawnIds: readonly number[];
  leader?: string;
  badge?: string;
  /** Time sequencial do líder/Elite/campeão (batalha com timer). */
  bossTeam?: readonly number[];
  /** Marco leve no mesmo motor de rota (Ponte Nugget, Safari, Silph Co.…). */
  event?: string;
}

export const STAGES: readonly Stage[] = [
${stageLines}
];

export const TOTAL_STAGES = STAGES.length;
export const GYM_STAGES = STAGES.filter((s) => s.kind === 'gym');
export const CHAMPION_STAGE = STAGES.find((s) => s.kind === 'champion')!;

export function stageByIndex(index: number): Stage {
  return STAGES[Math.min(Math.max(1, index), STAGES.length) - 1];
}
`,
);

console.log(`Snapshot gerado: ${species.length} espécies, ${stages.length} etapas.`);
