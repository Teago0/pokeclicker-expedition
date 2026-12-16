/** QA revisão 13: Mega centrada sem quadrado + contraste da roleta. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao13_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao13-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const errors = []; const log = {};
async function boot(page) {
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
  await page.getByText(/Professor Carvalho/).waitFor();
  await page.getByRole('button', { name: /Charmander/ }).click();
  await page.waitForTimeout(500);
  const skip = page.getByRole('button', { name: 'Pular tutorial' });
  if (await skip.count()) await skip.click();
  await page.waitForTimeout(500);
}
async function adm(page, mobile) {
  const ball = page.getByRole('button', { name: 'Pokébola' });
  for (let i = 0; i < 5; i++) await ball.click();
  if (mobile) await page.locator('.bottom-nav button[data-label="Menu"]').click();
  else await page.getByRole('tab', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Kit Mega completo' }).click();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
  await page.waitForTimeout(400);
  if (mobile) await page.locator('.bottom-nav button[data-label="Batalha"]').click().catch(() => {});
  else await page.getByRole('tab', { name: 'Equipe' }).click();
  await page.waitForTimeout(300);
}
const centers = (page) => page.evaluate(() => {
  const c = (sel) => { const el = document.querySelector(sel); if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), opacity: getComputedStyle(el).opacity }; };
  return { stage: c('.mega-stage'), charge: c('.mega-charge-sprite'), ball: c('.mega-black-ball'),
    reveal: c('.mega-reveal .pokemon-sprite'),
    revealFilter: document.querySelector('.mega-reveal .pokemon-sprite') ? getComputedStyle(document.querySelector('.mega-reveal .pokemon-sprite')).filter : null };
});
async function megaShots(page, prefix) {
  const btn = page.getByRole('button', { name: /Mega Evoluir/ }).first();
  await btn.click({ force: true });
  await page.waitForTimeout(200);
  log[prefix + 'Charge'] = await centers(page);
  await page.screenshot({ path: join(shotsDir, `${prefix}-mega-carga.png`) });
  await page.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 1450; })); await page.waitForTimeout(200);
  log[prefix + 'Ball'] = await centers(page);
  await page.screenshot({ path: join(shotsDir, `${prefix}-mega-bola.png`) });
  await page.evaluate(() => document.getAnimations().forEach((a) => { a.currentTime = 2750; })); await page.waitForTimeout(250);
  log[prefix + 'Reveal'] = await centers(page);
  await page.screenshot({ path: join(shotsDir, `${prefix}-mega-revelacao.png`) });
  await page.evaluate(() => document.getAnimations().forEach((a) => a.play())); await page.waitForTimeout(2200);
  log[prefix + 'OverlayGone'] = (await page.locator('.mega-cinematic').count()) === 0;
}
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await boot(page); await adm(page, false);
  await megaShots(page, '00-desktop');
  // Roleta: gira grátis e fotografa o resumo
  await page.getByRole('button', { name: /Roleta/ }).first().click();
  await page.waitForTimeout(400);
  const free = page.getByRole('button', { name: /Giro grátis/ });
  if (await free.isEnabled().catch(() => false)) { await free.click(); await page.evaluate(() => document.getAnimations().forEach((a) => a.play())); await page.waitForTimeout(2200); }
  log.roulette = await page.evaluate(() => {
    const li = document.querySelector('.summary-list li, .prize-legend li');
    return { summary: document.querySelector('.summary-list')?.textContent.replace(/\s+/g, ' ').trim().slice(0, 200) ?? null,
      liColor: li ? getComputedStyle(li).color : null };
  });
  await page.screenshot({ path: join(shotsDir, '01-desktop-roleta.png') });
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await boot(page); await adm(page, true);
  await megaShots(page, '02-mobile');
  log.mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  await page.close();
}
log.errors = errors;
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify(log, null, 2));
console.log(JSON.stringify(log, null, 2));
await browser.close();
if (errors.length) process.exit(1);
