# Legado e preparação da virada /v2/ (Fase 5 — NÃO publicado)

Estado em 16/12/2026: o v2 vive **só localmente** na branch `v2` deste
repositório. Nada foi publicado, nenhum push foi feito e o v1 publicado na
`main` (https://teago0.github.io/pokeclicker-expedition/) está intacto.
Este documento é o roteiro para quando o Thiago aprovar a virada.

## O que é o v2

Refação completa do PokéClicker (Kanto): batalha clique/hold + DPS do time,
captura manual e no KO, Pokédex 151, 27 etapas, 8 ginásios + Elite Four +
Campeão com timer, Poké-Roleta multi-spin, Mega Evolução (17 pedras, bola
preta estilo Legends Arceus, brilho no contorno), Rebirth pós-Liga com
árvore de 16 talentos, offline com boas-vindas, pacote de legado do save v1,
áudio WebAudio próprio, parceiro de costas na arena e failsafe global de
overlays. Moeda única (₽), sem helpers, sem sistemas paralelos.

## Invariantes (não quebrar na virada)

- Placa do inimigo à esquerda; placa do parceiro só em chefe/ginásio, à direita.
- Brilho da Mega abraça o contorno (`drop-shadow` em camadas); nunca aura
  radial, anel ou bloco.
- Mega/Rebirth puláveis após a 1ª vez, sob o failsafe global de overlays.
- Coleção sagrada: Rebirth nunca apaga Pokédex, shinies, insígnias, Mega
  Stones, Key Stone, PM ou talentos. Nada trancado atrás de PM.
- Campanha zerável sem Rebirth e sem Mega (bot de simulação prova: Liga em
  ~40,5 min de bot perfeito, 1ª renascença 21 PM).
- Só `transform`/`opacity` animam; `prefers-reduced-motion` total; partículas
  Canvas 2D com object pooling; Silkscreen/Chakra Petch, rótulos ≥ 12 px.
- Um único objetivo visível (Próxima Meta). Números de balanceamento só em
  `src/config/balance.ts`.
- Save v2 em namespace próprio (`pokeclicker_v2_save_a/b`, dois slots com
  checksum, carrega o mais novo); o save do v1 é lido uma vez para o pacote
  de legado e nunca sobrescrito.

## Como publicar em /v2/ quando o Thiago aprovar

1. Backup primeiro: branch de backup da `main` atual do repositório publicado
   (`Teago0/pokeclicker-expedition`) antes de qualquer escrita no GitHub.
2. Build com base `/v2/`: `VITE_BASE=/v2/ npm run build` — o `vite.config.ts`
   já aceita a base por ambiente; sprites/fontes são relativos ao bundle.
3. Publicar o conteúdo de `dist/` na subpasta `v2/` do GitHub Pages **sem
   tocar na raiz** (o v1 continua servindo em `/`). Conferir propagação do
   Pages e cache antes de anunciar.
4. Validar no ar: boot, batalha, captura, Mega, save/reload e o pacote de
   legado lendo o save do v1 na mesma origem.
5. Só depois de um período estável em `/v2/`, decidir com o Thiago se o v2
   assume a raiz (congelando o v1 como legado acessível) ou se os dois
   coexistem. Rollback = apagar a subpasta `v2/`; o v1 nunca foi alterado.

## Build jogável sem npm (playtest)

```bash
npm run build
node scripts/package-standalone.mjs <pasta-saida>
node scripts/qa-screenshots.mjs <pasta-saida> <pasta-prints>
```

O standalone é um `index.html` com script clássico no fim do `<body>` (sem
`type="module"`, caminhos relativos) que abre direto em `file://` — feito
para o PC do Thiago (Node 20.12, incompatível com o Vite do projeto). O
roteiro de QA abre esse pacote em Chromium real e joga boot → batalha →
captura → ADM → Kit Mega → Mega, gerando os prints de aceite.
