/**
 * QA visual da Fase 5: abre o standalone em Chromium real via file://,
 * joga o fluxo crítico (boot → Charmander → dano flutuante → captura →
 * ADM → Kit Mega → evolução → Mega) e gera os prints de aceite.
 *
 * Uso: npm run build && node scripts/package-standalone.mjs <pasta> &&
 *      node scripts/qa-screenshots.mjs <pasta-standalone> <pasta-prints>
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = process.argv[2];
const shotsDir = process.argv[3];
if (!standaloneDir || !shotsDir) {
  console.error('Uso: node scripts/qa-screenshots.mjs <pasta-standalone> <pasta-prints>');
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
step('Charmander escolhido, Rota 1');
const bootTab = await page
  .getByRole('tab', { name: 'Equipe' })
  .getAttribute('aria-selected');
const bootBack = await page.locator('.partner-back').getAttribute('src');
step(`boot: aba Equipe selecionada=${bootTab}, parceiro de costas=${bootBack}`);
await page.waitForTimeout(500);
await shot('00-boot-equipe-parceiro-de-costas.png');

// Dano flutuante + primeira meta (selo no card, sem banner no topo).
const attack = page.getByRole('button', { name: /Atacar/ }).first();
await attack.click();
await page.locator('.floating-number').first().waitFor({ timeout: 3000 });
step('dano flutuante visível');
for (let i = 0; i < 24; i++) await attack.click();
const seal = page.locator('.goal-seal');
if (await seal.count()) step(`selo de meta: ${(await seal.first().innerText()).trim()}`);
const topBanner = await page.locator('.toast').count();
step(`toasts visíveis: ${topBanner} (transitório inferior, nunca faixa no topo)`);
await shot('00-selo-meta-no-card.png');

// Captura manual consome bola.
const capture = page.getByRole('button', { name: /Capturar/ }).first();
const before = await capture.innerText();
await capture.click();
await page.waitForTimeout(400);
const after = await page.getByRole('button', { name: /Capturar/ }).first().innerText();
step(`captura: "${before.split('\n')[0]}" -> "${after.split('\n')[0]}"`);

// ADM: 5 cliques na Pokébola, desbloquear mapa, nível, Kit Mega.
const ball = page.getByRole('button', { name: 'Pokébola' });
for (let i = 0; i < 5; i++) await ball.click();
await page.getByRole('tab', { name: 'Menu' }).click();
await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
await page.getByRole('button', { name: 'Kit Mega completo' }).click();
step('ADM: mapa desbloqueado, parceiro evoluído, Kit Mega');

// Rota 2 / Floresta de Viridian: árvores orgânicas, sem banner duplo.
await page.getByRole('tab', { name: 'Jornada' }).click();
await page.locator('.journey-stop', { hasText: 'Floresta de Viridian' }).first().click();
await page.waitForTimeout(6600); // avisos transitórios expiram antes do print
for (let i = 0; i < 40; i++) {
  await attack.click();
  if (await page.locator('.floating-tag.is-crit-tag').count()) break;
  await page.waitForTimeout(120);
}
await shot('01-rota2-floresta-sem-banner-duplo.png');

// Ginásio de Pewter: margem direita da placa, timer sem sobreposição.
await page.locator('.journey-stop', { hasText: 'Ginásio de Pewter' }).first().click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: /Desafiar Brock/ }).click();
await page.locator('.boss-timer').waitFor();
await page.waitForTimeout(350);
const gymMeasure = await page.evaluate(() => {
  const stage = document.querySelector('.stage').getBoundingClientRect();
  const card = document.querySelector('.stage-route-card').getBoundingClientRect();
  const timer = document.querySelector('.boss-timer').getBoundingClientRect();
  return {
    margemDireitaPlaca: Math.round(stage.right - card.right),
    placaSobTimer: card.top < timer.bottom && card.left < timer.right && card.right > timer.left,
  };
});
step(`ginásio: ${JSON.stringify(gymMeasure)}`);
await shot('02-ginasio-placa-com-margem.png');
const flee = page.getByRole('button', { name: /Fugir do chefe/ });
if (await flee.count()) await flee.click();

// Mega: equipar pedra no Progresso e evoluir (sem anéis, fecha sozinha).
await page.getByRole('tab', { name: 'Progresso' }).click();
const equip = page
  .locator('.stone-card', { hasText: 'Charizardite X' })
  .getByRole('button', { name: 'Equipar no parceiro' });
await equip.click();
step('Charizardite X equipada no Charizard');
for (let i = 0; i < 40; i++) await attack.click();
const megaButton = page.getByRole('button', { name: /Mega Evoluir/ }).first();
await megaButton.click({ force: true }); // botão pulsante: Playwright espera estabilidade
await page.locator('.cinematic').waitFor({ timeout: 3000 });
await page.waitForTimeout(2100);
await shot('03-mega-revelacao-sem-aneis.png');
await page.locator('.cinematic').waitFor({ state: 'detached', timeout: 8000 });
step('Mega fechou sozinha sob o failsafe');
await attack.click();
step('ataque responde após a Mega');
await shot('04-mega-em-campo.png');

writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors, gymMeasure }, null, 2));
console.log(log.join('\n'));
console.log(errors.length ? `ERROS:\n${errors.join('\n')}` : 'Sem erros de console/página.');
await browser.close();
process.exit(errors.length ? 1 : 0);
