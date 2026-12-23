import { expect, test } from '@playwright/test';
import { serveDist } from './helpers';

test.beforeEach(async ({ page }) => {
  await serveDist(page);
  await page.addInitScript(() => {
    localStorage.setItem(
      'pokeclicker_v2_settings',
      JSON.stringify({ muted: true, volume: 0, tutorialSeen: true }),
    );
  });
});

/**
 * Fluxo principal da Fase 2: escolher inicial → atacar → menus → save/reload.
 * Também gera os screenshots de conferência visual (desktop e mobile).
 */
test('boot, inicial, batalha, menus e persistência', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('PokéClicker')).toBeVisible();
  await expect(page.getByText(/Professor Carvalho/)).toBeVisible();

  await page.getByRole('button', { name: /Charmander/ }).click();
  await expect(page.getByText('Rota 1', { exact: true })).toBeVisible();
  await expect(page.getByText(/Próxima Meta|Clique no Pokémon/)).toBeVisible();

  const attack = page.getByRole('button', { name: 'Atacar', exact: false }).first();
  for (let i = 0; i < 16; i++) await attack.click();

  await page.getByRole('tab', { name: 'Equipe' }).click();
  // Unslop item 2: sem a coluna lateral, o 1º "Charmander" da página é o
  // .partner-label oculto do palco; a asserção é sobre o painel Equipe.
  await expect(page.getByRole('tabpanel').getByText('Charmander').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Mochila' }).click();
  await expect(page.getByText('Bola de captura')).toBeVisible();
  await page.getByRole('tab', { name: 'Pokédex' }).click();
  await expect(page.getByText(/Capturados: \d+\/151/)).toBeVisible();

  await page.setViewportSize({ width: 1366, height: 768 });
  await page.screenshot({ path: 'docs/screenshots/fase2-desktop.png' });

  await page.evaluate(() => window.dispatchEvent(new Event('beforeunload')));
  await page.reload();
  await expect(page.getByText('PokéClicker')).toBeVisible();
  await expect(page.getByText(/Professor Carvalho/)).toHaveCount(0);
  const saved = await page.evaluate(
    () => localStorage.getItem('pokeclicker_v2_save_a') ?? localStorage.getItem('pokeclicker_v2_save_b'),
  );
  expect(saved).toBeTruthy();
});

test('mobile: palco, comandos e navegação inferior', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.getByRole('button', { name: /Squirtle/ }).click();
  await expect(page.getByText('Rota 1', { exact: true })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Navegação' });
  await expect(nav.getByRole('button', { name: 'Equipe' })).toBeVisible();
  await nav.getByRole('button', { name: 'Mochila' }).click();
  await expect(page.getByText('Bola de captura')).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/fase2-mobile.png' });
});
