import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base configurável: o deploy futuro monta o jogo novo em /v2/ sem derrubar
// o atual (Fase 0 §9). Localmente roda na raiz.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/',
  // Fontes Fontsource embutidas no CSS: a publicação em public/v2/ é só
  // texto (JS/CSS/HTML + anim/*.txt); fonte referenciada por arquivo
  // daria 404 no Pages (regressão das revisões 21-23).
  build: { assetsInlineLimit: 10000000 },
});
