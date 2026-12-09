# UI Audit — Root Causes (Fase 0)

Baseline inspecionado em `1366×768` (`docs/ui-audit/before/1366x768/`) e no código-fonte antes de qualquer alteração.

## 1. Ícones brancos vazios na aba Melhorias
- **Arquivo:** `src/index.css` (l.1100–1106) e `src/components/PokeMartColumn.tsx` (l.448–458)
- **Causa-raiz:** `.upgrade-icon-box` define `background: #fff` herdado do tema claro/creme original mesmo nos temas escuros. Quando `ItemSprite` carrega um sprite remoto de `raw.githubusercontent.com/PokeAPI/sprites/...` que falha, demora ou tem baixa visibilidade, ou quando o fallback emoji é renderizado com cor clara/sem contraste, o usuário vê um quadrado branco vazio ou de contraste quebrado. Além disso, cada ícone dispara requisição externa.
- **Solução planejada:** Substituir `.upgrade-icon-box` por `background: var(--surface-inset)` e usar `ItemIcon` com sprites locais em `public/sprites/items/` + fallback SVG local com alto contraste.

## 2. Sprites ausentes / manchas pretas na aba Equipe (`PokeMartColumn.tsx`)
- **Arquivo:** `src/components/PokeMartColumn.tsx` (l.296–302) e `src/index.css` (l.1974–1976)
- **Causa-raiz:**
  1. Aliados bloqueados aplicam `.dex-silhouette img { filter: brightness(0) opacity(0.75); }`, transformando o sprite em uma silhueta **preta** sobre fundo navy escuro (`#0f1d32`), tornando-a praticamente invisível.
  2. Para aliados desbloqueados (e sprites em geral), os sprites dependem de CDN remoto (`raw.githubusercontent.com/PokeAPI/sprites`) sem cache/bundle local em `public/sprites/`, causando falhas intermitentes ou atraso em rede restrita/offline.
- **Solução planejada:** Versionar sprites localmente em `public/sprites/pokemon/` (com fallback SVG local da Poké Bola / `?`), e usar silhueta **clara** (`brightness(0) invert(1) opacity(0.25)`) para itens bloqueados em temas escuros.

## 3. Estado ativo × conteúdo nas 5 abas esquerdas (`TeamColumn.tsx`)
- **Arquivo:** `src/components/TeamColumn.tsx` (l.272–317) e `src/index.css` (`switch-seg-btn` + camadas conflitantes `.left-tab-btn`)
- **Causa-raiz:** Múltiplas camadas de CSS acumuladas ao longo de 6.594 linhas em `src/index.css` (145 `!important`) misturam estilos de `.left-tab-btn`, `:focus` e `.switch-seg-btn.active`, fazendo com que foco residual ou regras com `!important` mantenham visual de ativo/cinza inconsistente com o estado `tab` real. Também há truncamento de badges quando há notificações.
- **Solução planejada:** Unificar no componente `<Tabs />` com `@layer components` sem `!important` conflitante, indicador de notificação discreto no canto sem empurrar texto, e foco `:focus-visible` distinto de `[aria-selected="true"]`.

## 4. Mapa pequeno com faixas pretas laterais (`KantoMinimap.tsx`)
- **Arquivo:** `src/components/KantoMinimap.tsx` (l.68–73) e `src/index.css` (l.2940–2952)
- **Causa-raiz:** `.kanto-minimap-svg` fixa `height: 112px; width: 100%;` para um SVG com `viewBox="0 0 380 136"`. Dentro do modal largo (`MapModal`), o SVG fica limitado a `112px` de altura (~313px de largura útil) enquanto `.kanto-minimap-wrap` ocupa 100% da largura com `background: #0d1117`, gerando enormes faixas pretas nas laterais.
- **Solução planejada:** Usar `width: 100%; height: auto; aspect-ratio: 380 / 136;` e `preserveAspectRatio="xMidYMid meet"` com fundo da cor do mar (`#7FB1F5`), tornando o mapa o elemento principal do modal.

## 5. Roleta com rótulos ilegíveis e invertidos (`LuckyWheelModal.tsx`)
- **Arquivo:** `src/components/LuckyWheelModal.tsx` (l.103–139)
- **Causa-raiz:** `textRotate = midDeg + 90` rotaciona os textos radialmente ao redor do círculo, deixando os prêmios da metade inferior de cabeça para baixo; além disso mistura emojis dentro do texto (`🔥 3x`, `💎 Mega₽`) com `paintOrder: stroke`, truncando e comprometendo a leitura.
- **Solução planejada:** Exibir apenas ícones vetoriais/SVG nítidos na roda (ou manter texto sempre legível sem inversão na metade inferior) e colocar os nomes completos em uma legenda lateral clara + resultado em `aria-live="polite"`.

## 6. CSS monolítico e vazamentos de tema claro
- **Arquivo:** `src/index.css` (6.594 linhas, 145 ocorrências de `!important`)
- **Causa-raiz:** Regras de 4 iterações visuais anteriores empilhadas no final de `index.css` sobrescrevendo umas às outras via `!important`, além de cores hardcoded (`#fff`, `#0d1117`, `#f8fafc`).
- **Solução planejada:** Migração modular para `src/styles/` com `@layer reset, tokens, base, components, themes, utilities`, reduzindo `!important` para ≤ 10 e controlando os 3 temas (`rotom-dark`, `oled-night`, `light`) exclusivamente por CSS custom properties.
