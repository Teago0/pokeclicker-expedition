/** QA revisão 7: databox sem cunha, gaps do topo medidos. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao7_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao7-screenshots');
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
// Overflow do databox: todo filho visível dentro do retângulo da placa.
const measurePlates = (page) => page.evaluate(() => [...document.querySelectorAll('.hp-plate.databox')].map((plate) => {
  const pr = plate.getBoundingClientRect();
  const kids = [...plate.querySelectorAll('.plate-species, .plate-level, .plate-hp-bar, .plate-hp-text')]
    .map((el) => {
      const r = el.getBoundingClientRect();
      return {
        cls: el.className, text: el.textContent.trim(),
        inside: r.left >= pr.left - 1 && r.right <= pr.right + 1 && r.top >= pr.top - 1 && r.bottom <= pr.bottom + 1,
        rightGap: Math.round(pr.right - r.right),
      };
    });
  return { plate: plate.textContent.replace(/\s+/g, ' ').trim(), w: Math.round(pr.width), h: Math.round(pr.height), kids };
}));


// Gaps do topo: tela -> carcaça -> HUD -> palco -> databox/rota.
const measureTopGaps = (page) => page.evaluate(() => {
  const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top + window.scrollY), bottom: Math.round(b.bottom + window.scrollY), left: Math.round(b.left) }; };
  const shell = r('.game-shell'), hud = r('.hud'), stage = r('.stage'), foe = r('.enemy-plate'), route = r('.stage-route-card');
  return { shellTop: shell?.top, hudTopGap: hud && shell ? hud.top - shell.top : null,
    stageTopGap: stage && hud ? stage.top - hud.bottom : null,
    foeTopGap: foe && stage ? foe.top - stage.top : null,
    routeTopGap: route && stage ? route.top - stage.top : null };
});

// Desktop
{
  const page = await browser.newPage({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 2 });
  await boot(page);
  step('desktop boot');
  await page.locator('.enemy-plate').screenshot({ path: join(shotsDir, '09-databox-hp-cheio.png') });
  step('databox HP cheio fotografado');
  const capture = page.getByRole('button', { name: /Capturar/ }).first();
  const before = await capture.innerText();
  await capture.click();
  await page.waitForTimeout(1050); // bola assentada, no wobble
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200); await page.screenshot({ path: join(shotsDir, '05-desktop-captura-wobble.png') });
  await page.waitForTimeout(900);
  step(`captura: ${before.split('\n')[0]} -> ${(await capture.innerText()).split('\n')[0]}`);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200); await page.screenshot({ path: join(shotsDir, '00-desktop-batalha.png') });
  await page.locator('.enemy-plate').screenshot({ path: join(shotsDir, '08-databox-ampliado.png') });
  step(`desktop gaps topo: ${JSON.stringify(await measureTopGaps(page))}`);
  step(`desktop databox: ${JSON.stringify(await measurePlates(page))}`);
  await admUnlock(page, false);
  // Floresta de Viridian
  await page.getByRole('tab', { name: 'Jornada' }).click();
  await page.waitForTimeout(300);
  await page.locator('.journey-stop', { hasText: 'Floresta de Viridian' }).click();
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200); await page.screenshot({ path: join(shotsDir, '01-desktop-floresta.png') });
  step('desktop floresta');
  // Ginásio de Pewter (placas dos dois lados)
  await page.getByRole('tab', { name: 'Jornada' }).click();
  await page.waitForTimeout(300);
  await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).click();
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200); await page.screenshot({ path: join(shotsDir, '02-desktop-ginasio.png') });
  step(`desktop ginásio databox: ${JSON.stringify(await measurePlates(page))}`);
  for (const [tab, file] of [['Equipe', '03-desktop-equipe.png'], ['Jornada', '04-desktop-jornada.png']]) {
    await page.getByRole('tab', { name: tab }).click();
    await page.waitForTimeout(450);
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200); await page.screenshot({ path: join(shotsDir, file) });
    step(`desktop ${tab}`);
  }
  // Mega fecha sozinha
  await page.getByRole('tab', { name: 'Equipe' }).click();
  await page.waitForTimeout(300);
  const mega = page.getByRole('button', { name: /Mega Evoluir/ }).first();
  if (await mega.isEnabled().catch(() => false)) {
    await mega.click({ force: true }); // botão pulsante nunca fica "stable"
    await page.waitForTimeout(4200);
    step(`mega overlay fechou: ${(await page.locator('.mega-cinematic').count()) === 0}`);
  } else step('mega não habilitada neste estado (sem clique)');
  await page.close();
}

// Mobile larguras reais
for (const w of [360, 390, 412]) {
  const page = await browser.newPage({ viewport: { width: w, height: 844 } });
  await boot(page);
  await admUnlock(page, true);
  await page.locator('.bottom-nav button[data-label="Batalha"]').click();
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
  if (w === 390) await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200); await page.screenshot({ path: join(shotsDir, '06-mobile-batalha.png') });
  step(`mobile ${w} gaps topo: ${JSON.stringify(await measureTopGaps(page))}`);
  step(`mobile ${w} databox: ${JSON.stringify(await measurePlates(page))}`);
  step(`mobile ${w} docScroll=${await page.evaluate(() => document.documentElement.scrollWidth)} inner=${w}`);
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await boot(page);
  await admUnlock(page, true);
  await page.locator('.bottom-nav button[data-label="Jornada"]').click();
  await page.waitForTimeout(400);
  await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).click();
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200); await page.screenshot({ path: join(shotsDir, '07-mobile-ginasio.png') });
  step(`mobile ginásio databox: ${JSON.stringify(await measurePlates(page))}`);
  await page.close();
}

step(`erros: ${JSON.stringify(errors)}`);
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors }, null, 2));
await browser.close();
if (errors.length) process.exit(1);
