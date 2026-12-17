// Gera src/data/embeddedSprites.ts com os subconjuntos de sprites que
// NÃO estão publicados na raiz do site (só frente/itens do v1 estão).
// Sem isso, parceiro de costas, ícones de aba, databox, badges, tipos e
// party icons dão 404 em /v2/ e caem no fallback (regressão rev. 21/22).
// GIFs animados (26 MB) ficam de fora: o fallback estático cobre.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../public/sprites/', import.meta.url).pathname;
const subsets = ['ui', 'ui-items', 'badges', 'types', 'icons', 'items', 'pokemon/back'];
const entries = [];
// Frente também embutida: standalone file:// e /v2/ não dependem da raiz.
for (const name of readdirSync(join(root, 'pokemon')).sort()) {
  if (!name.endsWith('.png')) continue;
  const b64 = readFileSync(join(root, 'pokemon', name)).toString('base64');
  entries.push(`  ${JSON.stringify(`pokemon/${name}`)}: 'data:image/png;base64,${b64}',`);
}
for (const subset of subsets) {
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.png')) {
        const key = relative(root, full).split('\\').join('/');
        const b64 = readFileSync(full).toString('base64');
        entries.push(`  ${JSON.stringify(key)}: 'data:image/png;base64,${b64}',`);
      }
    }
  };
  walk(join(root, subset));
}
const out = `// GERADO por scripts/generate-embedded-sprites.mjs — não editar à mão.
// Sprites embutidos (data URI) dos subconjuntos ausentes na raiz do site
// publicado: ui, ui-items, badges, types, icons, items e costas.
// Frente, costas e UI embutidos; só GIFs animados ficam de fora.
export const EMBEDDED_SPRITES: Record<string, string> = {
${entries.join('\n')}
};
`;
writeFileSync(new URL('../src/data/embeddedSprites.ts', import.meta.url), out);
console.log(`embeddedSprites: ${entries.length} sprites, ${(out.length / 1024).toFixed(0)} kB`);
