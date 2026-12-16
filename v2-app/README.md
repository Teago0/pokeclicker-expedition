# PokéClicker — Kanto Expedition (v2)

Refação completa do PokéClicker, do zero, para parecer um **jogo de Pokémon**
(menus clássicos, caixa de diálogo creme, grade de comandos), não um painel.
Plano e auditoria: [`../fase-0-analise-e-plano.md`](../fase-0-analise-e-plano.md).
Decisões aprovadas e gates: [`docs/decisoes-e-gates.md`](docs/decisoes-e-gates.md).
Origem dos assets: [`docs/assets.md`](docs/assets.md).

> Projeto de fã, sem fins lucrativos. Pokémon © Nintendo/Game Freak/Creatures.
> Sprites são conteúdo de terceiros (ver `docs/assets.md`). Dados de espécies
> via snapshot local gerado do clone de referência — sem API em runtime.
> Fontes Silkscreen e Chakra Petch (OFL, via Fontsource).

## Estado: Fase 5 — balanceamento, QA e legado (16/12/2026, local, não publicado)

Kanto de ponta a ponta: escolha do inicial → rotas → 8 ginásios → Elite Four
→ Campeão → pós-jogo (aves lendárias, Caverna de Cerulean).

- **Batalha**: clique/hold (mouse = teclado, 240 ms), DPS idle do time
  capturado, vantagem de tipo comunicada, crítico, números flutuantes,
  partículas, shake, HP segmentado.
- **Captura**: bola escolhida (Poké/Great/Ultra/Master) arremessada a cada
  selvagem derrotado, animação de captura, Pokédex visto/capturado/shiny.
- **Equipe**: slots até 6, caixa, parceiro trocável, evolução por nível e
  por pedra/Cabo Link, Rare Candy.
- **Jornada**: 27 etapas, ginásios/Elite/campeão com **timer como pressão
  principal** (placa de HP do parceiro só em chefe, à direita), marcos leves
  (Ponte Nugget, Zona do Safari, Silph Co. com Master Ball…), avanço
  automático que para antes de chefe, viagem livre sem anti-farm.
- **Economia em ₽** (moeda única): PokéMart, treino de clique, slots,
  pedras, boosters, ovos por passos de batalha e 4 melhorias visuais do
  mapa. **Sem ajudantes/helpers.**
- **Poké-Roleta**: giro grátis com cooldown + extras em ₽, multi-spin
  1–100 com progresso e resumo agrupado, buffs somando duração, sem
  jackpot de Rayquaza/Mega/lendário.
- **Meta e onboarding**: Próxima Meta sempre visível, desbloqueios graduais,
  dicas contextuais nos primeiros minutos.
- **Offline** com tela de boas-vindas (₽/XP/capturas/ovos, teto 8 h),
  **pacote de legado** do save antigo, sons WebAudio com mute/volume,
  responsivo desktop + mobile, `prefers-reduced-motion` como teto de efeitos.
- **Rebirth** só abre após vencer a Liga (pós-campanha), com árvore de
  talentos, Mega Evolução e cinemáticas puláveis sob failsafe — nada
  disso é exigido para zerar a campanha (bot de simulação prova).
- **Fase 4.5**: alma visual do v1 sem sua poluição de sistemas —
  comandos semânticos táteis, biomas ilustrados em camadas, dano
  flutuante grande, Mega sem anel azul e brilho forte no contorno.
- **Fase 5**: boot na Equipe (nunca no Menu), parceiro de costas com idle
  e lunge, selo de meta sem banner duplo, auditoria de balanceamento/farm,
  QA de zonas mortas, save robusto e roteiro de virada em
  [`docs/legado-virada-v2.md`](docs/legado-virada-v2.md) (sem publicar).

## Rodar e testar

```bash
npm install
npm run dev        # desenvolvimento — abra o endereço que o Vite mostrar
npm run check      # lint + type-check + testes unitários + build (rodar em todo commit)
npm run sim        # bot casual sem Rebirth/Mega joga a campanha e reporta o ritmo
npm run e2e        # Playwright: inicial → batalha → menus → save/reload (+ screenshots)
npm run build      # build de produção (deploy estático; VITE_BASE=/v2/ p/ o Pages)
```

> **Limitação do ambiente de desenvolvimento (15/12/2026):** o Chromium do
> Playwright neste ambiente não alcança o servidor local
> (`ERR_CONNECTION_REFUSED` em 127.0.0.1), então o e2e e os screenshots
> renderizados não rodaram aqui — o teste está escrito e gera
> `docs/screenshots/fase2-desktop.png`/`fase2-mobile.png` onde o navegador
> alcança o preview. Para ver o jogo: `npm run dev`.

## Simulador (ritmo medido)

`npm run sim` — bot perfeito a 2,5 cliques/s, sem Rebirth/Mega (humano
casual é bem mais lento, em sessões com offline entre elas):

- Liga vencida em ~40,5 min de jogo ativo; 1ª insígnia aos ~5,0 min.
- Pokédex 91/151 ao fim da campanha; parceiro Nv 35.
- PM da primeira renascença (run completa): **21** (âncora aprovada 20–28).
- Maior gap sem compra acessível: 82 s. TTK de entrada por etapa no relatório.
- O cenário roda como teste em `tests/sim/campaign.test.ts`.

## Arquitetura (dependência só para baixo)

```
src/
  core/       lógica pura (engine, economy, goals, offline, prestige, rng)
  data/       snapshot versionado (151 espécies, 27 etapas, itens, melhorias)
  config/     balance.ts — TODOS os números do jogo
  platform/   save (slots+checksum+migração v1→v2), export/import, áudio
  store/      Zustand fora do React; loop rAF + passo fixo com acumulador
  ui/         design system + painéis (equipe, mochila, Pokédex, roleta…)
  fx/         partículas Canvas 2D com object pooling
  styles/     tokens do design system + layout/temas de palco
public/sprites/  sprites locais curados (sem hotlink)
tests/        core/ + sim/ (Vitest) · e2e/ (Playwright)
scripts/      simulate-balance.ts, bot.ts, generate-kanto-snapshot.mjs
```

## Regras que não se quebram

- Moeda única de loja: **₽** (PM só no prestígio opcional pós-Liga).
  Sem QP/BP/fragmentos.
- **Sem escada de ajudantes**: DPS idle vem do time capturado; ₽ vai para
  time, itens e poucas melhorias com efeito visual no mapa.
- Rebirth é aceleração opcional **pós-campanha** — a campanha fecha sem
  prestígio e sem Mega (bot no CI). Coleção sagrada: Pokédex, shinies,
  insígnias e Mega Stones nunca resetam. Nada trancado atrás de PM.
- Placa de HP do parceiro só em chefe/ginásio, à direita. Mega (Fase 3):
  bola preta que racha + brilho abraçando o contorno (nunca aura radial).
- Save `pokeclicker_v2_*` em dois slots com checksum; modo ADM (5 cliques na
  Pokébola) isolado do save real, com restauração ao desligar.
- Só `transform`/`opacity` animam; `prefers-reduced-motion` é teto.
