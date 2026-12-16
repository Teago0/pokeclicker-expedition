import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Neste ambiente o download do Chromium do Playwright é bloqueado; usa-se o
// Chromium da imagem quando presente. Fora daqui, o Playwright usa o dele.
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: existsSync(systemChromium) ? { executablePath: systemChromium } : {},
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
