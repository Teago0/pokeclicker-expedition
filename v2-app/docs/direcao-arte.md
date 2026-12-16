# Direção de arte — rodada visual (pós-Fase 5)

Feedback do Thiago sobre os prints da Fase 5: "tá meio feio ainda, tá com
muita cara de site rascunho e sem identidade. Até a bola da animação de mega
tá meio meh. A v1 tava com cara de IA, mas tava mais bonita e completa."
Esta rodada é só visual/identidade/game feel. Balanceamento intocado.

## Referências analisadas (prints em `~/workspace/your_files/referencias-clicker/`)

O Chromium do ambiente não tem rota para a internet aberta
(`ERR_INTERNET_DISCONNECTED`; com proxy, `ERR_PROXY_CONNECTION_FAILED`),
então: PokéClicker original e Universal Paperclips foram espelhados
localmente via curl e capturados rodando no Chromium; Cookie Clicker,
Clicker Heroes, Melvor Idle e Realm Grinder são screenshots oficiais da
loja Steam (baixados via API da loja). Nenhuma arte/asset foi copiado —
só leitura de composição, hierarquia, textura, profundidade e densidade.

- **PokéClicker original** (01/01b): honestamente, é um dashboard Bootstrap
  (cards brancos sobre verde chapado) — prova que "funcional" não é
  "bonito" e que não devemos copiar a composição dele. O que funciona: a
  batalha fica no centro e os números de ataque estão sempre visíveis.
- **Cookie Clicker** (02): textura contínua de madeira/papel de parede
  unindo as três colunas, sem valas; o objeto clicável é gigante e tem luz
  própria; números enormes com contorno. Lição: materialidade + herói.
- **Clicker Heroes** (03): cenário ilustrado ocupa metade da tela (ilha
  flutuante com volume, árvores, céu com nuvens pintadas), molduras
  ornamentadas douradas, botões com relevo e brilho, lista de heróis como
  cartas pergaminho com retrato. Lição: arena protagonista + moldura de jogo.
- **Melvor Idle** (04): painel escuro tipo inventário, ícones em tudo,
  barras vivas, fundo ilustrado atrás dos cards. Lição: densidade legível
  sem blocos de texto; sidebar com ícones, não texto corrido.
- **Realm Grinder** (05): mapa pixel-art detalhado é a tela inteira; UI é
  uma faixa fina embaixo. Lição extrema: cenário primeiro, UI depois.
- **Universal Paperclips** (06, contraexemplo): HTML cru — funciona pelo
  conceito, mas é exatamente a "cara de rascunho" a evitar aqui.
- **v1 do Thiago** (07): mais bonita/completa porque tinha moldura contínua
  (sem valas escuras entre caixas), cena noturna com atmosfera, densidade de
  sistemas visível (insígnias, slots, moedas), botões glossy coloridos e
  hierarquia forte. Cara de IA: gradientes genéricos, excesso de sistemas/
  moedas e caixas arredondadas de dashboard SaaS.

## Diagnóstico do v2 (prints da Fase 5)

1. Composição de dashboard administrativo: fundo azul-marinho chapado,
   caixinhas creme soltas com valas escuras entre elas; coluna TIME parece
   sidebar web. Falta moldura/textura contínua unindo palco, loja e stats.
2. Sem textura/profundidade/materialidade: creme liso + duas linhas pretas
   = "CSS básico"; copas ovais sem textura foliar/luz; sombras elípticas
   parecem adesivos; sprites flutuam sobre o chão.
3. Bola preta da Mega "meh": círculo cinza com 4 traços roxos retos, sem
   núcleo de energia vazando pelas fissuras, sem convergência de partículas,
   e a Mega já visível no palco atrás antes da revelação.
4. Silkscreen grande com letter-spacing = banner retrô genérico; texto
   demais em caixas pequenas (meta, medidores, DPS, painel).
5. Arena < 35% da tela; o resto é texto/barra/painel. O palco precisa ser
   o protagonista absoluto.

## Critérios de aprovação desta rodada

1. Coerência de console/moldura integrada, fundo contínuo texturizado,
   zero valas vazias.
2. Arena protagonista com cenário rico (céu/luz, terreno texturizado, chão
   detalhado, partículas ambientais, sprites integrados ao solo).
3. Bola preta nível Legends Arceus: esfera densa, fissuras incandescentes
   branco+magenta/ciano vazando, partículas convergindo, tremor crescente,
   clarão, Mega oculto até revelar, zero anel externo, failsafe/pulo intactos.
4. Botões com relevo 3D, brilho especular, ícones, hover/active vivos;
   compactação liberando arena.
5. Painel lateral tipo inventário/cartucho: badges de tipo, barras XP vivas,
   miniaturas nítidas, sem blocos de texto.
6. Motor/invariantes preservados, testes verdes, `config/balance.ts`
   intocado, 60 FPS (só transform/opacity, reduced-motion, pooling).

Invariantes mantidos: placas HP (inimigo esquerda; parceiro só chefe/
ginásio, direita), brilho Mega no contorno (nunca aura radial/anel/bloco),
failsafe de overlays, coleção sagrada, Silkscreen/Chakra Petch ≥ 12px,
objetivo único "Próxima Meta", números só em `config/balance.ts`, sem
GSAP/Pixi/Phaser, parceiro de costas animado, boot direto batalha/Equipe.
