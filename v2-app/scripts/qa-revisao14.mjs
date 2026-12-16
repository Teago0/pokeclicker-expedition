/** QA revisão 14: Menu alinhado, placa do parceiro no ginásio, Mega na
 *  Pokédex (off/cinemática/on), título/favicon, wheel dos talentos e
 *  grounded x levitador. Desktop + mobile, sobre o standalone file://. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao14_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao14-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const errors = [];
const log = {};

async function boot(page) {
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
  await page.getByText(/Professor Carvalho/).waitFor();
  await page.getByRole('button', { name: /Charmander/ }).click();
  await page.waitForTimeout(500);
  const skip = page.getByRole('button', { name: 'Pular tutorial' });
  if (await skip.count()) await skip.click();
  await page.waitForTimeout(600);
}

/** ADM (5 cliques na Pokébola): kit Mega + mapa aberto + parceiro forte. */
async function adm(page, mobile) {
  const ball = page.getByRole('button', { name: 'Pokébola' });
  for (let i = 0; i < 5; i++) await ball.click();
  if (mobile) await page.locator('.bottom-nav button[data-label="Menu"]').click();
  else await page.getByRole('tab', { name: 'Menu' }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Kit Mega completo' }).click();
  await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
  for (let i = 0; i < 9; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
  await page.waitForTimeout(400);
}

async function run(viewport, prefix, mobile) {
  const page = await browser.newPage({ viewport });
  await boot(page);
  log[prefix + 'Title'] = await page.title();
  log[prefix + 'Favicon'] = await page.evaluate(() =>
    document.querySelector('link[rel="icon"]')?.getAttribute('href')?.slice(0, 30));
  await adm(page, mobile);

  // 1) Menu alinhado
  if (mobile) await page.locator('.bottom-nav button[data-label="Menu"]').click();
  else await page.getByRole('tab', { name: 'Menu' }).click();
  await page.waitForTimeout(400);
  log[prefix + 'MenuButtons'] = await page.evaluate(() =>
    [...document.querySelectorAll('.menu-action')].map((b) => {
      const r = b.getBoundingClientRect();
      return { label: b.textContent.trim(), x: Math.round(r.x), w: Math.round(r.width) };
    }));
  await page.screenshot({ path: join(shotsDir, `${prefix}-menu.png`) });

  // 3) Placa do parceiro no ginásio (Jornada -> Pewter)
  if (mobile) await page.locator('.bottom-nav button[data-label="Jornada"]').click();
  else await page.getByRole('tab', { name: 'Jornada' }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /Ginásio de Pewter/ }).first().click();
  await page.waitForTimeout(3800); // avisos de captura saem da frente
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  log[prefix + 'PartnerPlate'] = await page.evaluate(() => {
    const plate = document.querySelector('.partner-plate .hp-plate');
    const foe = document.querySelector('.enemy-plate .hp-plate');
    const rect = (el) => el ? { w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) } : null;
    return {
      partner: rect(plate), foe: rect(foe),
      hpLabels: plate ? plate.querySelectorAll('.plate-hp-label').length : 0,
      hpLabelFont: plate ? getComputedStyle(plate.querySelector('.plate-hp-label')).fontSize : null,
      expVisible: !!plate?.querySelector('.plate-exp-bar'),
      partnerSpriteClass: document.querySelector('.partner-sprite')?.className,
      partnerAnimation: getComputedStyle(document.querySelector('.partner-sprite')).animationName,
      enemyClass: document.querySelector('.enemy-sprite .pokemon-sprite')?.className,
    };
  });
  await page.screenshot({ path: join(shotsDir, `${prefix}-ginasio-placa-parceiro.png`) });

  // 5) Pokédex: encontra Mewtwo (Caverna de Cerulean) e abre o detalhe
  if (mobile) await page.locator('.bottom-nav button[data-label="Jornada"]').click();
  else await page.getByRole('tab', { name: 'Jornada' }).click();
  await page.waitForTimeout(400);
  for (let i = 0; i < 40; i++) {
    await page.getByRole('button', { name: /Caverna de Cerulean/ }).first().click();
    await page.waitForTimeout(350);
    const enemy = await page.evaluate(() =>
      document.querySelector('.enemy-plate .plate-species')?.textContent.trim());
    if (enemy && enemy.includes('Mewtwo')) break;
    if (mobile) await page.locator('.bottom-nav button[data-label="Jornada"]').click();
    else await page.getByRole('tab', { name: 'Jornada' }).click();
    await page.waitForTimeout(250);
  }
  if (mobile) await page.locator('.bottom-nav button[data-label="Pokédex"]').click();
  else await page.getByRole('tab', { name: 'Pokédex' }).click();
  await page.waitForTimeout(400);
  await page.locator('.dex-cell', { hasText: 'Charizard' }).first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(shotsDir, `${prefix}-pokedex-mega-off.png`) });
  await page.locator('.dex-mega-toggle').click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(shotsDir, `${prefix}-pokedex-mega-cinematica.png`) });
  const skipBtn = page.getByRole('button', { name: 'Pular animação' });
  if (await skipBtn.count()) await skipBtn.click();
  await page.waitForTimeout(700);
  log[prefix + 'DexMega'] = await page.evaluate(() => ({
    name: document.querySelector('.dex-detail-name')?.textContent.trim(),
    sprite: document.querySelector('.dex-detail-sprite .pokemon-sprite')?.getAttribute('src')?.slice(-30),
    glow: document.querySelector('.dex-detail-sprite .pokemon-sprite')?.className,
  }));
  await page.screenshot({ path: join(shotsDir, `${prefix}-pokedex-mega-on.png`) });
  await page.getByRole('button', { name: 'Desativar Mega' }).click();
  await page.waitForTimeout(400);
  log[prefix + 'DexMegaOffName'] = await page.evaluate(() =>
    document.querySelector('.dex-detail-name')?.textContent.trim());

  // 6) Wheel dos talentos sem scrollar (Progresso no topo)
  const progress = page.getByRole('button', { name: /Progresso/ }).first();
  if (await progress.count()) {
    await progress.click().catch(() => {});
    await page.waitForTimeout(500);
    const map = page.locator('.talent-map');
    if (await map.count()) {
      await map.scrollIntoViewIfNeeded().catch(() => {});
      const before = await page.evaluate(() => ({
        y: window.scrollY,
        panelY: document.querySelector('.panel')?.scrollTop ?? 0,
        transform: document.querySelector('.talent-map-inner')?.style.transform,
      }));
      const box = await map.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.wheel(0, -600);
        await page.waitForTimeout(400);
      }
      const after = await page.evaluate(() => ({
        y: window.scrollY,
        panelY: document.querySelector('.panel')?.scrollTop ?? 0,
        transform: document.querySelector('.talent-map-inner')?.style.transform,
      }));
      log[prefix + 'TalentWheel'] = { before, after };
      await page.screenshot({ path: join(shotsDir, `${prefix}-talentos-wheel.png`) });
    }
  }
  log[prefix + 'OverflowX'] = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth);
  await page.close();
}

await run({ width: 1366, height: 768 }, '00-desktop', false);
await run({ width: 390, height: 844 }, '01-mobile', true);
await browser.close();
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors }, null, 2));
console.log(JSON.stringify({ log, errors }, null, 2));
