/** QA revisão 17: painéis rolados sem cabeçalho atravessando, plataforma
 * única por bioma, revelação Mega sem quadrado. Desktop + mobile. */
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
const dir = resolve(process.env.HOME, 'workspace/your_files/pokeclicker_v2_revisao17_jogar');
const shots = resolve(process.env.HOME, 'workspace/your_files/pokeclicker-v2-revisao17-screenshots');
mkdirSync(shots, { recursive: true });
const exe = '/opt/hatch/bin/hatch-chromium-sandbox';
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const errors = []; const log = {};
async function boot(page, name) {
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`file://${join(dir, 'index.html')}`);
  await page.getByText(/Professor Carvalho/).waitFor();
  await page.getByRole('button', { name: /Charmander/ }).click();
  await page.waitForTimeout(400);
  const skip = page.getByRole('button', { name: 'Pular tutorial' });
  if (await skip.count()) await skip.click();
  await page.waitForTimeout(500);
}
async function adm(page, mobile) {
  const ball = page.getByRole('button', { name: 'Pokébola' });
  for (let i = 0; i < 5; i++) await ball.click();
  if (mobile) await page.locator('.bottom-nav button[data-label="Menu"]').click();
  else await page.getByRole('tab', { name: 'Menu' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Desbloquear mapa' }).click();
  await page.getByRole('button', { name: 'Kit Mega completo' }).click();
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Parceiro +10 Nv' }).click();
  await page.waitForTimeout(300);
}
for (const [name, viewport, mobile] of [
  ['desktop', { width: 1366, height: 768 }, false],
  ['mobile390', { width: 390, height: 844 }, true],
]) {
  const page = await browser.newPage({ viewport });
  await boot(page, name);
  await adm(page, mobile);
  // Equipe rolada: cabeçalho tem que sumir com a rolagem, sem atravessar.
  if (mobile) await page.locator('.bottom-nav button[data-label="Equipe"]').click();
  else await page.getByRole('tab', { name: 'Equipe' }).click();
  await page.waitForTimeout(600);
  log[name + 'HeadPosition'] = await page.evaluate(() =>
    getComputedStyle(document.querySelector('.panel-head')).position);
  await page.evaluate(() => { document.querySelector('.panel').scrollTop = 420; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(shots, `${name}-equipe-rolada.png`) });
  // Mochila rolada, idem.
  if (mobile) await page.locator('.bottom-nav button[data-label="Mochila"]').click();
  else await page.getByRole('tab', { name: 'Mochila' }).click();
  await page.waitForTimeout(600);
  await page.evaluate(() => { document.querySelector('.panel').scrollTop = 420; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(shots, `${name}-mochila-rolada.png`) });
  // Plataformas por bioma via Jornada (mapa desbloqueado pelo ADM).
  if (mobile) await page.locator('.bottom-nav button[data-label="Jornada"]').click();
  else await page.getByRole('tab', { name: 'Jornada' }).click();
  await page.waitForTimeout(600);
  for (const [label, file] of [
    [/Rotas Marítimas/, 'agua'],
    [/Mt\. Moon|Caverna/, 'caverna'],
    [/Ginásio de Pewter/, 'ginasio'],
  ]) {
    const btn = page.getByRole('button', { name: label }).first();
    if (await btn.count()) {
      await btn.click(); await page.waitForTimeout(900);
      log[name + file] = await page.evaluate(() => {
        const p = document.querySelector('.enemy-platform');
        const cs = getComputedStyle(p);
        return { repeat: cs.backgroundRepeat, size: cs.backgroundSize,
          stage: document.querySelector('.stage').className };
      });
      await page.screenshot({ path: join(shots, `${name}-plataforma-${file}.png`) });
      if (mobile) await page.locator('.bottom-nav button[data-label="Jornada"]').click();
      else await page.getByRole('tab', { name: 'Jornada' }).click();
      await page.waitForTimeout(600);
    }
  }
  // Revelação Mega: volta à batalha, equipa pedra no Progresso e ativa.
  if (mobile) await page.locator('.bottom-nav button[data-label="Batalha"]').click();
  await page.waitForTimeout(400);
  const prog = page.getByRole('button', { name: /Progresso/ }).first();
  if (await prog.count()) { await prog.click(); await page.waitForTimeout(600); }
  const equip = page.getByRole('button', { name: /Equipar|Charizardite/ }).first();
  if (await equip.count()) { await equip.click(); await page.waitForTimeout(400); }
  if (mobile) await page.locator('.bottom-nav button[data-label="Batalha"]').click();
  await page.waitForTimeout(400);
  // Enche o medidor clicando rápido no Atacar.
  const atk = page.getByRole('button', { name: /Atacar/ }).first();
  for (let i = 0; i < 130; i++) await atk.click({ timeout: 2000 }).catch(() => {});
  const mega = page.getByRole('button', { name: /Mega Evoluir/ }).first();
  log[name + 'MegaEnabled'] = await mega.isEnabled().catch(() => false);
  if (log[name + 'MegaEnabled']) {
    await mega.click({ force: true });
    await page.waitForTimeout(2750);
    await page.screenshot({ path: join(shots, `${name}-mega-revelacao.png`) });
    log[name + 'Flash'] = await page.evaluate(() => {
      const f = document.querySelector('.mega-flash');
      return f ? { position: getComputedStyle(f).position,
        w: Math.round(f.getBoundingClientRect().width) } : null;
    });
    await page.waitForTimeout(1500);
  }
  await page.close();
}
console.log(JSON.stringify({ log, errors }, null, 2));
await browser.close();
