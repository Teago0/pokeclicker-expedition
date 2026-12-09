import fs from 'node:fs';
import path from 'node:path';

const ITEM_SLUGS = [
  'x-attack',
  'amulet-coin',
  'lucky-egg',
  'scope-lens',
  'shiny-charm',
  'exp-share',
  'macho-brace',
  'silk-scarf',
  'charcoal',
  'mystic-water',
  'miracle-seed',
  'magnet',
  'twisted-spoon',
  'hard-stone',
  'choice-band',
  'black-belt',
  'sacred-ash',
  'fire-stone',
  'water-stone',
  'thunder-stone',
  'leaf-stone',
  'moon-stone',
  'link-cable',
  'rare-candy',
  'protein',
  'carbos',
  'oran-berry',
  'sitrus-berry',
  'leppa-berry',
  'lum-berry',
  'razz-berry',
  'starf-berry',
  'poke-ball',
  'great-ball',
  'ultra-ball',
  'master-ball',
  'dive-ball',
  'net-ball',
  'dusk-ball',
  'quick-ball',
  'repeat-ball',
  'luxury-ball',
];

async function downloadFile(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 100) return true;
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, buf);
    return true;
  } catch {
    return false;
  }
}

async function run() {
  const pokemonDir = path.resolve('public/sprites/pokemon');
  const itemsDir = path.resolve('public/sprites/items');
  fs.mkdirSync(pokemonDir, { recursive: true });
  fs.mkdirSync(itemsDir, { recursive: true });

  let ok = 0;
  let fail = 0;

  // Download 151 Kanto static sprites in batches of 15
  const ids = Array.from({ length: 151 }, (_, i) => i + 1);
  for (let i = 0; i < ids.length; i += 15) {
    const batch = ids.slice(i, i + 15);
    await Promise.all(
      batch.map(async (id) => {
        const res = await downloadFile(
          `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
          path.join(pokemonDir, `${id}.png`)
        );
        if (res) ok++;
        else fail++;
      })
    );
  }

  // Download item sprites
  for (let i = 0; i < ITEM_SLUGS.length; i += 10) {
    const batch = ITEM_SLUGS.slice(i, i + 10);
    await Promise.all(
      batch.map(async (slug) => {
        const res = await downloadFile(
          `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`,
          path.join(itemsDir, `${slug}.png`)
        );
        if (res) ok++;
        else fail++;
      })
    );
  }

  console.log(`Sprites sync complete: ${ok} downloaded/cached, ${fail} failed.`);
}

run();
