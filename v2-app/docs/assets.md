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
