import { expect, test } from '@playwright/test';
import {
  expectAnimatedMovement,
  expectNoHorizontalOverflow,
  dismissOfflineReport,
  seedFixture,
  serveDist,
  trackNetworkFailures,
} from './helpers';

/**
 * Harness QA do PR A: base publicada /v2/, fixture rev21 semeada uma única
 * vez antes do boot, viewports mobile/desktop, movimento real de GIF,
 * fallback PNG e rede zero-404 como assert duro (PR #29 mergeado: o clone
 * limpo versiona os PNGs do CSS que antes geravam 404 no build).
 */

test.beforeEach(async ({ page }) => {
  await serveDist(page);
});

for (const width of [320, 360, 390, 430, 1280]) {
  test(`viewport ${width}px: fixture rev21 carrega sem scroll horizontal`, async ({ page }) => {
    await page.setViewportSize({ width, height: width >= 1280 ? 800 : 844 });
    await seedFixture(page, 'save-rev21-meio.json');
    await page.goto('./');
    await expect(page.getByText('PokéClicker')).toBeVisible();
    await expect(page.getByText(/Professor Carvalho/)).toHaveCount(0);
    await expect(page.locator('.partner-back')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: `test-results/harness-${width}.png` });
  });
}

test('animação real: parceiro shiny de costas e inimigo de frente se movem', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await dismissOfflineReport(page);
  await expectAnimatedMovement(page.locator('.partner-back'), 'parceiro shiny (costas)');
  await expectAnimatedMovement(page.locator('.enemy-sprite img'), 'inimigo (frente)');
});

test('animação real: detalhe da Pokédex normal, shiny e Mega se movem', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await dismissOfflineReport(page);
  await page.getByRole('tab', { name: 'Pokédex' }).click();
  await page.getByLabel('Buscar espécie').fill('Charizard');
  await page.locator('.dex-cell').first().click();
  const detail = page.locator('.dex-detail-sprite img');
  await expect(page.getByRole('heading', { name: /Charizard/ })).toBeVisible();
  await expectAnimatedMovement(detail, 'Pokédex Charizard (frente)');

  await page.getByRole('button', { name: /Ver shiny/ }).click();
  await expectAnimatedMovement(detail, 'Pokédex Charizard shiny (frente)');

  await page.getByRole('button', { name: /Mega Evoluir/ }).click();
  const skip = page.getByRole('button', { name: /Pular animação/ });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await expect(page.getByRole('heading', { name: /Mega Charizard/ })).toBeVisible({
    timeout: 10_000,
  });
  await expectAnimatedMovement(detail, 'Pokédex Mega Charizard (frente)');
});

test('reduced motion: nenhum GIF animado, PNG estático íntegro', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await expect(page.locator('.partner-back')).toBeVisible();
  await page.waitForTimeout(1_000);
  await expect(page.locator('img[data-animated="true"]')).toHaveCount(0);
  const partnerSrc = await page.locator('.partner-back').getAttribute('src');
  expect(partnerSrc).not.toMatch(/^blob:/);
  const naturalWidth = await page
    .locator('.partner-back')
    .evaluate((element) => (element as HTMLImageElement).naturalWidth);
  expect(naturalWidth).toBeGreaterThan(0);
  await expectNoHorizontalOverflow(page);
});

test('fallback: sem anim/*.txt, sprite cai para PNG sem quebrar', async ({ page }) => {
  await page.route('**/anim/**', (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  const partner = page.locator('.partner-back');
  await expect(partner).toBeVisible();
  await expect
    .poll(async () => partner.evaluate((element) => (element as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(page.locator('img[data-animated="true"]')).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
});

test('save no navegador: mudança pós-boot sobrevive a pagehide + reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await expect(page.locator('.partner-back')).toBeVisible();
  await dismissOfflineReport(page);

  // A fixture nasce com avanço automático ligado e o offline de boot não
  // mexe nesse campo. Desligar é uma mudança pós-boot inequívoca: se o
  // reload ressemear a fixture (bug antigo do addInitScript) ou o flush
  // perder a mudança, o checkbox volta ligado.
  const nav = page.getByRole('navigation', { name: 'Navegação' });
  const autoAdvance = page.getByLabel(/Avançar de rota automaticamente/);
  await nav.getByRole('button', { name: 'Jornada' }).click();
  await expect(autoAdvance).toBeChecked();
  await autoAdvance.uncheck();
  await expect(autoAdvance).not.toBeChecked();

  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.reload();
  await dismissOfflineReport(page);
  await expect(page.getByText(/Professor Carvalho/)).toHaveCount(0);
  await nav.getByRole('button', { name: 'Jornada' }).click();
  await expect(autoAdvance).not.toBeChecked();

  const newest = await page.evaluate(() => {
    const slots = ['pokeclicker_v2_save_a', 'pokeclicker_v2_save_b']
      .map((key) => localStorage.getItem(key))
      .filter((raw): raw is string => Boolean(raw))
      .map((raw) => JSON.parse(raw));
    slots.sort((a, b) => b.savedAt - a.savedAt);
    return slots[0] ?? null;
  });
  expect(newest).toBeTruthy();
  expect(newest.state.autoAdvance).toBe(false);
  expect(newest.state.dexShiny).toEqual(expect.arrayContaining([6, 151]));
  expect(newest.state.megaStones).toEqual(
    expect.arrayContaining(['charizardite-x', 'beedrillite']),
  );
});

// TODO(PR #33): offline de boot persistido na hora — hoje fechar/reabrir pode
// reaplicar o período. Entra como fixme documentado, não verde falso.
test.fixme('offline de boot não duplica ao fechar e reabrir', async () => {});

// PR #29 mergeado: zero respostas >=400/requestfailed é assert duro, sem
// allowlist. Percorre também a Pokédex para carregar sprites/GIFs do painel.
test('rede: zero respostas >=400 e zero requestfailed em /v2/', async ({ page }) => {
  const failures = trackNetworkFailures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await expect(page.locator('.partner-back')).toBeVisible();
  await dismissOfflineReport(page);
  await page
    .getByRole('navigation', { name: 'Navegação' })
    .getByRole('button', { name: 'Pokédex' })
    .click();
  await expect(page.getByText(/Capturados: \d+\/151/)).toBeVisible();
  await page.waitForTimeout(2_000);
  expect(failures).toEqual([]);
});
