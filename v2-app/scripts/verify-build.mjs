/**
 * Verifica um build do v2 antes de publicar em public/v2/ (revisão 24).
 *
 * A publicação é só texto: index.html + assets/*.js|css + anim/*.txt já
 * versionados. As revisões 21/22 quebraram porque o bundle publicado
 * referenciava arquivos que não estavam lá (sprites por caminho em
 * public/sprites — árvore incompleta — e fontes .woff/.woff2 nunca
 * enviadas). Este script falha alto nesses casos, em vez de publicar
 * imagem quebrada:
 *
 * - JS precisa conter os sprites PNG embutidos (data URI) e a busca de
 *   GIF em anim/*.txt; caminho sprites/.../animated/*.gif é proibido.
 * - CSS não pode referenciar arquivo nenhum por url(...) — fonte tem que
 *   vir embutida (data:font) e plataforma/window-frame vêm do SPRITE_DATA
 *   (data URI inline); `../assets/...` não existe no clone limpo.
 * - index.html só pode apontar para assets que existem na pasta.
 * - Se a pasta verificada for a publicada (public/v2), bundles órfãos
 *   (JS/CSS não referenciados pelo index.html) são erro: apague os
 *   antigos no mesmo commit da publicação, preservando anim/.
 *
 * Uso:
 *   VITE_BASE=/pokeclicker-expedition/v2/ npm run build
 *   node scripts/verify-build.mjs            # verifica dist/
 *   node scripts/verify-build.mjs ../public/v2
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const dir = process.argv[2] ?? 'dist';
const errors = [];
const fail = (msg) => errors.push(msg);

const indexPath = join(dir, 'index.html');
if (!existsSync(indexPath)) {
  console.error(`✗ ${indexPath} não existe — rode o build antes.`);
  process.exit(1);
}
const index = readFileSync(indexPath, 'utf8');
const referenced = [...index.matchAll(/(?:src|href)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => !u.startsWith('data:'));
const referencedAssets = new Set(referenced.map((u) => basename(u)));

const assetsDir = join(dir, 'assets');
const assets = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
for (const ref of referenced) {
  if (!assets.includes(basename(ref))) fail(`index.html aponta para asset inexistente: ${ref}`);
}

const jsFiles = assets.filter((f) => f.endsWith('.js'));
const cssFiles = assets.filter((f) => f.endsWith('.css'));
if (jsFiles.length === 0) fail('nenhum JS em assets/');
if (cssFiles.length === 0) fail('nenhum CSS em assets/');

for (const file of jsFiles) {
  const js = readFileSync(join(assetsDir, file), 'utf8');
  const embedded = (js.match(/data:image\/png;base64,/g) ?? []).length;
  if (embedded < 700) {
    fail(`${file}: só ${embedded} sprites PNG embutidos (esperado 743) — SPRITE_DATA fora do bundle?`);
  }
  if (!js.includes('anim/')) fail(`${file}: sem busca de GIF animado em anim/*.txt`);
  if (!js.includes('sprites/battle/platform-')) {
    fail(`${file}: sem plataformas de batalha do SPRITE_DATA (data URI)`);
  }
  if (js.includes('sprites/pokemon/animated')) {
    fail(`${file}: referencia sprites/pokemon/animated/*.gif por caminho — essa árvore não é publicada (404)`);
  }
}

for (const file of cssFiles) {
  const css = readFileSync(join(assetsDir, file), 'utf8');
  const fileUrls = [...css.matchAll(/url\((?!data:|var\()[^)]+\)/g)].map((m) => m[0]);
  if (fileUrls.length > 0) {
    fail(`${file}: ${fileUrls.length} url(...) de arquivo (ex.: ${fileUrls[0].slice(0, 80)}) — publicação é só texto, fonte/plataforma/frame têm que ser data URI`);
  }
  if (!css.includes('data:font')) fail(`${file}: nenhuma fonte embutida (data:font)`);
}

const orphans = assets.filter((f) => /\.(js|css)$/.test(f) && !referencedAssets.has(f));
if (orphans.length > 0) {
  fail(`bundles órfãos não referenciados pelo index.html: ${orphans.join(', ')} — apague no commit da publicação (preservando anim/)`);
}

if (errors.length > 0) {
  console.error(`✗ Build NÃO publicável (${dir}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`✓ Build publicável (${dir}): sprites e fontes embutidos, sem referência a arquivo ausente, sem órfãos.`);
