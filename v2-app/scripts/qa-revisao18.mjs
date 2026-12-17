/** QA revisão 18: Mega parceiro sem quadrado, prédios fora da plataforma, roleta Game Corner. */
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
const dir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao18_jogar');
const shots = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao18-screenshots');
mkdirSync(shots, { recursive: true });
const exe = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const errors = []; const log = {};
for (const [name, viewport, mobile] of [
  ['desktop', { width: 1366, height: 768 }, false],
  ['mobile390', { width: 390, height: 844 }, true],
]) {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`file://${join(dir, 'index.html')}`);
  await page.getByText(/Professor Carvalho/).waitFor();
  await page.getByRole('button', { name: /Charmander/ }).click();
  await page.waitForTimeout(400);
  const skip = page.getByRole('button', { name: 'Pular tutorial' });
  if (await skip.count()) await skip.click();
  const ball = page.getByRole('button', { name: 'Pokébola' });
  for (let i = 0; i < 5; i++) await ball.click();
  if (mobile) await page.locator('.bottom-nav button[data-label="Menu"]').click();
  else await page.getByRole('tab', { name: 'Menu' }).click();
  await page.waitForTimeout(500);
  for (const b of ['+₽ 1.000.000', 'Kit Mega completo']) await page.getByRole('button', { name: b }).click();
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
  // Compra melhorias do mapa na Mochila (CENTRO/MART) p/ provar a fileira.
  if (mobile) await page.locator('.bottom-nav button[data-label="Mochila"]').click();
  else await page.getByRole('tab', { name: 'Mochila' }).click();
  await page.waitForTimeout(600);
  for (const label of [/Centro Pokémon/, /PokéMart/]) {
    const buy = page.locator('.item-row', { hasText: label }).getByRole('button').first();
    if (await buy.count()) { await buy.click().catch(() => {}); await page.waitForTimeout(300); }
  }
  log[name + 'Improvements'] = await page.locator('.improvement-building').count();
  // Roleta Game Corner
  await page.getByRole('button', { name: /Roleta/ }).first().click();
  await page.waitForTimeout(700);
  log[name + 'RouletteSvg'] = await page.locator('.roulette-wheel svg, svg.roulette-wheel').count();
  await page.screenshot({ path: join(shots, `${name}-roleta.png`) });
  // Progresso: equipa pedra; batalha: enche medidor e ativa Mega.
  await page.getByRole('button', { name: /Progresso/ }).first().click();
  await page.waitForTimeout(600);
  const equip = page.getByRole('button', { name: /Equipar|Charizardite/ }).first();
  if (await equip.count()) { await equip.click(); await page.waitForTimeout(400); }
  if (mobile) await page.locator('.bottom-nav button[data-label="Batalha"]').click();
  await page.waitForTimeout(500);
  const atk = page.getByRole('button', { name: /Atacar/ }).first();
  for (let i = 0; i < 130; i++) await atk.click({ timeout: 2000 }).catch(() => {});
  const mega = page.getByRole('button', { name: /Mega Evoluir/ }).first();
  log[name + 'MegaEnabled'] = await mega.isEnabled().catch(() => false);
  if (log[name + 'MegaEnabled']) {
    await mega.click({ force: true });
    await page.waitForTimeout(4200); // revelação + volta ao campo
  }
  log[name + 'Partner'] = await page.evaluate(() => {
    const img = document.querySelector('.partner-stand.is-mega .partner-sprite');
    const row = document.querySelector('.improvement-row');
    const plat = document.querySelector('.partner-platform');
    const r = row?.getBoundingClientRect(); const p = plat?.getBoundingClientRect();
    return {
      mega: !!img, padding: img ? getComputedStyle(img).padding : null,
      filter: img ? getComputedStyle(img).filter.slice(0, 60) : null,
      rowZ: row ? getComputedStyle(row).zIndex : null,
      rowCenterX: r ? Math.round(r.left + r.width / 2) : null,
      platCenterX: p ? Math.round(p.left + p.width / 2) : null,
    };
  });
  await page.screenshot({ path: join(shots, `${name}-mega-campo-plataforma.png`) });
  await page.close();
}
console.log(JSON.stringify({ log, errors }, null, 2));
await browser.close();
