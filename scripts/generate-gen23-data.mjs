import fs from 'node:fs';
import path from 'node:path';

const TYPE_PT = {
  normal: 'Normal',
  fire: 'Fogo',
  water: 'Água',
  grass: 'Planta',
  electric: 'Elétrico',
  ice: 'Gelo',
  fighting: 'Lutador',
  poison: 'Veneno',
  ground: 'Terra',
  flying: 'Voador',
  psychic: 'Psíquico',
  bug: 'Inseto',
  rock: 'Pedra',
  ghost: 'Fantasma',
  dragon: 'Dragão',
  dark: 'Sombrio',
  steel: 'Aço',
  fairy: 'Fada',
};

function capitalizeName(raw) {
  return raw
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ')
    .replace('Ho Oh', 'Ho-Oh')
    .replace('Mr Mime', 'Mr. Mime')
    .replace('Mime Jr', 'Mime Jr.');
}

async function fetchPokemon(id) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} for #${id}`);
  const data = await res.json();
  const types = data.types
    .sort((a, b) => a.slot - b.slot)
    .map((t) => TYPE_PT[t.type.name] || 'Normal');
  const bst = data.stats.reduce((sum, s) => sum + s.base_stat, 0);
  return {
    id,
    name: capitalizeName(data.name),
    types,
    bst,
    generation: id <= 151 ? 1 : id <= 251 ? 2 : 3,
  };
}

async function downloadSprite(id) {
  const dest = path.resolve(`public/sprites/pokemon/${id}.png`);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 100) return;
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`
    );
    if (!res.ok) return;
    const buf = Buffer.from(await res.arrayBuffer());
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buf);
  } catch {
    // ignore single failure
  }
}

async function run() {
  const entries = [];
  for (let start = 152; start <= 386; start += 20) {
    const end = Math.min(386, start + 19);
    const batch = [];
    for (let id = start; id <= end; id++) batch.push(id);
    const res = await Promise.all(batch.map((id) => fetchPokemon(id)));
    entries.push(...res);
    await Promise.all(batch.map((id) => downloadSprite(id)));
  }

  // Download key Gen 1-3 Mega sprites
  const megaIds = [
    10033, 10034, 10035, 10036, 10037, 10038, 10039, 10040, 10041, 10042,
    10044, 10045, 10046, 10047, 10048, 10049, 10050, 10051, 10055, 10064,
    10065, 10076, 10079, 10089,
  ];
  await Promise.all(megaIds.map((id) => downloadSprite(id)));

  const out = `import type { KantoPokemonInfo } from '../types/game';

export const EXTRA_POKEDEX_RAW: Array<KantoPokemonInfo & { bst: number; generation: 2 | 3 }> = ${JSON.stringify(
    entries,
    null,
    2
  )};
`;
  fs.writeFileSync(path.resolve('src/data/extraPokedex.ts'), out, 'utf8');
  console.log(`Generated ${entries.length} Gen 2-3 Pokémon + downloaded sprites.`);
}

run();
