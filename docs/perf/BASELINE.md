# Performance & Bundle Baseline — Antes vs. Depois

Data: 2026-12-09
Build Tool: `tsc -b && vite build` (Vite 6.4.6)

| Métrica | Antes (Fase 0) | Depois (Fase 10) |
|---|---|---|
| **JS Inicial (`dist/assets/index-*.js`)** | 477.95 kB raw (145.69 kB gzip) | **417.52 kB raw (130.71 kB gzip)** |
| **Lazy Modal Chunks** | 0 (tudo no bundle inicial) | **12 modais em chunks sob demanda** (`0.98 kB`–`3.53 kB` gz) |
| **Cálculo de Compra em Massa (`MAX`)** | Loop `while` até 250 iterações | **Fórmula geométrica fechada `O(1)`** |
| **Loop de Jogo** | `setInterval` fixo sem `dt` | **`dt` real (`performance.now()`) + catch-up em `visibilitychange`** |
| **Relógio de UI (cooldowns/timers)** | `Date.now()` no render em múltiplos componentes | **Hook compartilhado `useNow()` (`useSyncExternalStore`)** |
| **Memoização de Combate** | Recomputava a cada tick (`totalPlaySeconds` / `money`) | **Deps estritas excluindo `money`, `questPoints`, `totalPlaySeconds`, `routeKills`** |
| **Sprites Estáticos & Itens** | 100% CDN externo | **191 sprites locais em `public/sprites/`** + fallback SVG/`lucide-react` |
| **Arquitetura CSS** | Monólito de 6.594 linhas em `index.css` | **Camadas `@layer` em `src/styles/` (`layers`, `tokens`, `themes`, `components`, `app-overrides`)** |
