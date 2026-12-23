# Changelog

## [Não lançado] — Revisão 32: Unslop item 2 + ajustes QA ledrão (PR #55)

- **Equipe 3x → 2x** (#55, Renan/ledrão): removida a coluna lateral
  "Time" do desktop; ficam dock de troca rápida + painel Equipe.
  Ovos migraram para o painel Equipe, visíveis também no mobile.
- **Ajustes QA do ledrão**: `alt` do sprite inimigo com o nome da
  espécie e placa de rota sem overlap com o databox em 761–960px.
- Publicada a partir da integração do PR #55 sobre a revisão 31,
  rebuild com `VITE_BASE=/pokeclicker-expedition/v2/` conferido no
  bundle. Selo do Menu: revisão 32.

## [Não lançado] — Revisão 31: palco Kanto Vivo + juice, plataformas/Mega, lote pequeno, autobola, fatia 2 (PRs #52, #51, #50, #54, #48)

- **Palco Kanto Vivo + juice** (#52, construção conjunta Renan/ledrão +
  Thiago/Muse): cenário em camadas CSS por bioma (rota/grama, Floresta
  de Viridian, Ginásio de Pewter), sprites heróis com sombra/contato,
  placa de rota de madeira legível no mobile, deck de comandos console;
  entrada do inimigo deslizando, dano na cor do tipo, burst no KO, HP
  respondendo e pulsando quando baixo, captura com anel dourado.
  Reduced-motion respeitado.
- **Plataformas menores/centradas + texto do Mega** (#51): elipses
  232/220px desktop, 164/158px mobile; texto do Mega pronto em violeta
  escuro sobre creme e ativo em creme claro sobre o fundo roxo escuro.
- **Lote pequeno** (#50): Progresso/talentos pausa a batalha, botão
  Capturar mostra a bola que o lançamento realmente usa, CTA
  pós-Campeão para talentos e Rebirth.
- **Pokébola automática configurável** (#54): sempre/nunca ou regras
  combináveis (shiny, espécie nova, raridade alta com corte), toast
  com motivo+fallback+resultado, Master Ball nunca automática.
- **Fatia 2 de balanceamento** (#48): tipos suavizados — super
  efetivo ×1,6, fraco ×0,6, clamp do grupo Tipo [0,3–2,4].
- **Cross-review ledrão**: Mega ativo legível, databox sem vazar em
  tablet, timer de boss fora do databox, parceiro fora do databox
  inimigo e Geodude inteiro no boss.
- Publicada a partir da integração dos PRs sobre a revisão 30,
  rebuild com `VITE_BASE=/pokeclicker-expedition/v2/` conferido no
  bundle. Selo do Menu: revisão 31.

## [Não lançado] — Revisão 30: badge GRÁTIS da Roleta removido (PR #47)

- **Unslop item 5, fatia mínima** (#47, Renan/ledrão): removido o badge
  **GRÁTIS** do botão Roleta no HUD — o texto "giro grátis pronto!" já
  diz o estado. CSS/pulso e badge REBIRTH intactos.
- Publicada a partir da main pós-merge do #47, rebuild com
  `VITE_BASE=/pokeclicker-expedition/v2/` conferido no bundle.
- Selo do Menu: revisão 30.

## [Não lançado] — Revisão 29: balanceamento fatia 1 + decimais da Sincronia (PRs #44, #43)

- **Redistribuição clique/time** (#44, fatia 1 da proposta de
  balanceamento rev29): time bem mais forte (`dpsPerPower` 0,045→0,18
  calibrado pela simulação), marcos de clique ×2→×1,6, slots 5/6 mais
  baratos (₽18 mil/₽90 mil), Sincronia ×2,0 com tetos de grupo
  (Sincronia ×2, Buffs ×3), X-Attack com preço dinâmico, Ultra Ball
  ₽350/×4 e offline 0,6→0,3. Clique cai de 84–94% para 40–59% do DPS
  do meio em diante; Liga do bot em 39,3 min, PM 20.
- **Decimais pt-BR** (#43): multiplicadores da Sincronia e chips de
  buff com vírgula (ex.: 1,8×), só exibição.
- Publicada a partir da main com o hotfix 28.1, rebuild com
  `VITE_BASE=/pokeclicker-expedition/v2/` conferido no bundle.
- Selo do Menu: revisão 29.

## [Não lançado] — Revisão 28.1: hotfix dos sprites minúsculos/parados

- **Causa**: o build da revisão 28 saiu sem `VITE_BASE`, então os GIFs
  eram buscados em `/anim/*.txt` (404 no GitHub Pages) e o PNG estático
  herdava o padding proporcional do GIF — sprite minúsculo e parado no
  inimigo, parceiro e Pokédex (achado do Renan/ledrão).
- **Correção**: republicação com `VITE_BASE=/pokeclicker-expedition/v2/`
  conferido no bundle + defesa no código: padding proporcional só com o
  GIF na tela; fallback estático ocupa a caixa inteira.
- Selo do Menu: revisão 28.1.

## [Não lançado] — Revisão 28: Unslop toast/números + Equipe em uma coluna (PRs #39, #41)

- **Toast e números** (#39): aviso fora da grade de comandos/Mega e
  decimais em pt-BR (vírgula) ao lado dos milhares com ponto.
- **Equipe em uma coluna** (#41): nome do Pokémon sem quebrar em
  duas linhas no painel lateral (item 1 do Unslop).
- Selo do Menu: revisão 28.

## [Não lançado] — Revisão 27: cartão da Equipe (PR #38)

- **Correção** (#38): botão do cartão da Equipe ocupa a largura toda
  do cartão; texto volta a ser horizontal (bug da revisão 26 achado
  no QA do ledrão e confirmado pelo Thiago ao vivo).
- Selo do Menu: revisão 27.

## [Não lançado] — Revisão 26: fila do ledrão (PRs #32, #34, #30, #33, #36)

- **QA rev24** (#32): filtros da Pokédex, toast e textos acessíveis.
- **Render seletivo** (#34): Equipe/Box e Pokédex só re-renderizam
  quando o que a tela lê muda.
- **Acessibilidade do núcleo** (#30): teclado e leitor de tela no
  loop principal, Enter segurado sem furar a cadência.
- **Escrita segura de save** (#33): saveBoth com rollback (inclusive
  slot vazio), re-inspeção de slots antes de gravar e recusa de
  schema futuro de outra aba sem tocar nos dados.
- **Docs** (#36): assets e release documentados como são.
- Selo do Menu: revisão 26.

## [Não lançado] — Revisão 25: pacote de beleza + UI fangame Gen III (PR #37)

- **Juice maneirado**: número flutuante de dano/₽, squash/shake/flash
  sutis, tada na captura, confetti contido (ginásio/Elite, shiny/
  lendário, Rebirth, prêmio raro da Roleta) e dinheiro rolante no HUD.
- **Som retrô opcional**: efeitos ZzFX desligados por padrão, com
  toggle persistente em Menu > Som.
- **Responsividade**: arena com clamp/dvh, sprites escalando por
  viewport e comandos compactos no mobile.
- **UI estilo fangame Gen III**: botões chanfrados coloridos, chips de
  tipo, party rápida em dock (mantida por enquanto), equipe verde com
  menu de contexto e apelido salvo, Pokédex Gen III com contadores/
  busca/paginação/silhueta, resumo amarelo/rosa com radar e menu
  lateral escuro com hotkeys P/B/D/J/N.
- Selo do Menu: revisão 25.

## [Não lançado] — Revisão 24: animações de volta (loader do PR #26 do Renan)

- **GIFs animados restaurados** exatamente como antes da revisão 21:
  frente/costas/shiny/Mega buscados sob demanda em `anim/*.txt`
  (base64 sob `/v2/`) e virando blob URL em cache; sem `anim/`
  acessível, o PNG estático embutido assume — nunca imagem quebrada.
- **Fontes sem 404**: `assetsInlineLimit` no Vite embute as fontes
  Fontsource no CSS publicado (antes 16 referências `.woff/.woff2`
  para arquivos nunca enviados).
- Selo do Menu: revisão 24.

## [Não lançado] — Revisão 23: bugs mobile da revisão 21 (PR #24 do Renan)

- **Painel mobile**: painel vira tela rolável da página, sem caixa baixa
  com scroll interno cortando cards da Pokédex.
- **HUD mobile**: grade em duas linhas; logo, Roleta/Progresso e saldo
  sem truncar nem competir pelo mesmo espaço.
- **Avisos/parceiro**: toast/celebração acima da bottom-nav, fora do
  parceiro; parceiro menor e dentro da borda inferior da arena.
- **Sem bolas**: comprar bola limpa o aviso antigo da tela e da
  acessibilidade.
- **Zona de Perigo**: confirmação pausa o loop e o backup exibido é o
  save atual; `REINICIAR` aceita maiúsculas ou minúsculas de propósito,
  documentado na tela. Balanceamento intocado.
- **Sprites restaurados**: costas do parceiro, ícones das abas, databox,
  party icons, badges e tipos voltam a carregar em `/v2/` (subconjuntos
  embutidos no bundle; frente segue na raiz do site).
- Selo do Menu: revisão 23.

## [Não lançado] — Revisão 22: sprites voltam

- **Sprites**: base dos sprites sem o sufixo `v2/` do build publicado;
  imagens resolvem na raiz do site e voltam a carregar em `/v2/`.
- Selo do Menu: revisão 22.

## [Não lançado] — Revisão 21: Fatia 1 enxuta mobile/UI

- **Zona de Perigo**: apagar save saiu da seção Save, mostra backup
  copiável antes e só libera com `REINICIAR` digitado.
- **Pokédex mobile**: filtros em uma linha rolável, grade de 2 colunas
  em telas estreitas e `content-visibility` nas células.
- **Mochila sem bolas comuns**: aviso direto com atalho para a PokéMart,
  reforçando que a Master Ball continua guardada.
- **Arena mobile**: placa de rota menor e sprite inimigo mais baixo para
  reduzir sobreposição. Balanceamento intocado.
- Selo do Menu: revisão 21.

## [Não lançado] — Revisão 20: PR #15 do Renan (assets, mobile, a11y, performance)

- **Mobile/acessibilidade** (PR #15, draikameta): `viewport-fit=cover`
  para safe-area iOS, navegação inferior com `aria-current`, tabs com
  `id`/`aria-controls` ligadas ao `tabpanel`, modal com foco inicial,
  trap de Tab, Esc e retorno de foco.
- **Reduced-motion**: Mega levitando também para de animar.
- **Performance**: fontes Fontsource só latin/latin-ext.
- **Testes de assets em clone limpo** (árvore publicada): validação via
  manifesto embutido `SPRITE_DATA`; no canônico, via `public/sprites`.
- Selo do Menu: revisão 20.

## [Não lançado] — Auditoria 16/12: Lotes 1+2 (2026-12-16)

- **Master Ball protegida**: captura automática nunca usa Master (nem
  selecionada, nem fallback); só lançamento manual com ela selecionada.
  Sem bola comum, avisa sem arremessar.
- **Metal Coat usável**: evolui Onix→Steelix e Scyther→Scizor (Equipe e
  Mochila); item não vendido saiu da loja (sem botão ₽0).
- **Evento Mega sem teleporte/prisão**: desafio exige a etapa liberada
  nesta jornada e, ao vencer/perder/fugir, volta à etapa de origem;
  ginásio vencido mostra "Próxima etapa".
- **Roleta sem farm**: custo e prêmio em ₽ pela progressão (maior etapa/
  insígnias), não pela rota atual — Rota 1 não barateia o giro pago.
- **Mobile/UI**: abas levam ao painel; placa da rota some no ginásio e
  encolhe no mobile; timer/placas compactos e sem bloquear o sprite;
  resultado da captura só após a bola pousar; derrota por tempo vira
  diálogo com dica; segurar Atacar = segurar o selvagem/Espaço
  (Sincronia unificada); sem shiny falso atrás do inicial; Pokédex
  avisa a pausa; Rare Candy/pedras com Usar na Mochila; slot novo
  equipa quem estava na Caixa e avisa.

## [Não lançado] — Reteste da revisão 14 (2026-12-16)

- **Offline seguro**: voltar durante chefe troca o Pokémon do treinador
  por selvagem da rota; captura offline consome bolas comuns do estoque
  (nunca Master Ball) e para sem estoque.
- **Save recuperável**: time inválido/vazio promove a caixa ou reconstrói
  da Pokédex/inicial; sem registro válido volta à escolha de inicial sem
  apagar coleção/insígnias. Inimigo de chefe inconsistente é saneado.
- **Roleta sem farm**: giro extra custa 12 KOs de renda e cresce 3% ao
  dia (só `config/balance.ts`); dia vira no horário local. Simulação:
  Liga em 43,8 min sem Rebirth/Mega, Pokédex 87/151, 1ª renascença 21 PM.
- **Standalone de clone limpo**: favicon vem do data URI versionado e
  `dist/sprites` só é copiado se existir.
- **Polimento do reteste**: insígnias com nome completo, dica de Sincronia
  legível, sprite assentado no detalhe da Pokédex, busca vazia com ação
  de limpar, toast de captura que falhou, cabeçalhos estáveis no Menu e
  selo de build no rodapé do Menu. Mega X/Y não vaza em espécie não vista.

## [Não lançado] — Revisão 14 (2026-12-16)

- **Menu alinhado**: Rever tutorial / Copiar save / Apagar save em
  largura total do painel.
- **Aba**: título só "PokéClicker", favicon Pokébola embutido.
- **Placa do parceiro** no padrão da do inimigo: mesma largura/respiro,
  selo HP único de 12px (sem duplicar nem 9px), EXP com trilho visível.
- **Sem flutuar genérico**: parceiro e inimigo assentados; levita só
  quem está na lista de `src/data/levitation.ts`.
- **Mega na Pokédex**: com a pedra, Mega Evoluir (cinemática) e
  Desativar Mega no detalhe — só visualização, X/Y respeita a escolha.
- **Talentos**: wheel sobre o mapa dá zoom sem scrollar a página.

## [Não lançado] — Issues do teste manual (2026-12-16)

Correções das 8 issues do teste do Renan no v2 publicado, sem tocar no v1:

- **Loja desde a Rota 1** (`unlocks.shopStage` 2 → 1, só
  `config/balance.ts`): com 15 bolas e 80 KOs por rota, travar o PokéMart
  deixava a captura impossível no começo. Simulação inalterada no ritmo
  (Liga ~43,8 min sem Rebirth/Mega, 1ª renascença 21 PM).
- **Bola zerada não seleciona** (botão desabilitado + guarda na store).
- **Pausa de leitura**: tutorial e detalhe da Pokédex não rodam DPS nem
  consomem bolas atrás do modal, sem catch-up ao voltar.
- **Sem scroll na tela principal** (desktop): créditos moram no Menu,
  carcaça em `100dvh`, só o painel lateral rola por dentro.
- **Sincronia/DPS explicados** na tela e no tutorial, com números vindos
  do `balance.ts`; DPS mostra base + tipo/buffs quando difere.
- **Polimento**: sprites do TIME maiores, tipo sem cobrir nível, ícones
  de aba sem sobrepor rótulo, HP legível, Pokébola do logo balança,
  roleta travada diz onde abre, Pokédex diz "entorno de" ginásio e a
  animação de captura encurtou.
- **Save**: botão Copiar, importar exige revisar com backup do save
  atual e confirmar — coleção sagrada, nunca um clique só.

## [0.5.1] — Direção de arte: console portátil premium (2026-12-16)

Rodada só visual/identidade/game feel a partir do veredito do Thiago sobre
os prints da Fase 5 ("cara de site rascunho, sem identidade; bola da Mega
meh"). Referências, diagnóstico e critérios em `docs/direcao-arte.md`.
Balanceamento e motor intocados.

- **Moldura de console**: carcaça única texturizada unindo HUD (barra
  Pokédex vermelha), palco e painéis — fim das caixinhas creme soltas com
  valas escuras. Fundo de página em camadas (glow, grade de pontos).
- **Arena protagonista**: palco emoldurado maior (medido no QA visual),
  comandos em uma linha, meta/medidores compactos. Cenário rico por bioma
  (sol/lua, montanhas, dossel com speckle foliar, raios de luz, cristais,
  banners de ginásio, vitral da Liga), chão texturizado, primeiro plano
  desfocado e partículas ambientais (pétalas/poeira de dia, vaga-lumes no
  escuro). Sprites integrados ao solo com plataformas de monte/terra.
- **Bola preta da Mega refeita**: esfera densa com volume e rim
  magenta/ciano, núcleo de energia vazando por fissuras ramificadas
  incandescentes (branco + magenta/ciano), partículas convergindo,
  tremor crescente, clarão e estilhaços com borda luminosa. A Mega fica
  oculta até a revelação (parceiro some do palco; fundo quase opaco).
  Zero anel externo; brilho continua no contorno do sprite.
- **Botões e painel**: relevo 3D com especular e ícones nos comandos,
  painel lateral escuro tipo inventário/cartucho com cards creme, chips
  de tipo glossy (inclusive na coluna do time), barras com brilho, roleta
  com aro de luzes e cubo Pokébola, árvore como mapa noturno de
  acampamento, modais/toasts/celebrações na mesma identidade.
- **QA**: `scripts/qa-visual.mjs` gera os prints da rodada e mede arena
  (% do viewport) e FPS em combate, validando o standalone via file://.

## [0.5.0] — Fase 5: Balanceamento, QA, legado e vida na arena (2026-12-16)

- **Ajustes dos prints 4.5**: meta cumprida vira selo transitório no card
  Próxima Meta (fim do banner duplo; toast é aviso compacto no canto
  inferior esquerdo); placa do ginásio com margem direita e fora do timer;
  Floresta de Viridian com copas orgânicas e troncos sem X de andaime.
- **Boot direto na batalha**: painel direito abre na Equipe, nunca no
  Menu/configuração.
- **Parceiro de costas + vida**: sprites back locais 170/170 (normal e
  shiny: 151 + Steelix/Scizor + 17 Megas, vendorizados de PokeAPI/sprites,
  sem hotlink), idle de respiração em parceiro e inimigo, lunge do parceiro
  ao atacar, transição de aba, barras animadas, medidores pulsando e
  moldura da arena destacando em Sincronia/Mega.
- **Auditoria de balanceamento**: bot instrumentado por etapa (tempo, ₽/min,
  KOs, capturas, gasto) e varredura de farm no mesmo poder. Revanche do
  Campeão rendia 2,00× a melhor rota; `rematchPrizeFraction` 0,25 → 0,15
  (só `config/balance.ts`) leva a ~1,60×. Faixas travadas em teste: Liga
  40–45 min sem Rebirth/Mega, 1ª renascença ~21 PM e +18–25%, árvore
  completa +30–40%.
- **QA final**: teclado `[ ]` só entre abas desbloqueadas, tecla M com
  feedback, troca com a caixa e "Equipar melhor time" sem silêncio,
  Pokédex vazia com mensagem, nenhuma label cortada com ellipsis; fluxos
  críticos por cliques reais (PokéMart, ginásio, Liga, parceiro, cadeia
  Rebirth → roleta).
- **Save robusto**: entre dois slots válidos carrega o mais novo (fim do
  rollback silencioso), sanitize corta absurdos sem apagar a coleção e
  falha de escrita (quota/privado) não derruba a sessão.
- **Legado/virada**: roteiro de publicação em `/v2/` sem tocar no v1 em
  `docs/legado-virada-v2.md`. Nada publicado; tudo local na branch `v2`.

## [0.4.5] — Fase 4.5: Alma do v1 + Limpeza do v2 (2026-12-15)

- **Bugs do playtest**: Poké-Roleta permanece desbloqueada após o
  Rebirth (insígnias/Liga/run preservam o acesso na Rota 1) com teste
  de regressão de UI que abre e gira; placa de rota mostra nome e
  subtítulo completos sem corte; celebrações compactas no canto
  inferior, máximo de duas e fora dos sprites; sete abas numa linha
  com coluna mais larga e rótulos de pelo menos 12 px.
- **Hierarquia**: Atacar vermelho/laranja, Capturar azul Pokébola
  (apagado em ×0) e Mega roxo/dourado pulsante a 100%, todos com
  sombra arcade e `active: translateY`; parceiro protagonista,
  destaque Mega no card e palco/medidores reagindo a Sincronia/Mega.
- **Palco vivo e juice**: biomas com céu atmosférico, silhuetas
  orgânicas, luz/detalhes e sombras de base; dano flutuante maior,
  contornado e em arco, com CRÍTICO!/SUPER EFETIVO!; inimigo recua,
  inclina e pisca via transform/opacity.
- **Mega “uau”**: anéis/círculo azul removidos do DOM e do CSS;
  impacto vem da bola preta rachando, raios de luz, estilhaços,
  flash e brilho forte em camadas preso ao contorno do sprite em
  revelação e campo.
- Sem sistemas/moedas do v1 e sem mudança de balanceamento:
  simulação em 40,5 min/21 PM, +21,0% e +33,4%.

## [0.4.0] — Fase 4: Polish final (2026-12-15)

- **Animações-estrela finais**: Mega cinematográfica completa (anéis
  de carga, faíscas convergindo, bola preta com 4 rachaduras e
  brilho interno, estilhaços, flash, revelação com estrelas e brilho
  no contorno); Rebirth com noite estrelada, resumo e amanhecer na
  Rota 1; árvore com fogueira viva (brilho, troncos), linhas
  acendendo e faíscas ao desbloquear. Tudo pulável após a 1ª vez,
  imune a re-render e sob o failsafe global do Marco 3.1.
- **Juice de batalha**: números flutuantes com destaque SUPER!/CRÍTICO!,
  anel de impacto no crítico, partículas em estrela (Sincronia,
  captura, evolução, level up) em Canvas 2D próprio com object
  pooling (pool fixo de 320, zero alocação por frame, zero re-render
  de React por frame). Medição em `npm run perf`.
- **Fundos por bioma**: cenário em camadas CSS por tema (trilha,
  floresta, caverna, água, cidade, ginásio, Torre Pokémon, Liga) com
  transição suave ao trocar de rota.
- **Áudio WebAudio próprio**: sons de Mega (carga/quebra/revelação),
  Rebirth, compra, talento, vitória de ginásio e Sincronia; throttle
  por família + teto de vozes + compressor (clique rápido e
  multi-spin não estouram); mute/volume respeitados e WebAudio
  indisponível vira silêncio seguro.
- **Onboarding/teclado/acessibilidade**: dicas contextuais mais
  cedo, atalhos C (capturar), M (Mega), [ ] (abas), foco visível em
  tudo e `prefers-reduced-motion` total.
- Balanceamento intocado: simulação nas mesmas faixas da Fase 3.

## [0.3.1] — Marco 3.1: blindagem de overlays + UI + auditoria (2026-12-15)

- **Soft-lock da Mega corrigido**: o timer da cinemática vivia num
  efeito dependente do callback inline `onDone`; cada render do jogo
  reiniciava os 2,6s e o overlay nunca fechava. Novo
  `AnimationOverlay` único (Mega, Rebirth) com callbacks em ref,
  deadline duro, botão de emergência + Esc após o tempo esperado e
  término idempotente mesmo se o fechamento normal falhar. Captura e
  celebrações/eventos de Mega Stone ganharam failsafe equivalente.
  Menu/ADM aberto cede prioridade ao disparar a Mega.
- **UI do playtest**: abas da direita sempre numa linha só (desktop e
  mobile); Mochila com sub-abas Loja/PokéMart | Itens | Mega Stones
  (loja acessível de imediato, itens zerados fora da lista); botão
  Capturar apagado/`aria-disabled` com estoque ×0 e aviso de compra.
- **Auditoria QA**: câmera da árvore com limites, zoom por roda e
  teclado (setas/+/-/0), botão Centralizar na Fogueira; contadores
  Lenda Viva/pity blindados contra NaN/negativo; teste automatizado
  das 17 fontes de Mega Stone e das invariantes (fontes, ≥12px,
  números só em `config/balance.ts`). ADM rotulado como ferramenta
  de teste. Balanceamento intocado (simulação idêntica).

## [0.3.0] — Fase 3: Progressão, Mega, Rebirth e Talentos (2026-12-15)

- **Sincronia**: medidor único (fusão COMBO+FEVER) enche clicando, ativa
  sozinho com dano/₽ ampliados e decai no silêncio.
- **Mega Evolução + 17 Mega Stones de Kanto** conforme gate aprovado:
  Sr. Fuji na 4ª insígnia (Key Stone + pedra do inicial, Charmander
  escolhe X/Y), Beedrillite/Pidgeotite misteriosas antes da Key Stone,
  desafios leves no motor de chefe, Metal Coat com Steelixite/Scizorite,
  vitrine cara de Celadon só para iniciais não escolhidos após a 7ª
  insígnia + 1 grátis na revanche do Blue, Mewtwonite Y na captura e X
  na Liga com Mewtwo parceiro. Batalha: medidor por clique, janela de
  poder alto, 1 Mega por batalha, troca nunca transfere forma ativa.
  Protótipo da animação Legends: Arceus (bola preta → rachadura → quebra
  → flash → revelação), brilho no contorno via drop-shadow em camadas,
  pulável após a 1ª vez, reduced-motion.
- **Rebirth pós-Liga** com pré-confirmação (PM, o que reseta, o que fica)
  e cena jogável pulável; coleção sagrada (Pokédex, shinies, insígnias,
  pedras, Key Stone, PM, talentos nunca resetam). Sem farmar PM sem
  revencer a Liga na run.
- **Árvore de Talentos completa**: 16 nós, 4 ramos, 60 PM, mapa de
  jornada com fogueira central, zoom/pan, tooltip clássico, partículas
  ao desbloquear; 1 Keystone ativo por run, respec grátis entre runs,
  pity de shiny e contador da Lenda Viva visíveis, automação conquistada
  (presets, Piloto, Mart Expresso com teto/reserva, auto-captura com teto).
- **Como Jogar** atualizado com o botão manual Capturar. Save schema 3
  com migração. Steelix/Scizor jogáveis via Metal Coat (Pokédex segue 151).
- **Simulação**: bot sem Rebirth/Mega zera a Liga em ~40,5 min (21 PM na
  1ª renascença); 1ª renascença com talentos/Mega 21,0% mais rápida;
  árvore completa 33,4% mais rápida. 52 testes, incluindo interação real
  de UI de Mega/Rebirth/talentos.

## Marco 2.5.1 — Hotfix da regressão de captura (2026-12-15)

- Causa raiz: o comando da bola só trocava a bola selecionada (inclusive
  para bolas sem estoque) e a captura automática no KO silenciava sem
  bola — clicar para capturar não lançava Pokébola nenhuma.
- Fix: comando **Capturar** lança a bola de verdade (`throwBall` no core,
  mesma chance; chefe não é capturável), captura cai para a primeira bola
  com estoque, lançar mata o hold sem reintroduzir o auto-clicker e
  trocar de aba também para o hold.
- Testes de interação real de UI (jsdom + Testing Library) em
  `tests/ui/captureHold.test.tsx`: capturar sem hold, hold+captura e
  paradas do hold. 40/40 testes; simulação preservada (50,7 min, 21 PM).

## Marco 2.5 — Correções + Layout/Visual Clássico (2026-12-15)

- Fix: hold-to-attack morre deterministicamente na captura (Pokébola lançada),
  pointerup/cancel/leave, blur/ocultar janela, modal/overlay e troca de aba —
  sem auto-clicker travado. Teste de regressão em `tests/ui/holdAttack.test.ts`.
- Layout: HUD/coluna do time como caixas de diálogo creme, palco com horizonte
  e moldura dupla, placa de rota sem competir com o inimigo, objetivo único
  (Próxima Meta), rótulos mínimos de 12px, overflow contido nos painéis e
  ajustes mobile (placas, timer, comandos).
- Sem Fase 3, sem mecânicas novas, sem mexer no balanceamento
  (bot casual sem Rebirth/Mega: Liga em ~51 min, 21 PM).

## [0.2.0] — Fase 2: Loop principal de Kanto (15/12/2026)

- **Correção prévia**: Rebirth só após vencer a Liga (era 4ª insígnia);
  âncora da 1ª renascença de run completa em 20–28 PM; gate da Fase 3
  registrado em `docs/decisoes-e-gates.md`.
- **Dados**: snapshot completo de Kanto (151 espécies com tipos/evoluções,
  jornada de 27 etapas com líderes/Elite/campeão) gerado por script do
  clone de referência; sprites locais no bundle (sem hotlink), origem e
  limitações em `docs/assets.md` (shiny/costas ficam para curadoria).
- **Loop jogável de ponta a ponta**: inicial, batalha clique/hold + DPS do
  time com vantagem de tipo, captura visual com bola escolhida e Pokédex
  visto/capturado/shiny, equipe com slots/caixa/parceiro, evolução por
  nível/pedra, ginásios e Liga com timer como pressão (placa do parceiro
  só em chefe, à direita), marcos leves (Ponte Nugget, Safari, Silph Co.).
- **Economia em ₽**: PokéMart, treino de clique, slots, itens, ovos por
  passos, 4 melhorias visuais do mapa — sem ajudantes, sem QP/BP.
- **Roleta**: giro grátis com cooldown + extras em ₽, multi-spin 1–100 com
  progresso e resumo agrupado, buffs somando duração, sem Rayquaza/Mega.
- **Próxima Meta** com cadeia autoral recompensada, onboarding contextual,
  offline com capturas e boas-vindas, pacote de legado, ADM isolado do
  save, sons WebAudio com mute/volume, layout responsivo com navegação
  inferior no mobile.
- **Balanceamento por simulação**: bot casual sem Rebirth/Mega zera a Liga
  em ~51 min de jogo ativo perfeito, 1ª insígnia ~6,5 min, PM 21; cenário
  vira teste (`tests/sim/campaign.test.ts`). 34 testes no total.
- E2E Playwright atualizado (inicial → batalha → menus → save/reload +
  screenshots); não executou neste ambiente (Chromium sem acesso ao
  servidor local) — limitação registrada no README.

## [0.1.0] — Fase 1: Fundação (15/12/2026)

- Setup React 19 + TypeScript strict + Vite + Zustand; fontes auto-hospedadas
  (Silkscreen só títulos, Chakra Petch no resto).
- Arquitetura em camadas: `core/` puro (tick de 100 ms, RNG injetado, eventos),
  `data/` snapshot, `config/balance.ts` com todas as fórmulas-semente,
  `platform/` (save/áudio), `store/` Zustand, `ui/` + `fx/`.
- Balanceamento **sem escada de ajudantes** (decisão do Thiago): economia
  fecha com batalha/captura/ginásios/roleta/ovos e DPS do time capturado.
- Save v2: dois slots alternados, checksum, migração versionada,
  export/import com prévia, leitura do pacote de legado (save antigo).
- Offline analítico (60%, teto 8 h) com tela "Bem-vindo de volta".
- Design system implementado: caixa de diálogo creme de borda dupla, botão
  de comando com cursor ▶, aba angular, barra segmentada, placa de HP
  clássica (parceiro só em chefe/ginásio, à direita).
- Tela de fundação jogável: palco aberto, clique de ataque, Próxima Meta,
  partículas com pooling, modo ADM secreto isolado do save.
- Testes: Vitest (fórmulas, motor, save) + Playwright (boot/clique/save/reload)
  + esqueleto do simulador de balanceamento (`npm run sim`).
