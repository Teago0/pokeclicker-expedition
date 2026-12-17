/** QA revisão 16 (auditoria Lotes 1+2): desktop+mobile sobre standalone. */
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
const dir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao16_jogar');
const shots = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao16-screenshots');
mkdirSync(shots, { recursive: true });
const exe = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const errors = []; const log = {};
async function boot(page, name) {
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`file://${join(dir, 'index.html')}`);
  await page.getByText(/Professor Carvalho/).waitFor();
  await page.screenshot({ path: join(shots, `${name}-inicial-sem-shiny-falso.png`) });
  await page.getByRole('button', { name: /Charmander/ }).click();
  await page.waitForTimeout(400);
  const skip = page.getByRole('button', { name: 'Pular tutorial' });
  if (await skip.count()) await skip.click();
  await page.waitForTimeout(500);
}
async function admUnlock(page, mobile) {
  const ball = page.getByRole('button', { name: 'Pokébola' });
  for (let i = 0; i < 5; i++) await ball.click();
  if (mobile) await page.locator('.bottom-nav button[data-label="Menu"]').click();
  else await page.getByRole('tab', { name: 'Menu' }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
  await page.waitForTimeout(300);
}
for (const [name, viewport, mobile] of [
  ['desktop', { width: 1366, height: 768 }, false],
  ['mobile390', { width: 390, height: 844 }, true],
]) {
  const page = await browser.newPage({ viewport });
  await boot(page, name);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: join(shots, `${name}-batalha.png`) });
  log[name + 'ScrollY'] = await page.evaluate(() => window.scrollY);
  if (mobile) {
    await page.locator('.bottom-nav button[data-label="Mochila"]').click();
    await page.waitForTimeout(900);
    log.mobilePanelTop = await page.evaluate(() =>
      Math.round(document.querySelector('.side-column').getBoundingClientRect().top));
    await page.screenshot({ path: join(shots, 'mobile390-aba-mochila-painel.png') });
    await page.locator('.bottom-nav button[data-label="Batalha"]').click();
    await page.waitForTimeout(900);
  }
  await admUnlock(page, mobile);
  if (mobile) await page.locator('.bottom-nav button[data-label="Jornada"]').click();
  else await page.getByRole('tab', { name: 'Jornada' }).click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /Ginásio de Pewter/ }).first().click();
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  log[name + 'RouteCardVisible'] = await page.evaluate(() => {
    const el = document.querySelector('.stage-route-card');
    return el ? getComputedStyle(el).display !== 'none' : false;
  });
  await page.screenshot({ path: join(shots, `${name}-ginasio.png`) });
  const challenge = page.getByRole('button', { name: /Desafiar Brock/ });
  if (await challenge.count()) {
    await challenge.click();
    await page.waitForTimeout(700);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(shots, `${name}-chefe-timer.png`) });
  }
  await page.close();
}
await browser.close();
console.log(JSON.stringify({ log, errors }, null, 1));
