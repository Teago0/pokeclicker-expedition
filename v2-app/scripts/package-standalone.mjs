/**
 * Empacota o build standalone que abre direto no navegador (file://),
 * sem npm/Node — o PC do Thiago tem Node 20.12, incompatível com o Vite.
 *
 * Regras aprendidas nas entregas que falharam (15/12/2026):
 * - script CLÁSSICO embutido no FIM do <body> (nunca type="module",
 *   nunca no <head> antes do #root — os dois abrem tela escura);
 * - caminhos relativos (sprites/, assets/), nada começando com /;
 * - validar abrindo de verdade antes de entregar.
 *
 * Uso: npm run build && node scripts/package-standalone.mjs <pasta-saida>
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2];
if (!outDir) {
  console.error('Uso: node scripts/package-standalone.mjs <pasta-saida>');
  process.exit(1);
}

const assets = readdirSync('dist/assets');
const jsFile = assets.find((f) => f.endsWith('.js'));
const cssFile = assets.find((f) => f.endsWith('.css'));
if (!jsFile || !cssFile) {
  console.error('dist/assets sem JS/CSS — rode npm run build antes.');
  process.exit(1);
}

let js = readFileSync(join('dist/assets', jsFile), 'utf8');
let css = readFileSync(join('dist/assets', cssFile), 'utf8');
// Favicon vem do mesmo data URI versionado em index.html: clone limpo não
// tem public/sprites (sprites vivem embutidos no bundle).
const indexHtml = readFileSync('index.html', 'utf8');
const favicon = indexHtml.match(/<link rel="icon"[^>]+href="([^"]+)"/)?.[1];
if (!favicon) throw new Error('favicon não encontrado em index.html');

// Caminhos relativos para file://.
js = js.replaceAll('/sprites/', 'sprites/');
css = css.replaceAll('url(/assets/', 'url(assets/').replaceAll('url(/sprites/', 'url(sprites/').replaceAll('url(/v2/sprites/', 'url(sprites/');
// Script embutido não pode fechar a tag antes da hora.
js = js.replaceAll('</script', '<\\/script');

const html = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <link rel="icon" type="image/png" href="${favicon}" />
    <title>PokéClicker</title>
    <style>${css}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${js}</script>
  </body>
</html>
`;

// Validação estrutural obrigatória.
const rootIndex = html.indexOf('<div id="root"></div>');
const scriptIndex = html.indexOf('<script>');
if (html.includes('type="module"')) throw new Error('type="module" proibido no standalone');
if (scriptIndex < rootIndex) throw new Error('script precisa ficar no fim do body, após #root');
if (html.includes('src="/') || html.includes('href="/')) throw new Error('caminho absoluto no HTML');
if (js.includes('/sprites/')) throw new Error('sprite com caminho absoluto');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'assets'), { recursive: true });
writeFileSync(join(outDir, 'index.html'), html);
// Sprites atuais são embutidos; cópia legada só se o build gerar a pasta.
if (existsSync('dist/sprites')) {
  cpSync('dist/sprites', join(outDir, 'sprites'), { recursive: true });
}
for (const file of assets) {
  if (file.endsWith('.woff') || file.endsWith('.woff2')) {
    cpSync(join('dist/assets', file), join(outDir, 'assets', file));
  }
}
console.log(`Standalone pronto em ${outDir} (index.html ${(html.length / 1024).toFixed(0)} kB, script clássico no fim do body)`);
