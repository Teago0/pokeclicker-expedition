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
