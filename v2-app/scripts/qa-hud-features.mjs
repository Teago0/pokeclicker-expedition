import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_visual3_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-visual3-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const log = [];
const step = (s) => { log.push(s); console.log(s); };
const errors = [];

const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await page.getByText(/Professor Carvalho/).waitFor();
step('boot file:// Professor Carvalho');
await page.getByRole('button', { name: /Charmander/ }).click();
await page.getByText('ROTA 1').first().waitFor();
await page.waitForTimeout(500);

// Captura funciona.
const capture = page.getByRole('button', { name: /Capturar/ }).first();
const before = await capture.innerText();
await capture.click();
await page.waitForTimeout(500);
step(`captura: "${before.split('\n')[0]}" -> "${(await capture.innerText()).split('\n')[0]}"`);

// Barrinha enxuta: 5 abas, sem Roleta/Progresso.
const tabs = await page.getByRole('tab').allInnerTexts();
step(`abas da direita: ${JSON.stringify(tabs)}`);
await page.screenshot({ path: join(shotsDir, '00-boot-desktop.png') });

// ADM: desbloqueia mapa + Kit Mega para Roleta/Progresso abrirem de verdade.
const ball = page.getByRole('button', { name: 'Pokébola' });
for (let i = 0; i < 5; i++) await ball.click();
await page.getByRole('tab', { name: 'Menu' }).click();
await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
await page.getByRole('button', { name: 'Kit Mega completo' }).click();
for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
step('ADM: mapa + Kit Mega + níveis');

// Topo com Roleta/Progresso destravados (print recortado do HUD).
await page.getByRole('tab', { name: 'Equipe' }).click();
await page.waitForTimeout(400);
const hud = await page.locator('.hud').boundingBox();
await page.screenshot({ path: join(shotsDir, '01-topo-roleta-progresso.png'), clip: { x: 0, y: 0, width: 1500, height: Math.ceil(hud.y + hud.height + 14) } });
step(`HUD: ${JSON.stringify(await page.locator('.hud-features').innerText())}`);

// Roleta pelo novo acesso do HUD e gira.
await page.getByRole('button', { name: /Roleta/ }).click();
await page.waitForTimeout(400);
const freeSpin = page.getByRole('button', { name: 'Giro grátis!' });
step(`roleta pelo HUD: giro grátis visível=${await freeSpin.isVisible()}`);
await freeSpin.click();
await page.waitForTimeout(1600);
step(`roleta girou; HUD agora: ${JSON.stringify(await page.locator('.hud-feature.is-roulette').innerText())}`);

// Jornada desamontoada.
await page.getByRole('tab', { name: 'Jornada' }).click();
await page.waitForTimeout(500);
const journeyGeom = await page.evaluate(() => {
  const stops = [...document.querySelectorAll('.journey-stop')].slice(0, 4).map((el) => {
    const b = el.getBoundingClientRect();
    return { h: Math.round(b.height), top: Math.round(b.top) };
  });
  const tabsEl = document.querySelector('.tabs').getBoundingClientRect();
  return { stops, tabsWidth: Math.round(tabsEl.width) };
});
step(`jornada geometria: ${JSON.stringify(journeyGeom)}`);
await page.screenshot({ path: join(shotsDir, '02-jornada-desamontoada.png') });

// Progresso pelo HUD + Mega fecha sozinha.
await page.getByRole('button', { name: /Progresso/ }).click();
await page.waitForTimeout(400);
await page.locator('.stone-card', { hasText: 'Charizardite X' }).getByRole('button', { name: 'Equipar no parceiro' }).click();
const attack = page.getByRole('button', { name: /Atacar/ }).first();
for (let i = 0; i < 40; i++) await attack.click();
await page.getByRole('button', { name: /Mega Evoluir/ }).first().click({ force: true });
await page.waitForTimeout(4200);
step(`mega fechou sozinha: overlay=${await page.locator('.mega-cinematic').count()}`);
await attack.click();
step('ataque responde após Mega');

// Mobile: HUD com Roleta/Progresso no topo, nav sem sobreposição.
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
mobile.on('console', (m) => { if (m.type() === 'error') errors.push(`mobile console: ${m.text()}`); });
await mobile.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await mobile.getByText(/Professor Carvalho/).waitFor();
await mobile.getByRole('button', { name: /Charmander/ }).click();
await mobile.waitForTimeout(600);
const mobileGeom = await mobile.evaluate(() => {
  const features = document.querySelector('.hud-features').getBoundingClientRect();
  const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
  const commands = [...document.querySelectorAll('.command-grid .command-button')].map((el) => Math.round(el.getBoundingClientRect().bottom));
  return {
    featuresTop: Math.round(features.top), featuresWidth: Math.round(features.width),
    navTop: Math.round(nav.top), commandsBottom: commands,
    navButtons: [...document.querySelectorAll('.bottom-nav button')].map((b) => b.textContent.trim()),
  };
});
step(`mobile geometria: ${JSON.stringify(mobileGeom)}`);
await mobile.screenshot({ path: join(shotsDir, '03-mobile.png') });
await mobile.getByRole('tab', { name: 'Jornada' }).click().catch(() => step('mobile: Jornada travada no boot (esperado)'));

step(`erros de console/página: ${errors.length ? JSON.stringify(errors) : 'nenhum'}`);
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors }, null, 2));
await browser.close();
if (errors.length) process.exit(1);
