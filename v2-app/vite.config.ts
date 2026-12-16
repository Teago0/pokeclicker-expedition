import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base configurável: o deploy futuro monta o jogo novo em /v2/ sem derrubar
// o atual (Fase 0 §9). Localmente roda na raiz.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/',
  build: { assetsInlineLimit: 10000000 },
});
