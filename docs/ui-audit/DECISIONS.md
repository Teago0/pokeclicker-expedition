# Design & Architecture Decisions (`DECISIONS.md`)

## 1. Design System & CSS Architecture
- **Stack:** CSS puro modular em `src/styles/` organizado em `@layer reset, tokens, base, components, themes, utilities;` sem Tailwind ou bibliotecas pesadas de UI.
- **Temas:** `rotom-dark` (padrão — Indigo/Switch Navy), `oled-night` (OLED Black) e `light` (Claro Pokémon DS/Switch), controlados exclusivamente por variáveis CSS em `[data-theme="..."]` sem overrides de seletor espalhados.
- **Tipografia:** `Outfit` / `Plus Jakarta Sans` (600, 700, 800) para UI e `Chakra Petch` (600, 700) para números/contadores com `font-variant-numeric: tabular-nums`. Mínimo de `12px` para qualquer texto informativo.
- **Ícones & Sprites:**
  - Ícones de UI: exclusivamente `lucide-react` + SVGs customizados (zero emojis como ícones de UI).
  - Sprites de Pokémon e Itens: servidos localmente a partir de `public/sprites/` com fallback SVG único (nunca caixa branca ou emoji). Script `scripts/fetch-sprites.mjs` documentado para sincronização offline.

## 2. State & Performance Architecture
- **Store externa (`src/store/gameStore.ts`):** `useSyncExternalStore` separando snapshot estrutural (inventário, time, rota, flags, upgrades) de fatias de alta frequência (HP do inimigo, barra de combo/fever, texto de ataque), evitando re-render de `App`, `TeamColumn` e `PokeMartColumn` a cada tick de 100ms.
- **Game loop único:** `requestAnimationFrame` / ticker único baseado em `dt` real (`performance.now()`), com catch-up determinístico em `visibilitychange` para o tempo em aba oculta.
- **O(1) Math:** Compras em massa (`1x`, `10x`, `25x`, `MAX`) calculadas via fórmula fechada de progressão geométrica em vez de loops `while` por frame/render.

## 3. Persistência & Segurança
- **Chave preservada:** `pokeclicker_kanto_save_v5` mantida por compatibilidade retroativa, adicionando `saveVersion` e pipeline `migrateSave()` -> `sanitizeState()`.
- **Proteção contra perda:** Flush em `visibilitychange`, `pagehide` e `beforeunload`, além de backup automático da última versão válida (`pokeclicker_kanto_save_v5_backup`).
- **Sem reset acidental:** Remoção do botão "teste rápido" de 1 clique; reset de progresso apenas mediante confirmação explícita digitando `"RESETAR"`. Ferramentas de QA isoladas atrás de `?debug=1`.

## 4. Notação Numérica (`formatNumber`)
- Padrão `pt-BR` com vírgula decimal:
  - `< 10.000`: `toLocaleString('pt-BR')` (ex.: `9.999`)
  - `>= 10.000`: compacto com até 2 casas decimais **sem zeros finais** (`10K`, `100K`, `1M`, `1,5M`, `50M`, `1B`) ou notação científica quando configurado pelo usuário (`'compact' | 'scientific'`).
