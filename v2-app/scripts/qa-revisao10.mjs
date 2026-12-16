/** QA revisão 8: layout sem scroll + sem autoclicker inicial. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const standaloneDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao10_jogar');
const shotsDir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao10-screenshots');
mkdirSync(shotsDir, { recursive: true });
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(systemChromium) ? { executablePath: systemChromium } : {});
const log = [];
const errors = [];
const step = (s) => { log.push(s); console.log(s); };

async function boot(page) {
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(`file://${resolve(standaloneDir, 'index.html')}`);
  await page.getByText(/Professor Carvalho/).waitFor();
  await page.getByRole('button', { name: /Charmander/ }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(shotsDir, 'tutorial-passo1.png') });
  await page.getByRole('button', { name: 'Próximo' }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(shotsDir, 'tutorial-passo2.png') });
  await page.getByRole('button', { name: 'Pular tutorial' }).click();
  await page.waitForTimeout(350);
}

const measure = (page) => page.evaluate(() => {
  const rect = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {
      top: Math.round(b.top + window.scrollY),
      bottom: Math.round(b.bottom + window.scrollY),
      height: Math.round(b.height),
      width: Math.round(b.width),
    };
  };
  const shell = rect('.game-shell');
  const hud = rect('.hud');
  const stage = rect('.stage');
  const foe = rect('.enemy-plate');
  const goal = rect('.goal-strip');
  const commands = rect('.command-grid');
  const dps = rect('.dps-line');
  const nav = rect('.bottom-nav');
  return {
    viewport: { w: window.innerWidth, h: window.innerHeight },
    documentHeight: document.documentElement.scrollHeight,
    bodyHeight: document.body.scrollHeight,
    shell,
    hud,
    stage,
    foeTopGap: foe && stage ? foe.top - stage.top : null,
    goal,
    commands,
    commandsBottom: commands?.bottom,
    commandsVisibleWithoutScroll: commands ? commands.bottom <= window.innerHeight : false,
    dps,
    nav,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    enemyPlate: document.querySelector('.enemy-plate')?.textContent.replace(/\s+/g, ' ').trim(),
    dpsLine: document.querySelector('.dps-line')?.textContent.replace(/\s+/g, ' ').trim(),
    goalText: document.querySelector('.goal-strip')?.textContent.replace(/\s+/g, ' ').trim(),
  };
});

async function scenario(name, viewport, file) {
  const page = await browser.newPage({ viewport });
  await boot(page);
  const initial = await measure(page);
  step(`${name} inicial: ${JSON.stringify(initial)}`);
  await page.waitForTimeout(3000);
  const afterWait = await measure(page);
  step(`${name} após 3s sem clicar: ${JSON.stringify(afterWait)}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(shotsDir, file) });
  await page.close();
  return { initial, afterWait };
}

const desktop1080 = await scenario('desktop 1920x1080', { width: 1920, height: 1080 }, '00-desktop-1080p-sem-scroll.png');
const desktop768 = await scenario('desktop 1366x768', { width: 1366, height: 768 }, '01-desktop-768p-sem-scroll.png');
const mobile = await scenario('mobile 390x844', { width: 390, height: 844 }, '02-mobile-sem-scroll-longo.png');

// Captura continua funcionando e comunica o desbloqueio.
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await boot(page);
  const capture = page.getByRole('button', { name: /Capturar/ }).first();
  const before = await capture.innerText();
  await capture.click();
  await page.waitForTimeout(2100);
  const after = await capture.innerText();
  step(`captura: ${before.split('\n')[0]} -> ${after.split('\n')[0]}`);
  step(`pós-captura: ${JSON.stringify(await measure(page))}`);
  await page.screenshot({ path: join(shotsDir, '03-desktop-768p-pos-captura.png') });
  await page.close();
}

const failures = [];
for (const [name, result] of [['1080p', desktop1080], ['768p', desktop768], ['mobile', mobile]]) {
  if (!result.initial.commandsVisibleWithoutScroll) failures.push(`${name}: comandos fora da viewport`);
  if (result.initial.horizontalOverflow) failures.push(`${name}: overflow horizontal`);
  if (result.initial.enemyPlate !== result.afterWait.enemyPlate) {
    failures.push(`${name}: HP mudou sem clique (${result.initial.enemyPlate} -> ${result.afterWait.enemyPlate})`);
  }
}
step(`falhas QA: ${JSON.stringify(failures)}`);
step(`erros: ${JSON.stringify(errors)}`);
writeFileSync(join(shotsDir, 'qa-log.json'), JSON.stringify({ log, errors, failures }, null, 2));
await browser.close();
if (errors.length || failures.length) process.exit(1);
