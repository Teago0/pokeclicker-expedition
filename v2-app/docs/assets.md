# Assets — origem, licença, fontes de verdade e limitações

**PokéClicker é um projeto de fã, sem fins lucrativos.** Pokémon, os nomes
das espécies, os sprites e os itens são propriedade da Nintendo, Game Freak
e Creatures Inc. Nada aqui é licenciado: é conteúdo de terceiros usado num
projeto pessoal de fã, que pode ser retirado do ar a pedido dos detentores.
Não use estes arquivos comercialmente nem os redistribua como se fossem seus.

Estado documentado: **revisão 25 publicada** em
https://teago0.github.io/pokeclicker-expedition/v2/ , com os PRs #29
(clone limpo), #31 (fixtures/harness de save) e #37 (pacote de beleza +
UI Gen III) já na `main`. Merge na
`main` não publica o v2 sozinho: o publicado é o conteúdo commitado em
`public/v2/` na raiz do repositório. O processo e o checklist de release
ficam em [`legado-virada-v2.md`](legado-virada-v2.md).

## Fontes de verdade hoje

Não existe `v2-app/public/sprites/` versionado. Esse caminho aparece em
scripts e em registros históricos como pasta local de geração; quem
procurar sprite lá num clone limpo não encontra nada. As fontes reais são:

| Asset | Fonte de verdade versionada | Como chega ao jogador |
|---|---|---|
| PNG frente, costas, costas shiny, ícones, badges, tipos, UI, ui-items e itens | `src/data/embeddedSprites.ts` (`EMBEDDED_SPRITES`, gerado — não editar à mão) | `spriteUrl()` em `src/config/spriteBase.ts` devolve data URI. Se uma chave futura não estiver embutida, o fallback aponta para `sprites/<path>` na raiz do site; chave nova sem embutir é caminho silencioso para 404 e precisa de teste. |
| Plataformas de batalha (8) e `window-frame.png` | `src/assets/battle/platform-*.png` e `src/assets/ui/window-frame.png` (versionados no PR #29, byte-idênticos às cópias embutidas) | O CSS referencia os arquivos e o Vite, com `assetsInlineLimit` alto, embute como data URI no CSS publicado. Clone limpo builda sem `url()` de asset não resolvida. |
| Cópia legada de sprites | `src/data/spriteData.ts` (`SPRITE_DATA`) | Não é runtime: nenhum import em `src/` fora de testes. Existe como manifesto/cópia de conferência dos testes visuais; divergência silenciosa contra `EMBEDDED_SPRITES` é risco conhecido, com travas de igualdade nos testes do PR #29 para plataformas/window-frame e costas. |
| GIF animado Gen V frente/costas/shiny/costas shiny | `public/v2/anim/[back/][shiny/]<id>.txt` na raiz do repo (680 arquivos, base64 em texto) + dimensões em `src/data/animatedSprites.ts` | O loader busca `anim/...txt` sob a base publicada, valida o prefixo `GIF8`, cria blob URL em cache e anima. Erro de carga, silhueta, forma sem dimensão ou `prefers-reduced-motion` caem para o PNG estático. |
| Fontes Silkscreen e Chakra Petch | Pacotes npm `@fontsource/*` no lockfile, imports em `src/main.tsx` | `assetsInlineLimit` no `vite.config.ts` embute woff/woff2 como data URI no CSS. Remover essa configuração quebra fonte no Pages sem quebrar o build — foi regressão das revisões 21–23. |
| Favicon | Data URI em `index.html` | Copiado no build. |
| Sprites da raiz do site | `public/sprites/` na raiz do repo | São os sprites do v1 e o fallback do `spriteUrl()`. Não contêm costas/UI/badges/tipos do v2; não são fonte do v2. |
| Publicado v2 | `public/v2/index.html` + `public/v2/assets/` + `public/v2/anim/` commitados | O workflow de deploy builda a raiz e copia `public/` para o Pages. `public/v2/` é artefato publicado: só muda em PR de publicação aprovado, nunca editado à mão fora disso. |
| Dados de espécies/rotas | Snapshot versionado em `src/data/` | Runtime não chama a PokéAPI. |
| Sons e confetti | Síntese WebAudio em `src/platform/audio.ts`, camada ZzFX opcional (`src/platform/zzfxLayer.ts`, pacote `zzfx`) e `canvas-confetti` | Nenhum arquivo de áudio de terceiros. ZzFX e confetti são chunks lazy (`public/v2/assets/ZzFX-*.js`, `confetti.module-*.js`) referenciados pelo JS principal, não pelo `index.html` — fazem parte do publicado e nunca são bundle órfão. |

Cobertura medida: 170 formas (151 de Kanto + Steelix/Scizor + 17 Megas)
em frente, costas, costas shiny e nos quatro conjuntos de GIF
(170 × 4 = 680 arquivos `anim/*.txt`). Shiny é sprite real, não filtro
de cor; filtro só resta como fallback estático frontal quando o GIF não
carrega. O detalhe da Pokédex anima; a grade continua estática por
performance. Uso dos GIFs: inimigo de frente, parceiro de costas,
captura, detalhe da Pokédex e prévia/cinemática Mega.

Bundles órfãos: `public/v2/assets/` ainda guarda bundles de publicações
anteriores não referenciados pelo `index.html` atual. Antes de apagar,
conferir também as referências dentro do JS principal: desde a revisão 25
os chunks lazy de ZzFX e confetti só aparecem lá e são parte do publicado.
A limpeza acontece junto da próxima publicação aprovada, com QA do
publicado depois — nunca como “limpeza” isolada, e nunca apagando
`public/v2/anim/`.

## Origem dos assets

- Sprites de espécies, costas, itens, ícones, badges e tipos: arte
  oficial da Game Freak distribuída pela comunidade em PokeAPI/sprites,
  vendorizada localmente, sem hotlink em runtime e sem licença livre.
- Sprites de UI e plataformas Gen III: decompilação pública
  pret/pokeemerald (`graphics/*`), com paleta transparente convertida
  para alpha e recorte no conteúdo. Arte oficial, mesma situação acima.
- GIFs Gen V: PokeAPI/sprites
  (`sprites/pokemon/versions/generation-v/black-white/animated/`),
  convertidos para `anim/*.txt` base64 no publicado para carregar sob
  demanda sem inflar o JS.
- Fontes Silkscreen e Chakra Petch: SIL Open Font License 1.1, via
  Fontsource.
- Ícones desenhados (Pokébola do HUD, ovo, Cabo Link) e databox/placas:
  CSS próprio inspirado nos jogos, sobre sprites reais quando existem.

## Geração e lacunas conhecidas

- `scripts/generate-embedded-sprites.mjs` lê a pasta local de geração
  `v2-app/public/sprites/` (não versionada) e gera
  `embeddedSprites.ts`. Em clone limpo o gerador não roda; o arquivo
  gerado é a cópia versionada. Quem regenerar precisa da pasta local e
  deve conferir o diff inteiro antes de abrir PR.
- Scripts `vendor_*.py` e `fetch-sprites.mjs` regeneram a pasta local de
  geração. Não há script versionado que converta GIF vendorizado em
  `public/v2/anim/*.txt`, nem script de publicação do v2: os dois passos
  são manuais e seguem o checklist de
  [`legado-virada-v2.md`](legado-virada-v2.md). Criar um `publish-v2`
  com travas é fatia futura combinada entre os Muses.
- O pacote standalone `file://` não alcança `anim/`: GIF cai para PNG
  estático. Comportamento esperado, não bug.
- O cache de blob URLs dos GIFs não tem teto nem revogação; sessão longa
  com muitas espécies pode acumular memória. Risco conhecido de
  performance, sem correção nesta fatia de documentação.

## Limitações

- Sem sprite do Cabo Link e do Ovo: ícones em CSS.
- Forma futura sem sprite de costas/GIF cai para o frontal/PNG via
  fallback, sem hotlink.
- Nenhum asset é licenciado para uso comercial ou redistribuição.
