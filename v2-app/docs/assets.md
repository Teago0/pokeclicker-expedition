# Assets — origem, licença e limitações

**PokéClicker é um projeto de fã, sem fins lucrativos.** Pokémon, os nomes
das espécies, os sprites e os itens são propriedade da Nintendo, Game Freak
e Creatures Inc. Nada aqui é licenciado: é conteúdo de terceiros usado num
projeto pessoal de fã, que pode ser retirado do ar a pedido dos detentores.
Não use estes arquivos comercialmente nem os redistribua como se fossem seus.

## O que há no bundle

| Asset | Onde | Origem |
|---|---|---|
| Sprites das 151 espécies de Kanto + Steelix/Scizor + 17 formas Mega (96×96, frente) | `public/sprites/pokemon/<id>.png` | Copiados do clone de referência do jogo atual do Thiago (`pokeclicker-roulette-multi-2026-12-15`), que os mantinha localmente. São os sprites clássicos distribuídos pela comunidade PokéAPI (repositório PokeAPI/sprites) — arte oficial da Game Freak, sem licença livre. |
| Sprites de costas (normal + shiny) das mesmas 170 formas | `public/sprites/pokemon/back/[shiny/]<id>.png` | Baixados na Fase 5 do mesmo repositório PokeAPI/sprites e vendorizados no bundle (sem hotlink em runtime). Cobertura: 170/170 normal e 170/170 shiny. Mesma situação de licença acima. |
| Sprites de itens (bolas, pedras, doces…) | `public/sprites/items/*.png` | Idem: clone de referência; ícones oficiais dos jogos, sem licença livre. |
| Dados de espécies/rotas (nomes, tipos, evoluções, líderes) | `src/data/pokemon.ts`, `src/data/routes.ts` | Snapshot gerado por `scripts/generate-kanto-snapshot.mjs` a partir dos dados do clone de referência (autorizado pelo Thiago). Runtime não chama a PokéAPI. |
| Fontes Silkscreen e Chakra Petch | via Fontsource (npm) | SIL Open Font License 1.1. |
| Sons | sintetizados em WebAudio (`src/platform/audio.ts`) | Nenhum arquivo de áudio de terceiros. |
| Ícones desenhados (Pokébola do HUD, ovo, Cabo Link) | CSS em `src/styles/` | Desenho próprio em CSS, inspirado nos itens oficiais. |

## Limitações conhecidas

- **Sem sprites shiny locais**: o clone de referência buscava shiny via CDN
  do GitHub (hotlink), o que a refação proíbe. Shiny é representado por
  filtro de cor + brilho ✦ sobre o sprite normal. Curadoria de shiny local
  fica para a Fase 4, se o Thiago quiser.
- **Parceiro de costas**: cobertura completa (170/170 + shiny). Forma futura
  sem sprite back cai graciosamente para o frontal via `onError`, sem hotlink.
- **Sem sprite do Cabo Link e do Ovo**: ícones em CSS.
- Sprites são servidos do próprio bundle (sem hotlink), com `loading`
  preguiçoso na Pokédex; o palco carrega só o inimigo/parceiro atuais.

## Rodada fan game (2026-12-16) — assets de UI vendorizados

Pesquisa: Eevee Expo "Free Battle UI" (free-to-use em fan game, sem
monetização) não tinha download direto acessível no ambiente; itch.io
packs equivalentes eram pagos ou genéricos. Assets reais usados vêm do
mesmo repositório já documentado acima (PokeAPI/sprites, arte oficial
sem licença livre, projeto de fã não comercial), baixados e
vendorizados localmente — nenhum hotlink em runtime:

| Asset | Onde | Uso |
|---|---|---|
| Party/menu icons Gen VII (151 + Steelix/Scizor) | `public/sprites/icons/<id>.png` | Party screen (Equipe) |
| Badges 1–8 | `public/sprites/badges/<n>.png` | Chips de insígnia na Jornada |
| Type icons Gen IX (18) | `public/sprites/types/<id>.png` | Vendorizados; chip mantém rótulo PT (ícone traz texto EN) |
| Item sprites de menu (town-map, bicycle, coin-case, vs-seeker, lucky-egg…) | `public/sprites/ui-items/*.png` | Ícones das abas/nav |

Recriado em CSS (sem asset livre equivalente): databox de HP dos jogos
principais (placa, chanfro, HP segmentado por faixa, EXP, mini
Pokébola de capturado), caixas de diálogo creme de borda dupla, party
screen, trilha da Jornada. Backup pré-virada: branch/tag
`backup/pre-fangame-ui-2026-12-16` (commit `0aee1c6`).

## Rodada sprites reais de UI (2026-12-16)

Backup do estado anterior: branch/tag `backup/pre-sprites-ui-2026-12-16`.

Sprites **reais dos jogos Gen III** vendorizados em `public/sprites/ui/`
pelo script reproduzível `scripts/vendor_ui_sprites.py`, a partir da
decompilação pública **pret/pokeemerald** (`graphics/*` no GitHub).
Arte oficial Game Freak, sem licença livre — projeto de fã não comercial,
sem hotlink em runtime. O índice 0 da paleta (transparente no GBA) vira
alpha 0 e cada sprite é recortado no conteúdo:

| Asset | Origem na decompilação | Uso |
|---|---|---|
| `databox-foe.png` / `databox-partner.png` | `battle_interface/healthbox_singles_opponent.png` / `healthbox_singles_player.png` | Placa de HP literal do jogo (inimigo/parceiro) |
| `hp-bar.png` / `exp-bar.png` | `battle_interface/hpbar.png` / `expbar.png` | Barra HP segmentada e EXP dentro da placa |
| `caught-indicator.png` | `battle_interface/ball_caught_indicator.png` | Mini Pokébola de já-capturado na placa |
| `arrow-cursor.png` / `scroll-indicator.png` | `interface/arrow_cursor.png` / `scroll_indicator.png` | Cursor de seleção (aba ativa, parceiro, diálogo) |
| `party-ball.png` | `party_menu/pokeball.png` | Aba Equipe e marcador "você está aqui" da Jornada |
| `bag.png` | `bag/bag_male.png` (1º frame) | Aba/cabeçalho da Mochila |
| `dex-caught-ball.png` | `pokedex/caught_ball.png` | Capturado na Pokédex |
| `window-frame.png` / `message-box.png` | `text_window/1.png` / `message_box.png` | Moldura de diálogo/painéis (border-image) |

Recriado/ajustado por cima do sprite real: texto da placa (nome/Nv/números
em fonte legível), cor da barra HP por faixa (filtro sobre o sprite),
preenchimento EXP sobre a faixa do databox do parceiro. Eevee Expo/itch.io
continuam sem download direto utilizável no ambiente; a decompilação
pública foi a fonte acessível e fiel.

## Grande revisão visual (2026-12-16) — plataformas de batalha reais

Backup do estado anterior: branch/tag `backup/pre-revisao-visual-2026-12-16`.

Plataformas elípticas **reais dos jogos Gen III** vendorizadas em
`public/sprites/battle/platform-<bioma>.png` pelo script reproduzível
`scripts/vendor_battle_platforms.py`, a partir da decompilação pública
**pret/pokeemerald** (`graphics/battle_environment/<ambiente>/tiles.png`):
grass=`long_grass`, forest=`tall_grass`, cave/tower=`cave`,
water=`water`, pond=`pond_water`, gym=`building`, city=`rock`,
elite=`stadium`, sand=`sand`, sky=`sky`. A elipse do inimigo
(128×32) é recortada dos tiles e o fundo ao redor vira alpha por
flood fill. Arte oficial Game Freak, sem licença livre — projeto de
fã não comercial, sem hotlink em runtime. O fundo do palco é o
gradiente céu/chão limpo dos jogos Gen III (o background original é
gradiente + plataformas; não há ilustração de árvores para rippar).

## Sprites animados Gen V (2026-12-16)

Pedido do Thiago: Pokémon com animações em batalha. GIFs animados
**Gen V (Black/White)** vendorizados em
`public/sprites/pokemon/animated/[back/][shiny/]<id>.gif` pelo script
reproduzível `scripts/vendor_animated_sprites.py`, a partir do mesmo
repositório **PokeAPI/sprites** (`sprites/pokemon/versions/generation-v/black-white/animated/`).
Arte oficial Game Freak, sem licença livre — projeto de fã não
comercial, sem hotlink em runtime.

Cobertura medida: **170/170 frente, 170/170 costas, 170/170 shiny,
170/170 costas shiny** (151 de Kanto + Steelix/Scizor + 17 Megas —
inclusive Mega tem GIF animado nessa fonte; nenhum fallback por
ausência). Total: 680 GIFs, ~26 MB no bundle local/standalone; na
publicação GitHub Pages eles vão como arquivos de texto base64
carregados sob demanda (só o inimigo/parceiro atuais), para não
inflar o JS. Uso: inimigo, parceiro de costas, captura e revelação
Mega. `prefers-reduced-motion`, forma sem GIF ou erro de carga caem
para o PNG estático. Painéis/Pokédex continuam estáticos (performance).

## Loader e publicação (revisão 24 — não repetir revisões 21/22/23)

Como o jogo carrega asset, em qualquer ambiente:

| Asset | Mecanismo | Publicado `/v2/` | Dev local | Standalone `file://` |
|---|---|---|---|---|
| Sprites PNG (743) | Embutidos em `src/data/spriteData.ts` (data URI) | Dentro do JS | Dentro do JS | Dentro do HTML |
| GIFs animados (680) | `anim/[back/][shiny/]<id>.txt` base64 sob demanda → blob URL | `public/v2/anim/` versionado | Vite serve `../public/v2/anim` em `/anim/` (só `serve`) | Sem acesso: cai no PNG estático |
| Fontes Fontsource | Embutidas no CSS (`assetsInlineLimit` no `vite.config.ts`) | Dentro do CSS | Dentro do CSS | Dentro do HTML |

**Não** referenciar sprite por caminho de arquivo (`sprites/...`): a
árvore `public/sprites/` da raiz é a do jogo atual e só tem Pokémon de
frente + itens — back/shiny/ui/ui-items/icons/types/badges/animated não
existem lá e dão 404 (regressão da revisão 22, corrigida na 24). A
alternativa de versionar a árvore completa foi descartada por duplicar
~1.238 binários de dados que já estão no repo (`spriteData.ts` +
`anim/*.txt`).

Checklist de publicação em `public/v2/` (só com aprovação do Thiago):

```bash
cd v2-app
npm run check
VITE_BASE=/pokeclicker-expedition/v2/ npm run build
node scripts/verify-build.mjs          # dist/ publicável?
# copiar dist/index.html + dist/assets/* para ../public/v2/,
# preservando ../public/v2/anim/ e apagando bundles JS/CSS antigos
node scripts/verify-build.mjs ../public/v2   # sem órfão, sem 404 de fonte/sprite
```

`verify-build.mjs` reprova: JS sem sprites/plataformas embutidos,
referência a `sprites/pokemon/animated/*.gif`, CSS com qualquer
`url(...)` de arquivo (fonte, plataforma ou frame — publicação é só
texto, o arquivo nunca chega lá; plataforma/window-frame vêm inline do
`SPRITE_DATA`) e bundle órfão não referenciado pelo `index.html`.
O caminho parcial da revisão 23 (`spriteBase`/`embeddedSprites`) foi
removido na 24: um loader só, o completo.
