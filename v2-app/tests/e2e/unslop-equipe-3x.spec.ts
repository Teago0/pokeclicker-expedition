import { expect, test } from '@playwright/test';
import {
  dismissOfflineReport,
  expectAnimatedMovement,
  expectNoHorizontalOverflow,
  seedFixture,
  serveDist,
  trackNetworkFailures,
} from './helpers';

/**
 * Unslop item 2: o time não pode aparecer 3x na tela de batalha desktop
 * (coluna lateral read-only + dock de troca rápida + painel Equipe).
 * Ficam o dock (troca de parceiro, função única) e o TeamPanel (canônico);
 * os ovos, único dado exclusivo da coluna, vivem no painel Equipe.
 * QA_SHOT_DIR/QA_SHOT_PREFIX permitem capturar antes/depois fora do repo.
 */
const shotDir = process.env.QA_SHOT_DIR;
const shotPrefix = process.env.QA_SHOT_PREFIX ?? 'depois';

test.beforeEach(async ({ page }) => {
  await serveDist(page);
});

for (const viewport of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  test(`unslop equipe 3x ${viewport.name}: sem coluna duplicada, dock e painel únicos`, async ({
    page,
  }) => {
    const failures = trackNetworkFailures(page);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await seedFixture(page, 'save-rev21-meio.json');
    await page.goto('./');
    await dismissOfflineReport(page);
    await expect(page.locator('.partner-back')).toBeVisible();

    if (shotDir) {
      await page.screenshot({ path: `${shotDir}/${shotPrefix}-${viewport.name}.png` });
    }

    // A coluna lateral read-only saiu; sobram dock (ação) + painel (gestão).
    await expect(page.locator('.team-column')).toHaveCount(0);
    await expect(page.locator('.party-overlay')).toHaveCount(1);
    // A fixture ganha captura offline, então a contagem é relativa:
    // dock e painel mostram o mesmo time, uma vez cada.
    const dockCount = await page.locator('.party-overlay button').count();
    expect(dockCount).toBeGreaterThanOrEqual(3);

    if (viewport.name === 'desktop') {
      // Painel Equipe é a única lista completa; ovos migraram para ele.
      await expect(page.locator('.member-card:not(.is-empty-slot)')).toHaveCount(dockCount);
      // Ovos (se ainda não chocaram no ganho offline) vivem no painel.
      const eggLists = page.locator('.panel .egg-mini-list');
      if ((await eggLists.count()) > 0) {
        await expect(eggLists.first()).toContainText('Ovos');
      }
      // Troca rápida pelo dock continua funcionando.
      await page.locator('.party-overlay button').nth(1).click();
      await expect(page.locator('.party-overlay button').nth(1)).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    } else {
      // Mobile: batalha sem scroll horizontal e ovos acessíveis na Equipe.
      await page.locator('.bottom-nav button[data-label="Equipe"]').click();
      await expect(page.locator('.member-card:not(.is-empty-slot)')).toHaveCount(dockCount);
      if (shotDir) {
        await page.screenshot({ path: `${shotDir}/${shotPrefix}-mobile-equipe.png` });
      }
    }

    await expectNoHorizontalOverflow(page);
    expect(failures).toEqual([]);
  });
}

test('unslop equipe 3x: GIF do parceiro e do inimigo mexem de verdade', async ({ page }) => {
  const failures = trackNetworkFailures(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await dismissOfflineReport(page);
  // data-animated vira 'true' um instante antes do src blob; espera o blob.
  await expect
    .poll(async () => page.locator('.enemy-sprite img').getAttribute('src'), { timeout: 10_000 })
    .toMatch(/^blob:/);
  await expectAnimatedMovement(page.locator('.enemy-sprite img'), 'inimigo unslop2');
  await expectAnimatedMovement(page.locator('.partner-back'), 'parceiro unslop2');
  expect(failures).toEqual([]);
});
