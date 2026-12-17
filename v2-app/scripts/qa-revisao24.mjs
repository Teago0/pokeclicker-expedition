/** QA revisão 24: GIFs animados de volta (anim/*.txt -> blob) + fontes
 * embutidas. Serve /tmp/qa24 como o Pages: /pokeclicker-expedition/v2/
 * com index/assets/anim, sem pasta de sprites. */
import { existsSync, mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
const root = '/tmp/qa24';
const shots = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao24-screenshots');
mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain' };
// Chromium local não alcança 127.0.0.1: serve a árvore por interceptação
// de rota, com as mesmas URLs do Pages.
async function serve(route) {
  const path = decodeURIComponent(new URL(route.request().url()).pathname);
  const file = join(root, path.endsWith('/') ? `${path}index.html` : path);
  try {
    const body = await readFile(file);
    await route.fulfill({ status: 200, contentType: types[extname(file)] ?? 'application/octet-stream', body });
  } catch {
    await route.fulfill({ status: 404, body: 'not found' });
  }
}
const exe = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const errors = [];
const failed = [];
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => {
  if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
});
await page.route('https://qa.local/**', serve);
await page.goto('https://qa.local/pokeclicker-expedition/v2/');
await page.getByText(/Professor Carvalho/).waitFor();
await page.getByRole('button', { name: /Charmander/ }).click();
await page.waitForTimeout(600);
const skip = page.getByRole('button', { name: 'Pular tutorial' });
if (await skip.count()) await skip.click();
// Espera o GIF do parceiro (costas) e do inimigo virarem blob animado.
await page.waitForFunction(
  () => document.querySelectorAll('img[data-animated="true"]').length >= 2,
  null,
  { timeout: 10000 },
);
await page.waitForTimeout(500);
const audit = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('img')];
  const animated = imgs.filter((i) => i.dataset.animated === 'true');
  return {
    total: imgs.length,
    broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(0, 80)),
    animatedCount: animated.length,
    animatedSrcs: animated.map((i) => i.src.slice(0, 30)),
    animatedNatural: animated.map((i) => [i.naturalWidth, i.naturalHeight]),
    fonts: [...document.fonts].map((f) => `${f.family} ${f.status}`),
  };
});
await page.screenshot({ path: join(shots, 'desktop-gifs-animados.png') });
console.log(JSON.stringify({ audit, errors, failed }, null, 2));
await browser.close();
if (errors.length || failed.length || audit.broken.length || audit.animatedCount < 2) process.exit(1);
