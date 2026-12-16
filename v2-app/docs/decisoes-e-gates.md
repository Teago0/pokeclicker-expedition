# Decisões aprovadas e gates (Thiago, 15/12/2026)

Aprovação da Fase 0 com ajustes. Este documento é a fonte da verdade;
em conflito com a Fase 0, vale o que está aqui.

## Decisões

1. **Rebirth = prestígio opcional pós-campanha** — só abre após vencer a
   Liga, nunca como ferramenta para passar de ginásio. Campanha zerável sem
   ele, garantido por bot de teste no CI (a partir da Fase 3). Primeira
   renascença é sempre de run completa: âncora de ~20–28 PM.
2. **Kanto polido primeiro**; Johto/Hoenn depois, como fases que transformam.
3. **Ginásio: timer como pressão principal** (HP do parceiro, se entrar, é tempero).
4. **Roleta: giro grátis com cooldown + extras pagos em ₽**, multi-spin até 100
   com resumo agrupado e buffs somando duração.
5. **CORTADA a escada de ajudantes/instalações** — contradizia a remoção dos
   helpers na auditoria. ₽ vai para time, itens e poucas melhorias com efeito
   visual no mapa. Balanceamento ajustado: sem renda passiva comprável; a
   economia fecha com batalha/captura/ginásios/roleta/ovos e DPS do time.
6. **Pacote de legado** em vez de migração integral do save antigo.
7. **Mesmo repo, branch `v2`, deploy em `/v2/`** sem derrubar o jogo atual;
   virada com o antigo congelado em `/legacy/` e rollback de um commit.

## Ajustes ao plano de fases

- **Fase 3** entrega protótipos jogáveis de Mega Evolução e Rebirth;
  **Fase 4** entrega as versões finais cinematográficas.
- **Gate antes da Fase 3** — enviar para revisão do Thiago:
  (a) como se obtém cada Mega Stone no mundo;
  (b) lista completa de nós da árvore de talentos, com descrição de cada um.
  Rascunhos em `../../revisao-fase-3/`.
  **Gate fechado em 15/12/2026:** Thiago aprovou os dois documentos com
  ajustes (Rebirth pós-Liga, Lenda Viva com gatilho por run, Troca em Ritmo
  sem transferir Mega ativa, zoom/pan + partículas + reduced-motion na
  árvore; jackpot de Rayquaza Shiny fora da v1 de Kanto; eventos de pedra
  como marcos leves no mesmo motor). Decisões das §5 registradas nos
  próprios documentos. Invariantes: coleção sagrada; nada trancado atrás de
  PM; campanha zerável sem Rebirth e sem Mega; números só em
  `config/balance.ts`.
- Testes em cada commit: lint + type-check + unitários + build verdes;
  Playwright no fluxo principal; FPS/memória em commits de animação/render.
