# Balance Changelog (Fase 8)

Todas as alterações numéricas foram orientadas pelo simulador determinístico (`npm run sim`, 2 / 5 / 8 cliques/s) e comparadas entre `docs/balance/before.md` e `docs/balance/after.md`.

## Diagnóstico Inicial (`before.md`)
- O helper `S(...)` em `src/data/kantoCampaign.ts` multiplicava **todos** os Pokémon (inclusive chefes de Ginásio) por `3×`, criando 3 paredões no início da campanha:
  - **Ginásio de Pewter (Brock):** 37.500 HP (TTK 27,23s / Timer 30s) → **847s (14,1 min)** de farm forçado.
  - **Ginásio de Cerulean (Misty):** 495.000 HP (TTK 29,44s / Timer 30s) → **718s (12,0 min)** de farm forçado.
  - **Ginásio de Vermilion (Lt. Surge):** 6.120.000 HP (TTK 27,22s / Timer 30s) → **441s (7,4 min)** de farm forçado.

## Mudanças Aplicadas (`src/data/kantoCampaign.ts`)
1. **Introdução do helper `G(...)` (1× HP base) para os 3 primeiros Ginásios:**
   - **Ginásio de Pewter (`pewter-gym`):** `Geodude` `10.500 -> 1.800` HP, `Onix` `27.000 -> 4.200` HP (Total `37.500 -> 6.000` HP; recompensa e XP mantidos).
   - **Ginásio de Cerulean (`cerulean-gym`):** `Staryu` `135.000 -> 34.000` HP, `Starmie` `360.000 -> 86.000` HP (Total `495.000 -> 120.000` HP).
   - **Ginásio de Vermilion (`vermilion-gym`):** `Voltorb` `1.140.000 -> 300.000` HP, `Pikachu` `1.680.000 -> 450.000` HP, `Raichu` `3.300.000 -> 850.000` HP (Total `6.120.000 -> 1.600.000` HP).
2. **Suavização da Ponte Nugget & S.S. Anne:**
   - **Rotas 4, 24 & Ponte Nugget (`nugget-bridge`):** `requiredKillsToUnlockNext` `25 -> 15` e HP base ajustado em ~20% (`Ekans 7200->5600`, `Sandshrew 7600->6000`, `Oddish 8100->6400`, `Bellsprout 8200->6500`, `Abra 10800->8200`, `Meowth 8800->6800`).
   - **Rotas 5, 6 & S.S. Anne (`vermilion-ss-anne`):** `requiredKillsToUnlockNext` `25 -> 18`.

## Resultado (`after.md`)
- **Paredes > 3× média (5 cliques/s):** reduzidas de **3** para **0**.
- **Tempo total de campanha (5 cliques/s):** `57 min -> 49 min` sem nenhum gargalo de >3× a média de rota.
- **Compatibilidade com saves antigos:** 100% preservada (alteração apenas em tabelas de campanha, sem modificar schema ou fórmulas de save).

## Rebalanceamento Muse (2026-12-09)

Baseline: `docs/balance/muse-before.md`. Resultado: `docs/balance/muse-after.md`.
Backup do código anterior: branch `backup/pre-muse-2026-12-09`.

### Diagnóstico
- 5 cliques/s terminava 63/63 áreas em **47 min**, com paredões nas rotas 4–10
  (TTK de rota até 18,8s; Cerulean/Vermilion perto do timer de 30s após ~5 min
  de farm cada) e colapso de dificuldade depois de Celadon (TTK < 1s, Johto e
  Hoenn inteiras em poucos minutos, TTK final ~0s).
- Causas: `badgeMultiplier = 1.4^insígnias`, milestones de helper 2x repetidos
  (até 32x), upgrades de DPS multiplicativos (produto ~157.500x), poder de
  squad `1.22^nível` e recompensas que acompanhavam o HP.

### Mudanças
- Escala de campanha por ordem de rota (`getRouteBalanceScale` em
  `src/data/kantoCampaign.ts`): HP reduzido nas ordens 4–13 (paredões), HP
  crescendo ~29%/área a partir da ordem 14 com dinheiro/XP bem mais lentos
  (expoentes 0,40/0,22), correção por segmento (Johto x10, Hoenn inicial x3,
  Hoenn final x0,35, rota final x0,12) e escala mais suave para ginásios
  (expoente 0,8) para não estourar o timer.
- Rotas tardias (ordens 28–62) pedem 2,5x mais abates; rota final
  999 → 30 abates.
- Multiplicadores suavizados: insígnias 1,4 → 1,28 por insígnia; milestones
  de helper 2x → 1,6x; custo de helper 1,15 → 1,19 por nível; poder de squad
  1,22 → 1,17 por nível; upgrades de DPS 2/2,5/3,5/5/6/10/15x →
  1,8/2/2,5/3/3,5/5/7x; Asa Arco-Íris 5x → 3x de clique.

### Resultado (simulador)
- **Padrão (5 cliques/s): 47 → 91 min** (1,52h), 63/63 áreas.
- Casual (2/s): 72 → 178 min. Ativo (8/s): 38 → 67 min. Todos completam.
- Paredes (>3x média): 7 → 4, e a maior duração de área caiu de 330s para
  317s sem nenhum ginásio impossível (TTK de ginásio dentro do timer).
- TTK de rota no late game (ordens 28+): mediana ~2s (antes ~0,25s), sem
  colapso sustentado abaixo de 0,5s.
- Compatibilidade de save: mesma chave/schema; apenas tabelas e fórmulas.
  Jogadores existentes ficam relativamente mais fracos no late game (é o
  objetivo do rebalanceamento), sem perda de progresso.
