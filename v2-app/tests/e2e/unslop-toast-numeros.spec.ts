import { expect, test } from '@playwright/test';
import {
  dismissOfflineReport,
  expectAnimatedMovement,
  expectNoHorizontalOverflow,
  seedFixture,
  serveDist,
  trackNetworkFailures,
} from './helpers';

// Unslop (18/12/2026): toast não cobre a grade de comandos (antes caía
// sobre o botão Mega no desktop) e decimais usam vírgula pt-BR, no mesmo
// padrão do ₽ com ponto de milhar.
test.beforeEach(async ({ page }) => {
  await serveDist(page);
});

for (const viewport of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  test(`toast fora da grade de comandos (${viewport.name})`, async ({ page }) => {
    const failures = trackNetworkFailures(page);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await seedFixture(page, 'save-rev21-inicio.json');
    await page.goto('./');
    await dismissOfflineReport(page);
    await expect(page.locator('.command-grid')).toBeVisible();

    // Roleta bloqueada no início: clique dispara o toast de verdade.
    await page.locator('.hud-feature.is-roulette').click();
    const toast = page.locator('.stage-notices .toast');
    await expect(toast).toBeVisible();
    await expect(toast).toContainText('Poké-Roleta desbloqueia');

    const toastBox = await toast.boundingBox();
    const gridBox = await page.locator('.command-grid').boundingBox();
    expect(toastBox).toBeTruthy();
    expect(gridBox).toBeTruthy();
    console.log(viewport.name, 'toast', JSON.stringify(toastBox), 'grid', JSON.stringify(gridBox));
    await page.screenshot({ path: `test-results/unslop-toast-${viewport.name}.png` });
    const overlaps =
      toastBox!.x < gridBox!.x + gridBox!.width &&
      toastBox!.x + toastBox!.width > gridBox!.x &&
      toastBox!.y < gridBox!.y + gridBox!.height &&
      toastBox!.y + toastBox!.height > gridBox!.y;
    expect(overlaps).toBe(false);

    await expectNoHorizontalOverflow(page);
    expect(failures).toEqual([]);
  });
}

test('decimais com vírgula pt-BR e GIF animado (desktop)', async ({ page }) => {
  const failures = trackNetworkFailures(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await dismissOfflineReport(page);

  // Reformulação 19/12: o rodapé .dps-line saiu; o decimal pt-BR se
  // confere no sublabel do Atacar e no DPS do card da Equipe.
  const attackSub = await page.locator('.command-attack .command-sub').innerText();
  expect(attackSub).toMatch(/^[\d.]+,\d de dano/);
  expect(attackSub).not.toMatch(/\d\.\d de dano/);
  const memberMeta = await page.locator('.member-meta').first().innerText();
  expect(memberMeta).toMatch(/DPS [\d.]+,\d/);

  await expectAnimatedMovement(page.locator('.enemy-sprite img'), 'inimigo unslop');
  await page.screenshot({ path: 'test-results/unslop-numeros-desktop.png' });
  await expectNoHorizontalOverflow(page);
  expect(failures).toEqual([]);
});
