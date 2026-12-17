import { execSync } from 'node:child_process';
import { cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Build de produção na base publicada /v2/ + anim/*.txt copiado de
 * public/v2/anim, reproduzindo o layout do Pages (index + assets + anim).
 * O Chromium deste ambiente não alcança 127.0.0.1, então os testes servem
 * o dist por interceptação de rota (ver helpers.serveDist).
 */
export default function globalSetup(): void {
  const appDir = join(dirname(fileURLToPath(import.meta.url)), '../..');
  execSync('npm run build', {
    cwd: appDir,
    env: { ...process.env, VITE_BASE: '/v2/' },
    stdio: 'inherit',
  });
  cpSync(join(appDir, '../public/v2/anim'), join(appDir, 'dist/anim'), { recursive: true });
}
