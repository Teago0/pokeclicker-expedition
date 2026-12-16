import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_visual4_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-visual4-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const log = [];
const step = (s) => { log.push(s); console.log(s); };
const errors = [];

/** Geometria real: pés do conteúdo vs centro da elipse, centro x vs centro x. */
async function geometry(page, label) {
  const g = await page.evaluate(() => {
    const measure = (standSel, platformSel) => {
      const platform = document.querySelector(platformSel)?.getBoundingClientRect();
      const anchor = document.querySelector(`${standSel} .sprite-anchor`);
      const img = anchor?.querySelector('img')?.getBoundingClientRect();
      if (!platform || !img || !anchor) return null;
      const dx = Number(anchor.getAttribute('data-anchor-dx'));
      const dy = Number(anchor.getAttribute('data-anchor-dy'));
      // O rect da img já inclui o translate do anchor: pés do conteúdo =
      // img.bottom - dy (o vazio transparente que foi compensado);
      // centro do conteúdo = centro da img - dx.
      const feetY = img.bottom - (dy / 100) * img.height;
      const contentCx = img.x + img.width / 2 - (dx / 100) * img.width;
      return {
        platform: { x: Math.round(platform.x), y: Math.round(platform.y), w: Math.round(platform.width), h: Math.round(platform.height), cx: Math.round(platform.x + platform.width / 2), cy: Math.round(platform.y + platform.height / 2) },
        feetY: Math.round(feetY),
        contentCx: Math.round(contentCx),
        feetMinusPlatformCenterY: Math.round(feetY - (platform.y + platform.height / 2)),
        centerXDiff: Math.round(contentCx - (platform.x + platform.width / 2)),
        anchorDxPercent: dx,
        anchorDyPercent: dy,
      };
    };
    const enemy = measure('.enemy-sprite', '.enemy-platform');
    const partner = measure('.partner-stand', '.partner-platform');
    const ep = document.querySelector('.enemy-platform')?.getBoundingClientRect();
    const pp = document.querySelector('.partner-platform')?.getBoundingClientRect();
    const intersect = ep && pp
      ? Math.max(0, Math.min(ep.right, pp.right) - Math.max(ep.left, pp.left)) *
        Math.max(0, Math.min(ep.bottom, pp.bottom) - Math.max(ep.top, pp.top))
      : null;
    return { enemy, partner, platformIntersectionArea: intersect === null ? null : Math.round(intersect) };
  });
  step(`${label} geometria: ${JSON.stringify(g)}`);
  return g;
}

const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await page.getByText(/Professor Carvalho/).waitFor();
step('boot file:// Professor Carvalho');
await page.getByRole('button', { name: /Charmander/ }).click();
await page.getByText('ROTA 1').first().waitFor();
await page.waitForTimeout(600);
await geometry(page, 'desktop rota1');
await page.screenshot({ path: join(shotsDir, '00-desktop-combate.png') });

// Captura continua funcionando.
const capture = page.getByRole('button', { name: /Capturar/ }).first();
const before = await capture.innerText();
await capture.click();
await page.waitForTimeout(500);
step(`captura: "${before.split('\n')[0]}" -> "${(await capture.innerText()).split('\n')[0]}"`);

// ADM: mapa + Kit Mega + níveis para ginásio (Geodude) e Mega em campo.
const ball = page.getByRole('button', { name: 'Pokébola' });
for (let i = 0; i < 5; i++) await ball.click();
await page.getByRole('tab', { name: 'Menu' }).click();
await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
await page.getByRole('button', { name: 'Kit Mega completo' }).click();
for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
step('ADM: mapa + Kit Mega + níveis');

await page.getByRole('tab', { name: 'Jornada' }).click();
await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).click();
await page.waitForTimeout(700);
await geometry(page, 'desktop ginasio');
await page.screenshot({ path: join(shotsDir, '01-desktop-ginasio.png') });

// Mega em campo com brilho no contorno.
await page.getByRole('button', { name: /Progresso/ }).click();
await page.waitForTimeout(400);
await page.locator('.stone-card', { hasText: 'Charizardite X' }).getByRole('button', { name: 'Equipar no parceiro' }).click();
const attack = page.getByRole('button', { name: /Atacar/ }).first();
for (let i = 0; i < 40; i++) await attack.click();
await page.getByRole('button', { name: /Mega Evoluir/ }).first().click({ force: true });
await page.waitForTimeout(4200);
step(`mega fechou sozinha: overlay=${await page.locator('.mega-cinematic').count()}`);
await geometry(page, 'desktop mega-campo');
await page.screenshot({ path: join(shotsDir, '02-mega-em-campo.png') });
await attack.click();
step('ataque responde após Mega');

// Mobile: plataformas separadas, sprites encaixados.
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
mobile.on('console', (m) => { if (m.type() === 'error') errors.push(`mobile console: ${m.text()}`); });
await mobile.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await mobile.getByText(/Professor Carvalho/).waitFor();
await mobile.getByRole('button', { name: /Charmander/ }).click();
await mobile.waitForTimeout(700);
await geometry(mobile, 'mobile rota1');
await mobile.screenshot({ path: join(shotsDir, '03-mobile-combate.png') });

step(`erros de console/página: ${errors.length ? JSON.stringify(errors) : 'nenhum'}`);
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors }, null, 2));
await browser.close();
if (errors.length) process.exit(1);
