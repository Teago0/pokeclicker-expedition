import { expect, test } from '@playwright/test';
import {
  dismissOfflineReport,
  expectAnimatedMovement,
  expectNoHorizontalOverflow,
  seedFixture,
  serveDist,
  trackNetworkFailures,
} from './helpers';

test.beforeEach(async ({ page }) => {
  await serveDist(page);
});

for (const viewport of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'piso-320', width: 320, height: 740 },
]) {
  test(`pacote de beleza ${viewport.name}: ataque, floater, flash e HUD sem overflow`, async ({
    page,
  }) => {
    const failures = trackNetworkFailures(page);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await seedFixture(page, 'save-rev21-meio.json');
    await page.goto('./');
    await expect(page.locator('.partner-back')).toBeVisible();
    await dismissOfflineReport(page);

    await expect(page.locator('.rolling-money')).toBeVisible();
    await expect(page.locator('.enemy-plate')).toHaveCount(1);
    await page.locator('.command-attack').click();
    await expect(page.locator('.floating-number').first()).toBeVisible();
    await expect(page.locator('.enemy-impact-flash')).toBeVisible();
    await page.screenshot({ path: `test-results/pacote-beleza-${viewport.name}.png` });

    await expectNoHorizontalOverflow(page);
    const moneyBox = await page.locator('.rolling-money').boundingBox();
    expect(moneyBox).toBeTruthy();
    expect(moneyBox!.x + moneyBox!.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(failures).toEqual([]);
  });
}

test('pacote de beleza: GIF continua animado e reduced-motion desliga o flash', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedFixture(page, 'save-rev21-meio.json');
  await page.goto('./');
  await dismissOfflineReport(page);
  await expectAnimatedMovement(page.locator('.enemy-sprite img'), 'inimigo pacote de beleza');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await dismissOfflineReport(page);
  await page.locator('.command-attack').click();
  await expect(page.locator('.floating-number').first()).toBeVisible();
  await expect(page.locator('.enemy-impact-flash')).toBeHidden();
  await expect(page.locator('img[data-animated="true"]')).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
});
