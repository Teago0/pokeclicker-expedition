/** QA revisão 12: sprites animados Gen V + tela de detalhe da Pokédex. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao12_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao12-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const errors = [];
const log = {};
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await page.getByText(/Professor Carvalho/).waitFor();
await page.getByRole('button', { name: /Charmander/ }).click();
await page.waitForTimeout(500);
const skip = page.getByRole('button', { name: 'Pular tutorial' });
if (await skip.count()) await skip.click();
await page.waitForTimeout(800);

log.sprites = await page.evaluate(() => ({
  enemy: document.querySelector('.enemy-sprite img')?.getAttribute('src'),
  partner: document.querySelector('.partner-back')?.getAttribute('src'),
  enemyAnimated: document.querySelector('.enemy-sprite img')?.dataset.animated,
  partnerAnimated: document.querySelector('.partner-back')?.dataset.animated,
  horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
}));
// Dois frames temporizados: o GIF muda de pose entre os prints.
await page.screenshot({ path: join(shotsDir, '00-batalha-animada-frame1.png') });
await page.waitForTimeout(650);
await page.screenshot({ path: join(shotsDir, '01-batalha-animada-frame2.png') });

// Pokédex: rola a lista, clica num Pokémon de baixo, detalhe abre no palco.
await page.getByRole('tab', { name: /Pokédex/ }).click();
await page.waitForTimeout(400);
log.listScrollBefore = await page.evaluate(() => {
  const grid = document.querySelector('.dex-grid');
  const panel = document.querySelector('.panel');
  const scroller = [grid, panel].find((el) => el && el.scrollHeight > el.clientHeight);
  if (scroller) scroller.scrollTop = 600;
  return scroller ? { cls: scroller.className, top: scroller.scrollTop } : null;
});
await page.evaluate(() => {
  const cells = [...document.querySelectorAll('.dex-cell')];
  cells.find((c) => c.textContent.includes('#004'))?.click();
});
await page.waitForTimeout(900);
log.dexDetail = await page.evaluate(() => ({
  present: !!document.querySelector('.dex-detail-screen'),
  stageGone: !document.querySelector('.stage'),
  listStillMounted: !!document.querySelector('.dex-grid'),
  img: document.querySelector('.dex-detail-sprite img')?.getAttribute('src'),
  text: document.querySelector('.dex-detail-screen')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 300),
}));
await page.screenshot({ path: join(shotsDir, '02-pokedex-detalhe.png') });
await page.getByRole('button', { name: /Voltar à batalha/ }).click();
await page.waitForTimeout(500);
log.afterBack = await page.evaluate(() => ({
  stageBack: !!document.querySelector('.stage'),
  detailGone: !document.querySelector('.dex-detail-screen'),
}));
await page.screenshot({ path: join(shotsDir, '03-voltou-batalha.png') });

// Mobile
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
await mobile.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await mobile.waitForTimeout(1200);
const mSkip = mobile.getByRole('button', { name: 'Pular tutorial' });
if (await mSkip.count()) await mSkip.click().catch(() => {});
await mobile.waitForTimeout(600);
log.mobile = await mobile.evaluate(() => ({
  enemy: document.querySelector('.enemy-sprite img')?.getAttribute('src'),
  horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
}));
await mobile.screenshot({ path: join(shotsDir, '04-mobile-animado.png') });

log.errors = errors;
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify(log, null, 2));
console.log(JSON.stringify(log, null, 2));
await browser.close();
if (errors.length) process.exit(1);
