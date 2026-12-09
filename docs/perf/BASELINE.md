# Performance & Bundle Baseline (Fase 0)

Data: 2026-12-09
Build Tool: `tsc -b && vite build` (Vite 6.2.0)

## Métricas Iniciais (Antes)
- **`src/index.css`:** 6.594 linhas, 145 ocorrências de `!important`
- **Bundle CSS (`dist/assets/index-*.css`):** 89.56 kB raw (17.05 kB gzip)
- **Bundle JS (`dist/assets/index-*.js`):** 468.78 kB raw (142.95 kB gzip) — chunk único monolítico (modais pesados carregados no bundle inicial)
- **Arquitetura de Estado:** `useState` monolítico em `App.tsx` causando re-render completo da árvore a cada tick (100ms) e a cada clique.
- **Game Loop:** Múltiplos `setInterval` independentes sem `dt` real e sem catch-up em `visibilitychange` (throttling de aba em segundo plano quebra timers e DPS).
- **Sprites:** 100% dependente de requisições externas (`raw.githubusercontent.com`) sem assets locais em `public/sprites/`.

## Metas Pós-Refatoração (Fase 3 / Fase 10)
- JS inicial < 250 KB gzip com modais pesados em lazy chunks (`React.lazy` + `Suspense`)
- `App` não re-renderiza por tick; ≤ 4 commits/s fora da arena em idle
- 60 fps com 10 cliques/s; zero long tasks > 50 ms recorrentes
- `!important` ≤ 10 em todo o CSS; `index.css` apenas agregador
- Zero requisições externas de sprites no caminho normal (sprites locais em `public/sprites/`)
