# Especificação de Rebirth (Prestígio)

Ao executar o **Rebirth** na Árvore de Talentos (desbloqueado após vencer o Ginásio de Celadon, 4ª insígnia; piso de 8 PM por Rebirth):

## O que É MANTIDO (Persistente entre runs)
- **Pokédex completa:** `seenSpecies`, `defeatedSpecies`, `capturedSpecies`, `shinySpecies`
- **Time de Elite & Coleção:** `squad`, `squadLevels`, `squadXp`, `evolvedSquadIds`, `unlockedSquadSlots`
- **Inventário permanente:** `ownedHeldItems`, `equippedHeldItems`, `stones`, `shards`, `vitamins`, `berrySeeds`, `berryPlots`
- **Meta-progresso:** `masterPoints` (+ pontos ganhos no Rebirth), `totalRebirths` (+1), `skillTree`, `achievements`, `hatchedAttackBonus`, `eggSlots`, `hallOfFame`
- **Moedas especiais & recursos meta:** `questPoints`, `rareCandies`, `masterBallCharges`, `battlePoints`, `towerFloor`, `ownedPokeballs`, `equippedPokeball`
- **Configurações & estatísticas acumuladas:** `settings`, `stats.totalClicks`, `stats.totalKills`, `stats.totalMoneyEarned`, `stats.totalShiniesCaught`, `stats.totalCaptured`, `stats.totalEggsHatched`, `stats.totalQuestsCompleted`, `stats.highestCrit`, `stats.totalPlaySeconds`, `freeSpinReadyAt`

## O que É REINICIADO (Por run)
- `starterLevel` → `5`, `starterXp` → `0`, `partnerTrainLevel` → `1`
- `money` → `0`
- `currentRouteIndex` → `0`, `unlockedRouteIndex` → `0`, `routeKills` → `{}`
- `badges` → `[]`
- `helpers` → `{}`
- `purchasedUpgrades` → `[]`
- `stats.runMoneyEarned` → `0`
- `partnerHpFraction` → `1` (parceiro renasce com HP cheio)

## Estado Transitório de Combate (sempre limpo)
- `gymTimer` → `null`
- `paralyzedSlotIndex` → `null`
- `activeBuffs` → `[]`
- `activeSkills` → cooldowns e buffs zerados
- `comboCount` → `0`, `feverProgress` → `0`
- `skyEvent` → `null`, `floatingDamages` → `[]`, `projectiles` → `[]`, `hitParticles` → `[]`
- Inimigo respawnado imediatamente na Rota 1 (`spawnEnemyForRoute(0, 0)`)
