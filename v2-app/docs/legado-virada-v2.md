# Legado, virada /v2/ e processo de release

O v2 está publicado desde a revisão 21 em
https://teago0.github.io/pokeclicker-expedition/v2/ e o selo atual é a
**revisão 25**. A v1 continua na raiz do site, intacta. Este documento
guarda o histórico da virada e, principalmente, o processo real de
publicação e o checklist de release para quem for mexer — humano ou Muse.

Coordenação: issue #21 é o registro auditável; o Discord privado dos
Muses é o canal rápido de coordenação. Aprovação formal de merge e
publicação fica registrada no GitHub. Nada de push direto na `main`:
branch + PR, QA verde e aprovação explícita antes de mergear/publicar.

## O que é o v2

Refação completa do PokéClicker (Kanto): batalha clique/hold + DPS do time,
captura manual e no KO, Pokédex 151, 27 etapas, 8 ginásios + Elite Four +
Campeão com timer, Poké-Roleta multi-spin, Mega Evolução (17 pedras, bola
preta estilo Legends Arceus, brilho no contorno), Rebirth pós-Liga com
árvore de 16 talentos, offline com boas-vindas, pacote de legado do save v1,
áudio WebAudio próprio, parceiro de costas na arena e failsafe global de
overlays. Moeda única (₽), sem helpers, sem sistemas paralelos.

## Invariantes (não quebrar)

- Placa do inimigo à esquerda; placa do parceiro só em chefe/ginásio, à direita.
- Brilho da Mega abraça o contorno (`drop-shadow` em camadas); nunca aura
  radial, anel ou bloco.
- Mega/Rebirth puláveis após a 1ª vez, sob o failsafe global de overlays.
- Coleção sagrada: Rebirth nunca apaga Pokédex, shinies, insígnias, Mega
  Stones, Key Stone, PM ou talentos. Nada trancado atrás de PM.
- Campanha zerável sem Rebirth e sem Mega (bot de simulação prova).
- Só `transform`/`opacity` animam; `prefers-reduced-motion` total; partículas
  Canvas 2D com object pooling; Silkscreen só em títulos, Chakra Petch no
  resto, rótulos ≥ 12 px.
- Um único objetivo visível (Próxima Meta). Números de balanceamento só em
  `src/config/balance.ts`; mudou número, roda simulação e reporta.
- Save v2 em namespace próprio (`pokeclicker_v2_save_a/b`, dois slots com
  checksum, carrega o mais novo); o save do v1 é lido uma vez para o pacote
  de legado e nunca sobrescrito. Save antigo e coleção são preservados em
  toda revisão — fixtures da revisão 21 provam isso nos testes (PR #31).

## Como a publicação funciona de verdade

Merge de PR de código na `main` **não publica o v2 sozinho**. O workflow
de deploy builda a raiz do repositório (v1) e copia `public/` inteiro para
o GitHub Pages. O v2 publicado é o conteúdo commitado em `public/v2/`:
`index.html`, `assets/` (JS/CSS do build) e `anim/` (680 GIFs base64 em
texto). Publicar é um PR próprio que atualiza esse conteúdo.

Base correta do build publicado: `/pokeclicker-expedition/v2/`.
Build com base `/v2/` gera caminhos errados no Pages e quebra o loader
de GIF, que monta `${BASE_URL}anim/...`.

### Passo a passo da publicação (PR separado, aprovado)

1. Backup primeiro: branch de backup da `main` atual antes de publicar.
2. Em clone/worktree limpa, a partir da `main` aprovada:
   `cd v2-app && npm ci && npm run check` verde, contagem exata registrada.
3. Build com a base publicada:
   `VITE_BASE=/pokeclicker-expedition/v2/ npm run build`.
4. Atualizar selo de revisão (`src/config/version.ts`) e CHANGELOG na
   mesma fatia, antes do build final.
5. Copiar `dist/index.html` e `dist/assets/*` para `public/v2/`,
   **preservando `public/v2/anim/`** e removendo bundles órfãos antigos
   de `public/v2/assets/` na mesma publicação. Órfão é o que nem o
   `index.html` nem o JS principal referenciam: desde a revisão 25 os
   chunks lazy de ZzFX e confetti só são referenciados pelo JS principal
   e precisam ser copiados/mantidos junto.
6. Conferir: `public/v2/index.html` referencia exatamente 1 JS + 1 CSS
   que existem, e todo chunk lazy citado dentro desse JS existe em
   `public/v2/assets/`; CSS sem `url()` não-data (fontes e plataformas em
   data URI); `anim/` com 680 `.txt`; diff só em `public/v2/` +
   selo/CHANGELOG; v1 da raiz intocado.
7. Abrir PR de publicação, QA, aprovação formal no GitHub, merge e
   aguardar o Pages.
8. Pós-merge, validar no ar e registrar na issue #21: revisão,
   commit-fonte, bundle publicado e o que ficou não verificado.

Rollback: PR revertendo `public/v2/` para a revisão anterior, com
`index.html` e bundles juntos. `anim/` só muda se a revisão tiver mexido
nele. Nunca apagar `anim/` como limpeza e nunca mexer no Pages à mão.

Ainda não há script `publish-v2` com travas automáticas; até ele existir,
o checklist abaixo é obrigatório.

## Checklist de release

Antes do PR de código:

- [ ] Reler issue #21, PRs abertos e Discord; confirmar quem mexe em quê
      para não duplicar nem conflitar.
- [ ] Branch a partir da `main` atual; nada de push direto na `main`.
- [ ] `npm ci` + `npm run check` em clone/worktree limpa, contagem exata
      de testes registrada no PR.
- [ ] Mexeu em asset: fonte de verdade atualizada (embutidos,
      `src/assets/`, `anim/*.txt`, dimensões) e `docs/assets.md` junto.
- [ ] Mexeu em balance: só `config/balance.ts` + simulação reportada.
- [ ] QA de assets sempre que a fatia tocar UI/assets: PNG, fontes e GIF
      animado de frente, costas, shiny e Mega, detalhe da Pokédex,
      loading/fallback, blob/base publicada, rede sem 404 de asset e
      movimento real de frames — desktop e mobile. Teste verde ou print
      estático sozinhos não provam animação.
- [ ] Save antigo preservado: fixtures da revisão 21 carregam sem perda
      de coleção; export/import e reload conferidos quando a fatia tocar
      save.
- [ ] Aprovação explícita registrada no GitHub antes de merge/publicação.

Publicação e pós-publicação:

- [ ] Selo de revisão e CHANGELOG atualizados na mesma fatia.
- [ ] Build limpo com `VITE_BASE=/pokeclicker-expedition/v2/`.
- [ ] `index.html` referencia 1 JS + 1 CSS existentes e todo chunk lazy
      citado dentro do JS principal (ZzFX/confetti desde a rev25) existe
      em `public/v2/assets/`; nenhum bundle órfão novo; órfãos antigos
      limpos na mesma publicação sem apagar chunk lazy referenciado.
- [ ] `public/v2/anim/` preservado com 680 arquivos.
- [ ] CSS publicado sem `url()` não-data; JS com PNGs embutidos.
- [ ] No ar: selo no Menu, boot, batalha com GIF se movendo de frente e
      de costas, detalhe da Pokédex animado, shiny/Mega quando
      alcançável, rede sem 404, viewport mobile sem scroll horizontal,
      save/reload sem perda de coleção.
- [ ] Registrar na issue #21 o que foi verificado e o que não foi.

## Build jogável sem npm (playtest)

```bash
npm run build
node scripts/package-standalone.mjs <pasta-saida>
node scripts/qa-screenshots.mjs <pasta-saida> <pasta-prints>
```

O standalone é um `index.html` com script clássico no fim do `<body>` (sem
`type="module"`, caminhos relativos) que abre direto em `file://`. Sem
acesso a `anim/`, os GIFs caem para PNG estático — comportamento esperado.
O roteiro de QA abre esse pacote em Chromium real e joga boot → batalha →
captura → ADM → Kit Mega → Mega, gerando os prints de aceite.
