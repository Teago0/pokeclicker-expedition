import { expect, test, type Page } from '@playwright/test';

/**
 * Revisão 24: nenhum asset pode dar 404 (sprites/fontes das revisões
 * 21/22 quebraram assim sem teste pegar). Coleta respostas >= 400 da
 * própria origem durante o fluxo e reprova no fim.
 */
function watchFor404(page: Page): string[] {
  const failures: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith('http://127.0.0.1:4173')) {
      failures.push(`${response.status()} ${response.url()}`);
    }
  });
  return failures;
}

/**
 * Fluxo principal da Fase 2: escolher inicial → atacar → menus → save/reload.
 * Também gera os screenshots de conferência visual (desktop e mobile).
 */
test('boot, inicial, batalha, menus e persistência', async ({ page }) => {
  const failures = watchFor404(page);
  await page.goto('/');
  await expect(page.getByText('PokéClicker')).toBeVisible();
  await expect(page.getByText(/Professor Carvalho/)).toBeVisible();

  await page.getByRole('button', { name: /Charmander/ }).click();
  await expect(page.getByText('Rota 1', { exact: true })).toBeVisible();
  await expect(page.getByText(/Próxima Meta|Clique no Pokémon/)).toBeVisible();

  const attack = page.getByRole('button', { name: 'Atacar', exact: false }).first();
  for (let i = 0; i < 16; i++) await attack.click();

  await page.getByRole('tab', { name: 'Equipe' }).click();
  await expect(page.getByText('Charmander').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Mochila' }).click();
  await expect(page.getByText('Bola de captura')).toBeVisible();
  await page.getByRole('tab', { name: 'Pokédex' }).click();
  await expect(page.getByText(/capturados/)).toBeVisible();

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
  expect(failures).toEqual([]);
});

test('mobile: palco, comandos e navegação inferior', async ({ page }) => {
  const failures = watchFor404(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Squirtle/ }).click();
  await expect(page.getByText('Rota 1', { exact: true })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Navegação' });
  await expect(nav.getByRole('button', { name: 'Equipe' })).toBeVisible();
  await nav.getByRole('button', { name: 'Mochila' }).click();
  await expect(page.getByText('Bola de captura')).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/fase2-mobile.png' });
  expect(failures).toEqual([]);
});
