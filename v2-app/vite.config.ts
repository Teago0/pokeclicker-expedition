import { createReadStream, existsSync } from 'node:fs';
import { join, normalize } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/**
 * Dev/preview: os GIFs animados versionados vivem em ../public/v2/anim
 * (publicados em /v2/anim no GitHub Pages), fora da raiz do v2-app.
 * Sem este middleware, `npm run dev` buscava /anim/*.txt, recebia o
 * fallback SPA e caía no PNG estático. Só serve em `serve` — o build
 * de produção não copia nada e o publicado usa a pasta já versionada.
 */
function animDevServer(): Plugin {
  const animDir = join(process.cwd(), '..', 'public', 'v2', 'anim');
  const handler = (
    req: { url?: string },
    res: {
      statusCode: number;
      setHeader: (name: string, value: string) => void;
      end: (body?: string) => void;
    },
    next: () => void,
  ) => {
    const url = (req.url ?? '').split('?')[0];
    const match = url.match(/\/anim\/((?:back\/)?(?:shiny\/)?\d+\.txt)$/);
    if (!match) return next();
    const file = normalize(join(animDir, match[1]));
    if (!file.startsWith(animDir) || !existsSync(file)) {
      res.statusCode = 404;
      return res.end('anim não encontrado');
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    createReadStream(file).pipe(res as never);
  };
  return {
    name: 'pokeclicker-anim-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}

// base configurável: o deploy futuro monta o jogo novo em /v2/ sem derrubar
// o atual (Fase 0 §9). Localmente roda na raiz.
// assetsInlineLimit enorme é intencional: sprites PNG (SPRITE_DATA) e
// fontes Fontsource vão embutidos no bundle, porque a publicação em
// public/v2/ é só texto (JS/CSS/HTML + anim/*.txt) — arquivo de fonte ou
// sprite referenciado por caminho daria 404 no Pages (revisões 21/22).
// Confira com `node scripts/verify-build.mjs` antes de publicar.
export default defineConfig({
  plugins: [react(), animDevServer()],
  base: process.env.VITE_BASE ?? '/',
  build: { assetsInlineLimit: 10000000 },
});
