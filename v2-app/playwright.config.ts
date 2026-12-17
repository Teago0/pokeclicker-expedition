import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Neste ambiente o download do Chromium do Playwright é bloqueado; usa-se o
// Chromium da imagem quando presente. Fora daqui, o Playwright usa o dele.
const systemChromium = '/opt/hatch/bin/hatch-chromium-sandbox';

// Harness QA roda na base publicada /v2/ (onde as rev21–23 quebraram), não
// na raiz. O global-setup builda com VITE_BASE=/v2/ e copia public/v2/anim
// para o dist; os testes servem o dist por interceptação de rota porque o
// Chromium deste ambiente não alcança 127.0.0.1 (ver tests/e2e/helpers.ts).
export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  use: {
    baseURL: 'https://qa.local/v2/',
    launchOptions: existsSync(systemChromium) ? { executablePath: systemChromium } : {},
  },
});
