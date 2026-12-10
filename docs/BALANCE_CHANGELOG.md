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

## Travas de ginásio, HP do parceiro e Rebirth útil (2026-12-09)

Baseline: `docs/balance/muse-after.md` (sem HP do parceiro, timer 30–35s,
Rebirth só após Cinnabar). Resultado: `docs/balance/muse-rebirth-after.md`
(simulador estendido: estratégias com/sem Rebirth, TTK de entrada, timer,
sobrevivência do parceiro e farm por ginásio; sem buffs de roleta/fever/mega
e sem vantagem de tipo — estimativa conservadora).
Backup do código anterior: branch `backup/pre-rebirth-gym-hp-overhaul-2026-12-09`.

### Mudanças
- Timer de ginásio +15s (30→45s, 32→47s, 35→50s).
- Travas reais (`src/utils/battleSystems.ts`): multiplicadores de HP por
  ginásio — Celadon x3,4, Fuchsia x3,6, Saffron x3,8, Viridian x2,6,
  Blue x2,1, Blackthorn x13, Red x5,5, Petalburg x5, Mossdeep x45,
  Sootopolis x22, Steven x10; Johto/Hoenn normais também sobem (antes
  TTK de 2–8s). Pewter/Cerulean/Vermilion ficam suaves (x1,15/x0,95/x0,9).
- Pokémon de ginásio batem a cada 2,5s: dano = % do HP máximo do parceiro/s
  (normal 1,2–2,2%/s, trava 2,4–3,2%/s), ajustado por diferença de nível,
  vantagem de tipo (-25%) e Mega (-45% recebido). HP máximo escala com
  nível/espécie/evolução/insígnias/Rebirths/Constelação/shiny. Cura: +18%
  por estágio vencido, +50% ao vencer, regen 10%/s fora de ginásio,
  volta com 50% após derrota. Rotas normais não atacam; ADM não sofre dano.
- Rebirth desbloqueia após Celadon (4ª insígnia) com piso de 8 PM, para ser
  a solução das travas seguintes. Dica em diálogo após 2 derrotas no mesmo
  ginásio (cooldown de 10 min).
- Roleta ponderada (soma 100%): Rayquaza shiny 0,5% (duplicado vira
  +150 QP/+3 Rare Candies/+1 Master Ball); Sorte Shiny agora é 8x chance
  shiny por 60s de verdade.

### Resultado (simulador)
- Antes (sem conceito de Rebirth na sim): casual 178 min, padrão 91 min,
  ativo 67 min, todos completando sem travas de ginásio.
- Depois sem Rebirth: casual trava em Red (45/63), padrão 112 min
  (farm de ~17 min em Red e ~16 min em Steven), ativo 62 min.
- Depois com Rebirth: casual 85 min (1 Rebirth em Viridian, +35 PM),
  padrão 77 min (1 Rebirth em Red, +84 PM), ativo 62 min (nem precisa).
- TTK de entrada nas travas (5/s, sem Rebirth): Celadon 102s, Fuchsia
  109s, Saffron 77s, Viridian 293s, Red 88s — todos acima do timer de
  45–50s e da sobrevivência do parceiro (49–62s): sem preparo, não passa.
- Compatibilidade: save v3 com defaults seguros (`partnerHpFraction`,
  `gymDefeats`, `rebirthHintLastShownAt`); saves antigos carregam com HP cheio.
