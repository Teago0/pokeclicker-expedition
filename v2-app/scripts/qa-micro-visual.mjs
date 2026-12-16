import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_visual2_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-visual2-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const log = [];
const step = (s) => { log.push(s); console.log(s); };

// --- Desktop: boot, captura, ADM, ginásio (placa + celebração), Mega ---
const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await page.getByText(/Professor Carvalho/).waitFor();
step('boot file:// Professor Carvalho');
await page.getByRole('button', { name: /Charmander/ }).click();
await page.getByText('ROTA 1').first().waitFor();
await page.waitForTimeout(600);
const capture = page.getByRole('button', { name: /Capturar/ }).first();
const before = await capture.innerText();
await capture.click();
await page.waitForTimeout(600);
const after = await capture.innerText();
step(`captura: "${before.split('\n')[0]}" -> "${after.split('\n')[0]}"`);
const label = await page.locator('.capture-label').count();
step(`balão de captura visível: ${label > 0}`);

const ball = page.getByRole('button', { name: 'Pokébola' });
for (let i = 0; i < 5; i++) await ball.click();
await page.getByRole('tab', { name: 'Menu' }).click();
await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
await page.getByRole('button', { name: 'Kit Mega completo' }).click();
step('ADM: mapa, nível, Kit Mega');

await page.getByRole('tab', { name: 'Jornada' }).click();
await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).first().click();
await page.waitForTimeout(600);
const plateText = await page.locator('.partner-plate .hp-plate').innerText().catch(() => 'AUSENTE');
step(`placa parceiro no ginásio (sem desafiar): ${JSON.stringify(plateText)}`);
// Capturar no ginásio até sair celebração de nova espécie (toast na arena).
let celebrated = false;
for (let i = 0; i < 14 && !celebrated; i++) {
  const cap = page.getByRole('button', { name: /Capturar/ }).first();
  if ((await cap.innerText()).includes('×0')) break;
  await cap.click();
  await page.waitForTimeout(450);
  celebrated = (await page.locator('.stage-notices .celebration').count()) > 0;
}
step(`celebração na arena: ${celebrated}`);
const geom = await page.evaluate(() => {
  const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom), right: Math.round(b.right) }; };
  const overlap = (a, b) => a && b && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
  const notices = r('.stage-notices');
  const attack = [...document.querySelectorAll('.command-grid .command-button')].map((el) => { const b = el.getBoundingClientRect(); return { text: el.textContent.slice(0, 18), x: Math.round(b.x), y: Math.round(b.y), right: Math.round(b.right), bottom: Math.round(b.bottom) }; });
  return {
    notices,
    partnerPlate: r('.partner-plate'),
    routeCard: r('.stage-route-card'),
    stage: r('.stage'),
    commands: attack,
    noticesOverlapCommands: attack.some((c) => overlap(notices, c)),
    plateOverlapRouteCard: overlap(r('.partner-plate'), r('.stage-route-card')),
  };
});
step(`geometria ginásio: ${JSON.stringify(geom)}`);
await page.screenshot({ path: join(shotsDir, '01-ginasio-placa-parceiro-toast-arena.png') });
step('print 01 ginásio');

// Mega fecha sozinha.
await page.getByRole('tab', { name: 'Progresso' }).click();
await page.locator('.stone-card', { hasText: 'Charizardite X' }).getByRole('button', { name: 'Equipar no parceiro' }).click();
const attack = page.getByRole('button', { name: /Atacar/ }).first();
for (let i = 0; i < 40; i++) await attack.click();
await page.getByRole('button', { name: /Mega Evoluir/ }).first().click({ force: true });
await page.locator('.cinematic').waitFor({ timeout: 3000 });
step('Mega: cinemática abriu');
await page.locator('.cinematic').waitFor({ state: 'detached', timeout: 9000 });
step('Mega: fechou sozinha, controle devolvido');
await attack.click();
step('ataque responde após Mega');
await page.close();

// --- Mobile: comandos acima da nav, sem sobreposição ---
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
mob.on('console', (m) => { if (m.type() === 'error') errors.push(`mobile console: ${m.text()}`); });
await mob.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await mob.getByText(/Professor Carvalho/).waitFor();
await mob.getByRole('button', { name: /Squirtle/ }).click();
await mob.waitForTimeout(700);
await mob.evaluate(() => document.querySelector('.command-grid')?.scrollIntoView({ block: 'end' }));
await mob.waitForTimeout(500);
const mobGeom = await mob.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { text: el.textContent.trim().slice(0, 22), y: Math.round(b.y), bottom: Math.round(b.bottom) }; };
  const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
  const cmds = [...document.querySelectorAll('.command-grid .command-button')].map(r);
  return {
    navTop: Math.round(nav.top), navHeight: Math.round(nav.height),
    commands: cmds,
    allAboveNav: cmds.every((c) => c.bottom <= nav.top + 1),
    shellPaddingBottom: getComputedStyle(document.querySelector('.game-shell')).paddingBottom,
  };
});
step(`geometria mobile: ${JSON.stringify(mobGeom)}`);
await mob.screenshot({ path: join(shotsDir, '02-mobile-sem-sobreposicao.png') });
step('print 02 mobile');
await mob.close();
await browser.close();
step(`erros de console/página: ${errors.length ? JSON.stringify(errors) : 'nenhum'}`);
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors }, null, 2));
