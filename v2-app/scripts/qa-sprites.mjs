import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_sprites_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-sprites-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const log = [];
const step = (s) => { log.push(s); console.log(s); };
const errors = [];

async function boot(page) {
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
  await page.getByText(/Professor Carvalho/).waitFor();
  await page.getByRole('button', { name: /Charmander/ }).click();
  await page.waitForTimeout(600);
}
async function admUnlock(page, mobile) {
  const ball = page.getByRole('button', { name: 'Pokébola' });
  for (let i = 0; i < 5; i++) await ball.click();
  if (mobile) await page.locator('.bottom-nav button[data-label="Menu"]').click();
  else await page.getByRole('tab', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
  await page.getByRole('button', { name: 'Kit Mega completo' }).click();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
  await page.waitForTimeout(400);
}
const measure = (page) => page.evaluate(() => {
  const meas = (sel) => [...document.querySelectorAll(sel)]
    .filter((el) => el.getBoundingClientRect().width > 0)
    .map((el) => {
      const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      return { label: el.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height),
        scrollW: el.scrollWidth, clientW: el.clientWidth, clip: cs.clipPath };
    });
  const plates = [...document.querySelectorAll('.hp-plate.databox')].map((el) => el.textContent.replace(/\s+/g, ' ').trim());
  return { tabs: meas('.angular-tab'), nav: meas('.bottom-nav button'), plates,
    docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth };
});

// Desktop
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
  await boot(page);
  step('desktop boot');
  // captura
  const capture = page.getByRole('button', { name: /Capturar/ }).first();
  const before = await capture.innerText();
  await capture.click(); await page.waitForTimeout(600);
  step(`captura: ${before.split('\n')[0]} -> ${(await capture.innerText()).split('\n')[0]}`);
  await page.screenshot({ path: join(shotsDir, '00-desktop-batalha.png') });
  await admUnlock(page, false);
  for (const [tab, file] of [['Equipe', '01-desktop-equipe.png'], ['Mochila', '02-desktop-mochila.png'],
    ['Pokédex', '03-desktop-pokedex.png'], ['Jornada', '04-desktop-jornada.png'], ['Menu', '05-desktop-menu.png']]) {
    await page.getByRole('tab', { name: tab }).click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: join(shotsDir, file) });
    step(`desktop ${tab}`);
  }
  // ginásio: viajar para Pewter pela Jornada
  await page.getByRole('tab', { name: 'Jornada' }).click();
  await page.waitForTimeout(300);
  await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(shotsDir, '06-desktop-ginasio.png') });
  step(`desktop ginásio placas: ${JSON.stringify((await measure(page)).plates)}`);
  step(`desktop medidas: ${JSON.stringify(await measure(page))}`);
  await page.close();
}

// Mobile larguras reais
for (const w of [360, 390, 412]) {
  const page = await browser.newPage({ viewport: { width: w, height: 844 } });
  await boot(page);
  await admUnlock(page, true);
  await page.locator('.bottom-nav button[data-label="Batalha"]').click();
  await page.waitForTimeout(500);
  if (w === 390) { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300); await page.screenshot({ path: join(shotsDir, '07-mobile-batalha.png') }); }
  await page.locator('.bottom-nav button[data-label="Jornada"]').click();
  await page.waitForTimeout(500);
  if (w === 390) await page.screenshot({ path: join(shotsDir, '08-mobile-jornada.png') });
  const m = await measure(page);
  step(`mobile ${w}px docScroll=${m.docScrollW} nav=${JSON.stringify(m.nav)}`);
  if (w === 390) {
    await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).click();
    await page.locator('.bottom-nav button[data-label="Batalha"]').click();
    await page.waitForTimeout(600);
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
    await page.screenshot({ path: join(shotsDir, '09-mobile-ginasio.png') });
    step(`mobile ginásio placas: ${JSON.stringify((await measure(page)).plates)}`);
    await page.locator('.bottom-nav button[data-label="Equipe"]').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(shotsDir, '10-mobile-equipe.png') });
  }
  await page.close();
}

step(`erros de console/página: ${errors.length ? errors.join(' | ') : 'nenhum'}`);
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors }, null, 2));
await browser.close();
if (errors.length) process.exit(1);
