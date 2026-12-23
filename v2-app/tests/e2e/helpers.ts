import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Locator, type Page } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const fixturesDir = join(here, '../fixtures');
const distDir = resolve(here, '../../dist');

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.txt': 'text/plain',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/**
 * Serve o dist (build /v2/ + anim/) por interceptação, com as mesmas URLs
 * do Pages. Necessário porque o Chromium deste ambiente não alcança
 * 127.0.0.1; arquivo ausente responde 404 de verdade para o assert de rede.
 */
export async function serveDist(page: Page): Promise<void> {
  await page.route('https://qa.local/**', async (route) => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    const relative = pathname.replace(/^\/v2\//, '');
    const file = join(distDir, relative === '' || relative.endsWith('/') ? `${relative}index.html` : relative);
    try {
      const body = await readFile(file);
      await route.fulfill({
        status: 200,
        contentType: CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
        body,
      });
    } catch {
      await route.fulfill({ status: 404, body: 'not found' });
    }
  });
}

/**
 * Semeia uma fixture rev21 no localStorage antes de qualquer script da
 * página, uma única vez por aba/contexto. `addInitScript` roda também no
 * reload; sem a trava em sessionStorage, ele ressemeava a fixture por cima
 * do save real e o teste de persistência provava só o próprio seed.
 */
export async function seedFixture(page: Page, name: string): Promise<void> {
  const raw = readFileSync(join(fixturesDir, name), 'utf8').trim();
  await page.addInitScript(
    ({ save, marker }) => {
      if (sessionStorage.getItem(marker)) return;
      sessionStorage.setItem(marker, '1');
      localStorage.setItem('pokeclicker_v2_save_a', save);
      localStorage.removeItem('pokeclicker_v2_save_b');
      localStorage.setItem(
        'pokeclicker_v2_settings',
        JSON.stringify({ muted: true, volume: 0, tutorialSeen: true }),
      );
    },
    { save: raw, marker: `pokeclicker_v2_qa_seeded:${name}` },
  );
}

export interface NetworkFailure {
  url: string;
  detail: string;
}

/** Coleta respostas >=400 e requests falhos desde antes do goto. Sem allowlist. */
export function trackNetworkFailures(page: Page): NetworkFailure[] {
  const failures: NetworkFailure[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) {
      failures.push({ url: response.url(), detail: `HTTP ${response.status()}` });
    }
  });
  page.on('requestfailed', (request) => {
    failures.push({ url: request.url(), detail: request.failure()?.errorText ?? 'requestfailed' });
  });
  return failures;
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    overflow.scrollWidth,
    `scroll horizontal: scrollWidth=${overflow.scrollWidth} innerWidth=${overflow.innerWidth}`,
  ).toBeLessThanOrEqual(overflow.innerWidth + 1);
}

async function screenshotPixels(page: Page, png: Buffer): Promise<number[]> {
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0, size, size);
    return Array.from(context.getImageData(0, 0, size, size).data);
  }, png.toString('base64'));
}

/**
 * Prova movimento real de frames: espera o GIF virar blob animado e compara
 * pixels do próprio sprite em dois instantes. Screenshot estático não basta.
 */
export async function expectAnimatedMovement(img: Locator, label: string): Promise<void> {
  await expect(img, `${label}: GIF não virou blob animado`).toHaveAttribute(
    'data-animated',
    'true',
    { timeout: 10_000 },
  );
  // data-animated vira 'true' um instante antes do src blob (corrida
  // conhecida do loader); espera o blob em vez de ler uma vez só.
  await expect
    .poll(async () => img.getAttribute('src'), {
      message: `${label}: src animado deveria ser blob:`,
      timeout: 10_000,
    })
    .toMatch(/^blob:/);
  const naturalWidth = await img.evaluate((element) => (element as HTMLImageElement).naturalWidth);
  expect(naturalWidth, `${label}: imagem animada quebrada`).toBeGreaterThan(0);

  let bestFraction = 0;
  for (let attempt = 0; attempt < 4 && bestFraction <= 0.005; attempt++) {
    // Na transição de faint o img desmonta por um instante (flake
    // conhecido "sprite sem bounding box"); espera o respawn remontar.
    let box = await img.boundingBox();
    for (let waited = 0; !box && waited < 5000; waited += 250) {
      await img.page().waitForTimeout(250);
      box = await img.boundingBox();
    }
    if (!box) throw new Error(`${label}: sprite sem bounding box`);
    const clip = {
      x: Math.max(0, box.x),
      y: Math.max(0, box.y),
      width: box.width,
      height: box.height,
    };
    const before = await screenshotPixels(img.page(), await img.page().screenshot({ clip }));
    await img.page().waitForTimeout([420, 560, 730, 910][attempt] ?? 650);
    const after = await screenshotPixels(img.page(), await img.page().screenshot({ clip }));
    let different = 0;
    const pixels = before.length / 4;
    for (let i = 0; i < before.length; i += 4) {
      const delta =
        Math.abs(before[i] - after[i]) +
        Math.abs(before[i + 1] - after[i + 1]) +
        Math.abs(before[i + 2] - after[i + 2]) +
        Math.abs(before[i + 3] - after[i + 3]);
      if (delta > 24) different++;
    }
    bestFraction = Math.max(bestFraction, different / pixels);
  }
  expect(
    bestFraction,
    `${label}: frames não se moveram (fração de pixels diferentes=${bestFraction})`,
  ).toBeGreaterThan(0.005);
}

/** Fecha o relatório offline (fixture antiga gera "Bem-vindo de volta"). */
export async function dismissOfflineReport(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Continuar' });
  if (await button.isVisible().catch(() => false)) await button.click();
}
