/**
 * QA da rodada de direção de arte: abre o standalone em Chromium real
 * via file://, joga o fluxo (boot → dano na floresta → ginásio → Mega
 * bola/revelação/campo → roleta → árvore → mochila), gera os prints de
 * aceite e mede arena (% do viewport) e FPS durante o combate.
 *
 * Uso: npm run build && node scripts/package-standalone.mjs <pasta> &&
 *      node scripts/qa-visual.mjs <pasta-standalone> <pasta-prints>
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = process.argv[2];
const shotsDir = process.argv[3];
if (!standaloneDir || !shotsDir) {
  console.error('Uso: node scripts/qa-visual.mjs <pasta-standalone> <pasta-prints>');
  process.exit(1);
}
mkdirSync(shotsDir, { recursive: true });

const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(
  existsSync(systemChromium) ? { executablePath: systemChromium } : {},
);
const page = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errors = [];
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});
const log = [];
const step = (name) => log.push(name);
const shot = async (name) => {
  await page.screenshot({ path: join(shotsDir, name) });
  step(`print ${name}`);
};

await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
await page.getByText(/Professor Carvalho/).waitFor();
step('boot file:// com Professor Carvalho');
await page.getByRole('button', { name: /Charmander/ }).click();
await page.getByText('ROTA 1', { exact: false }).first().waitFor();
await page.waitForTimeout(900);
const arena = await page.evaluate(() => {
  const s = document.querySelector('.stage').getBoundingClientRect();
  return {
    stage: `${Math.round(s.width)}x${Math.round(s.height)}`,
    pctViewport: +(100 * s.width * s.height / (innerWidth * innerHeight)).toFixed(1),
    docHeight: document.documentElement.scrollHeight,
  };
});
step(`arena ${JSON.stringify(arena)}`);
await shot('00-boot-arena-protagonista.png');

// Captura manual consome bola.
const capture = page.getByRole('button', { name: /Capturar/ }).first();
const before = await capture.innerText();
await capture.click();
await page.waitForTimeout(500);
step(`captura: "${before.split('\n')[0]}" lançada`);


// ADM: mapa, nível, Kit Mega (ferramenta de QA, isolada do save).
const ball = page.getByRole('button', { name: 'Pokébola' });
for (let i = 0; i < 5; i++) await ball.click();
await page.getByRole('tab', { name: 'Menu' }).click();
await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
for (let i = 0; i < 4; i++) {
  await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
}
await page.getByRole('button', { name: 'Kit Mega completo' }).click();
step('ADM: mapa desbloqueado, parceiro evoluído, Kit Mega');

// Floresta com dano flutuante + FPS amostrado durante cliques.
await page.getByRole('tab', { name: 'Jornada' }).click();
await page.locator('.journey-stop', { hasText: 'Floresta de Viridian' }).first().click();
await page.waitForTimeout(700);
const attack = page.getByRole('button', { name: /Atacar/ }).first();
const fpsPromise = page.evaluate(
  () =>
    new Promise((done) => {
      let frames = 0;
      const start = performance.now();
      const tick = () => {
        frames++;
        if (performance.now() - start < 2000) requestAnimationFrame(tick);
        else done(Math.round(frames / ((performance.now() - start) / 1000)));
      };
      requestAnimationFrame(tick);
    }),
);
for (let i = 0; i < 16; i++) {
  await attack.click();
  await page.waitForTimeout(110);
}
await shot('01-combate-floresta-dano.png');
const fps = await fpsPromise;
step(`FPS amostrado em combate (headless): ${fps}`);

// Ginásio: placa do parceiro à direita, timer sem sobreposição.
await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).first().click();
await page.waitForTimeout(500);
await page.getByRole('button', { name: /Desafiar Brock/ }).click();
await page.locator('.boss-timer').waitFor();
await page.waitForTimeout(800);
await shot('02-ginasio-placas.png');
const flee = page.getByRole('button', { name: /Fugir do chefe/ });
if (await flee.count()) await flee.click();

// Mega: bola preta sob pressão → revelação → campo com contorno.
await page.getByRole('tab', { name: 'Progresso' }).click();
await page
  .locator('.stone-card', { hasText: 'Charizardite X' })
  .getByRole('button', { name: 'Equipar no parceiro' })
  .click();
for (let i = 0; i < 40; i++) await attack.click();
await page.getByRole('button', { name: /Mega Evoluir/ }).first().click({ force: true });
await page.locator('.cinematic').waitFor({ timeout: 3000 });
// Prints determinísticos: pausa o relógio CSS nos instantes da bola sob
// pressão (fissuras abertas) e da revelação — o headless atrasa o início
// das animações e o overlay fecha em 3,3s pelo failsafe.
const freezeAt = (ms) =>
  page.evaluate((t) => {
    for (const anim of document.getAnimations()) {
      anim.pause();
      anim.currentTime = t;
    }
  }, ms);
await page.waitForTimeout(400);
await freezeAt(2050);
await page.waitForTimeout(120);
await shot('03-mega-bola-preta-fissuras.png');
const partnerHidden = await page.evaluate(
  () => document.querySelector('.partner-stand')?.classList.contains('is-hidden-by-mega'),
);
step(`parceiro oculto no palco durante a cinemática: ${partnerHidden}`);
await freezeAt(2680);
await page.waitForTimeout(120);
await shot('04-mega-revelacao.png');
await page.evaluate(() => {
  for (const anim of document.getAnimations()) anim.play();
});
await page.locator('.cinematic').waitFor({ state: 'detached', timeout: 8000 });
step('Mega fechou sozinha sob o failsafe');
await attack.click();
await page.waitForTimeout(600);
await shot('05-mega-em-campo.png');

// Roleta, árvore e mochila com a mesma identidade.
await page.getByRole('tab', { name: 'Roleta' }).click();
await page.waitForTimeout(700);
await shot('06-roleta.png');
await page.getByRole('tab', { name: 'Progresso' }).click();
await page.waitForTimeout(500);
await page.evaluate(() =>
  document.querySelector('.talent-map')?.scrollIntoView({ block: 'center' }),
);
await page.waitForTimeout(500);
await shot('07-arvore-talentos.png');
await page.getByRole('tab', { name: 'Mochila' }).click();
await page.waitForTimeout(700);
await shot('08-mochila.png');

writeFileSync(
  join(shotsDir, 'qa-log.json'),
  JSON.stringify({ log, errors, arena, fps }, null, 2),
);
console.log(log.join('\n'));
console.log(errors.length ? `ERROS:\n${errors.join('\n')}` : 'Sem erros de console/página.');
await browser.close();
process.exit(errors.length ? 1 : 0);
