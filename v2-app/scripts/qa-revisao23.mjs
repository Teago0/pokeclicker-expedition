/** QA revisão 23: PR #24 mobile + sprites restaurados (costas/ícones/databox).
 * Abre o standalone podado (só frente/itens em disco, como a raiz
 * publicada): subconjuntos embutidos têm que carregar sem arquivo. */
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
const dir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao23_jogar');
const shots = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao23-screenshots');
mkdirSync(shots, { recursive: true });
const exe = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const errors = []; const failed = [];
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
await page.goto(`file://${join(dir, 'index.html')}`);
await page.getByText(/Professor Carvalho/).waitFor();
await page.getByRole('button', { name: /Charmander/ }).click();
await page.waitForTimeout(600);
const skip = page.getByRole('button', { name: 'Pular tutorial' });
if (await skip.count()) await skip.click();
await page.waitForTimeout(800);
const audit = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('img')];
  return {
    total: imgs.length,
    broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(0, 80)),
    partner: document.querySelector('.partner-sprite')?.getAttribute('src')?.slice(0, 30),
    tabIcons: [...document.querySelectorAll('.tab-icon')].map((i) => i.naturalWidth),
    databox: document.querySelector('img.databox-sprite')?.naturalWidth,
  };
});
await page.screenshot({ path: join(shots, 'desktop-parceiro-costas-icones.png') });
console.log(JSON.stringify({ audit, errors, failed: failed.slice(0, 10) }, null, 2));
await browser.close();
if (errors.length || audit.broken.length || audit.tabIcons.some((w) => !w) || !audit.databox) process.exit(1);
