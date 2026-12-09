# PokéClicker: Kanto Expedition

Jogo incremental (clicker/idle) ambientado em Kanto, desenvolvido com **React 19 + TypeScript + Vite**, estética inspirada nos menus de Pokémon Switch / Legends: Z-A / Nintendo DS, e sistema completo de Pokédex (1–151), Time de Elite, Berries, Ovos, Expedições, Mochila & Forja, Torre de Batalha e Árvore de Talentos (Rebirth).

## Scripts Principais
- `npm run dev` — Servidor de desenvolvimento Vite (`http://localhost:5173/pokeclicker-kanto/`)
- `npm run build` — Verificação TypeScript (`tsc -b`) + build de produção com lazy chunks
- `npm run lint` — Análise estática com `oxlint`
- `npm test` — Suíte de testes unitários e regressão com `vitest`
- `npm run sim -- after` — Simulador determinístico de balanceamento (`scripts/simulate-balance.ts`)
- `node scripts/fetch-sprites.mjs` — Sincroniza os sprites estáticos de Pokémon (1–151) e itens para `public/sprites/`

## Arquitetura & Pastas
- `src/styles/` — Design System modular em `@layer` (`layers.css`, `tokens.css`, `themes.css`, `components.css`, `app-overrides.css`) com 3 temas (`rotom-dark`, `oled-night`, `light`)
- `src/components/ui/` — Componentes base (`Button`, `Card`, `Modal`, `Tag`, `ProgressBar`, `ScrollArea`, `LockedState`)
- `src/utils/gameMath.ts` — Matemática pura de combate, compras em massa `O(1)`, evolução, Rebirth, sanitização e persistência (`pokeclicker_kanto_save_v5` + backup automático)
- `src/hooks/useNow.ts` — Relógio compartilhado de 1s via `useSyncExternalStore`
- `docs/` — Auditoria de UI (`docs/ui-audit/`), baseline de performance (`docs/perf/BASELINE.md`), especificação de Rebirth (`docs/REBIRTH.md`) e curvas de balanceamento (`docs/balance/`, `docs/BALANCE_CHANGELOG.md`)

## Atalhos de Teclado
- `Espaço` / `Enter`: Atacar
- `1` / `2` / `3`: Skills (X-Attack / Ultra Tática / Pay Day)
- `←` / `→`: Navegar entre rotas desbloqueadas
- `P`: Abrir Pokédex | `M`: Abrir Mapa de Kanto
