import fs from 'node:fs';
import path from 'node:path';
import { KANTO_ROUTES } from '../src/data/kantoCampaign';
import { getXpForNextLevel } from '../src/data/kantoPokedex';
import { TEAM_HELPERS, SPECIAL_UPGRADES } from '../src/data/shopAndSkills';
import {
  createInitialState,
  computeCombatStats,
  getPartnerTrainCost,
  getAutoClickerUpgradeCost,
  getHelperCost,
  getSquadSlotUnlockCost,
  getMaxSquadSlots,
} from '../src/utils/gameMath';
import type { GameState } from '../src/types/game';

interface RouteSimResult {
  order: number;
  id: string;
  name: string;
  isGym: boolean;
  avgHp: number;
  avgReward: number;
  requiredKills: number;
  entryTimeSec: number;
  clearTimeSec: number;
  routeDurationSec: number;
  clickDamage: number;
  totalDps: number;
  effectiveDps: number;
  ttkSec: number;
  timerSeconds: number | null;
  gymCleared: boolean;
  moneyAtClear: number;
  partnerLevel: number;
  autoAttackUnlocked: boolean;
}

function addPartnerXp(level: number, xp: number, gain: number): { level: number; xp: number } {
  let l = level;
  let x = xp + gain;
  while (x >= getXpForNextLevel(l)) {
    x -= getXpForNextLevel(l);
    l += 1;
  }
  return { level: l, xp: x };
}

function simulateRun(clicksPerSec: number): {
  routes: RouteSimResult[];
  totalTimeSec: number;
  walls: string[];
} {
  let state: GameState = {
    ...createInitialState(),
    starter: 'charmander',
    activePartnerId: 4,
    squad: [4],
  };

  let timeSec = 0;
  const dt = 1; // 1 second step for fast, deterministic simulation
  const maxSimTimeSec = 60 * 60 * 6; // 6h cap
  const results: RouteSimResult[] = [];

  let currentRouteIdx = 0;
  let routeKills = 0;
  let routeStartTime = 0;
  let gymAttemptTimer = 0;

  while (currentRouteIdx < KANTO_ROUTES.length && timeSec < maxSimTimeSec) {
    const route = KANTO_ROUTES[currentRouteIdx];
    const combat = computeCombatStats(state);
    const effectiveDps = combat.clickDamage * clicksPerSec + combat.totalDps;

    const avgHp =
      route.spawns.reduce((sum, s) => sum + s.hp, 0) / Math.max(1, route.spawns.length);
    const avgReward =
      route.spawns.reduce((sum, s) => sum + s.rewardMoney, 0) /
      Math.max(1, route.spawns.length);
    const avgXp =
      route.spawns.reduce((sum, s) => sum + s.rewardXp, 0) /
      Math.max(1, route.spawns.length);

    if (route.isGym) {
      const totalGymHp = route.spawns.reduce((sum, s) => sum + s.hp, 0);
      const gymTtk = totalGymHp / Math.max(1, effectiveDps);
      const timer = route.timerSeconds ?? 30;
      if (gymTtk <= timer) {
        // Gym cleared!
        const gymReward = route.spawns.reduce((sum, s) => sum + s.rewardMoney, 0);
        const gymXp = route.spawns.reduce((sum, s) => sum + s.rewardXp, 0);
        timeSec += Math.ceil(gymTtk);
        state = {
          ...state,
          money: state.money + gymReward,
          starterLevel: addPartnerXp(state.starterLevel, state.starterXp, gymXp).level,
          starterXp: addPartnerXp(state.starterLevel, state.starterXp, gymXp).xp,
          badges: route.badgeName ? [...state.badges, route.id] : state.badges,
          unlockedRouteIndex: Math.max(state.unlockedRouteIndex, currentRouteIdx + 1),
        };
        results.push({
          order: route.order,
          id: route.id,
          name: route.name,
          isGym: true,
          avgHp: totalGymHp,
          avgReward: gymReward,
          requiredKills: route.requiredKillsToUnlockNext,
          entryTimeSec: routeStartTime,
          clearTimeSec: timeSec,
          routeDurationSec: Math.max(1, timeSec - routeStartTime),
          clickDamage: Math.round(combat.clickDamage),
          totalDps: Math.round(combat.totalDps),
          effectiveDps: Math.round(effectiveDps),
          ttkSec: Number(gymTtk.toFixed(2)),
          timerSeconds: timer,
          gymCleared: true,
          moneyAtClear: Math.round(state.money),
          partnerLevel: state.starterLevel,
          autoAttackUnlocked: state.autoClickerLevel > 0,
        });
        currentRouteIdx++;
        routeKills = 0;
        routeStartTime = timeSec;
        gymAttemptTimer = 0;
        continue;
      } else {
        // Farm previous route until strong enough for this gym
        const prevRoute = KANTO_ROUTES[Math.max(0, currentRouteIdx - 1)];
        const prevCombat = computeCombatStats(state);
        const prevEffDps = prevCombat.clickDamage * clicksPerSec + prevCombat.totalDps;
        const prevAvgHp =
          prevRoute.spawns.reduce((s, e) => s + e.hp, 0) / prevRoute.spawns.length;
        const prevAvgReward =
          prevRoute.spawns.reduce((s, e) => s + e.rewardMoney, 0) /
          prevRoute.spawns.length;
        const killsPerSec = prevEffDps / Math.max(1, prevAvgHp);
        const prevXp = addPartnerXp(
          state.starterLevel,
          state.starterXp,
          (prevRoute.spawns.reduce((s, e) => s + e.rewardXp, 0) / prevRoute.spawns.length) *
            killsPerSec *
            dt
        );
        state = {
          ...state,
          money: state.money + prevAvgReward * killsPerSec * dt,
          starterLevel: prevXp.level,
          starterXp: prevXp.xp,
        };
        gymAttemptTimer += dt;
        if (gymAttemptTimer > 3600) {
          // Stuck on gym wall
          results.push({
            order: route.order,
            id: route.id,
            name: route.name,
            isGym: true,
            avgHp: totalGymHp,
            avgReward: 0,
            requiredKills: 1,
            entryTimeSec: routeStartTime,
            clearTimeSec: timeSec,
            routeDurationSec: timeSec - routeStartTime,
            clickDamage: Math.round(combat.clickDamage),
            totalDps: Math.round(combat.totalDps),
            effectiveDps: Math.round(effectiveDps),
            ttkSec: Number(gymTtk.toFixed(2)),
            timerSeconds: timer,
            gymCleared: false,
            moneyAtClear: Math.round(state.money),
            partnerLevel: state.starterLevel,
            autoAttackUnlocked: state.autoClickerLevel > 0,
          });
          break;
        }
      }
    } else {
      // Normal route: deal damage for 1s
      const killsThisSec = Math.min(20, effectiveDps / Math.max(1, avgHp));
      routeKills += killsThisSec;
      const xpRes = addPartnerXp(
        state.starterLevel,
        state.starterXp,
        avgXp * killsThisSec * dt
      );
      const nextSquad = [...state.squad];
      for (const s of route.spawns) {
        if (nextSquad.length < getMaxSquadSlots(state) && !nextSquad.includes(s.pokemonId)) {
          nextSquad.push(s.pokemonId);
        }
      }
      state = {
        ...state,
        money: state.money + avgReward * killsThisSec * dt,
        starterLevel: xpRes.level,
        starterXp: xpRes.xp,
        squad: nextSquad,
      };

      if (routeKills >= route.requiredKillsToUnlockNext) {
        const ttk = avgHp / Math.max(1, effectiveDps);
        results.push({
          order: route.order,
          id: route.id,
          name: route.name,
          isGym: false,
          avgHp: Math.round(avgHp),
          avgReward: Math.round(avgReward),
          requiredKills: route.requiredKillsToUnlockNext,
          entryTimeSec: routeStartTime,
          clearTimeSec: timeSec,
          routeDurationSec: Math.max(1, timeSec - routeStartTime),
          clickDamage: Math.round(combat.clickDamage),
          totalDps: Math.round(combat.totalDps),
          effectiveDps: Math.round(effectiveDps),
          ttkSec: Number(ttk.toFixed(2)),
          timerSeconds: null,
          gymCleared: false,
          moneyAtClear: Math.round(state.money),
          partnerLevel: state.starterLevel,
          autoAttackUnlocked: state.autoClickerLevel > 0,
        });
        currentRouteIdx++;
        routeKills = 0;
        routeStartTime = timeSec;
        state = {
          ...state,
          unlockedRouteIndex: Math.max(state.unlockedRouteIndex, currentRouteIdx + 1),
        };
      }
    }

    // Greedy purchases (rational player)
    let bought = true;
    let safety = 0;
    while (bought && safety < 20) {
      bought = false;
      safety++;

      // 1. Auto-attack unlock (cost 500)
      if (state.autoClickerLevel === 0 && state.money >= 500) {
        state = { ...state, money: state.money - 500, autoClickerLevel: 1 };
        bought = true;
        continue;
      }

      // 2. Unlock squad slots if affordable
      const curSlots = getMaxSquadSlots(state);
      if (curSlots < 6) {
        const slotCost = getSquadSlotUnlockCost(curSlots + 1);
        if (slotCost && state.money >= slotCost) {
          state = {
            ...state,
            money: state.money - slotCost,
            unlockedSquadSlots: curSlots + 1,
          };
          bought = true;
          continue;
        }
      }

      // 3. Best ROI between Partner Train, AutoClicker, Helpers, Special Upgrades
      const trainCost = getPartnerTrainCost(state.partnerTrainLevel, combat.shopDiscount);
      if (state.money >= trainCost && trainCost <= state.money * 0.6) {
        state = {
          ...state,
          money: state.money - trainCost,
          partnerTrainLevel: state.partnerTrainLevel + 1,
        };
        bought = true;
        continue;
      }

      if (state.autoClickerLevel > 0) {
        const autoCost = getAutoClickerUpgradeCost(
          state.autoClickerLevel,
          combat.shopDiscount
        );
        if (state.money >= autoCost && autoCost <= state.money * 0.5) {
          state = {
            ...state,
            money: state.money - autoCost,
            autoClickerLevel: state.autoClickerLevel + 1,
          };
          bought = true;
          continue;
        }
      }

      for (const helper of TEAM_HELPERS) {
        if (state.unlockedRouteIndex + 1 >= helper.unlockRouteOrder) {
          const lvl = state.helpers[helper.id] || 0;
          const hCost = getHelperCost(helper, lvl, combat.shopDiscount);
          if (state.money >= hCost && hCost <= state.money * 0.5) {
            state = {
              ...state,
              money: state.money - hCost,
              helpers: { ...state.helpers, [helper.id]: lvl + 1 },
            };
            bought = true;
            break;
          }
        }
      }

      for (const upg of SPECIAL_UPGRADES) {
        if (
          !state.purchasedUpgrades.includes(upg.id) &&
          (!upg.minRouteOrder || state.unlockedRouteIndex + 1 >= upg.minRouteOrder) &&
          state.money >= upg.cost
        ) {
          state = {
            ...state,
            money: state.money - upg.cost,
            purchasedUpgrades: [...state.purchasedUpgrades, upg.id],
          };
          bought = true;
          break;
        }
      }
    }

    timeSec += dt;
  }

  const avgDur =
    results.reduce((s, r) => s + r.routeDurationSec, 0) / Math.max(1, results.length);
  const walls = results
    .filter((r) => r.routeDurationSec > avgDur * 3 || (r.isGym && !r.gymCleared))
    .map(
      (r) =>
        `${r.order}. ${r.name}: ${r.routeDurationSec}s (TTK ${r.ttkSec}s${
          r.timerSeconds ? ` / Timer ${r.timerSeconds}s` : ''
        })`
    );

  return { routes: results, totalTimeSec: timeSec, walls };
}

const label = process.argv[2] || 'before';
const sim5 = simulateRun(5);
const sim2 = simulateRun(2);
const sim8 = simulateRun(8);

const outDir = path.resolve('docs/balance');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, `${label}.json`),
  JSON.stringify({ generatedAt: new Date().toISOString(), sim2, sim5, sim8 }, null, 2)
);

const lines: string[] = [
  `# Simulação de Balanceamento (${label.toUpperCase()})`,
  ``,
  `Gerado em: ${new Date().toISOString()}`,
  ``,
  `## Resumo por Perfil de Jogador`,
  `- **Casual (2 cliques/s):** ${sim2.routes.length}/${KANTO_ROUTES.length} áreas em ${Math.round(sim2.totalTimeSec / 60)} min | Paredes: ${sim2.walls.length}`,
  `- **Padrão (5 cliques/s):** ${sim5.routes.length}/${KANTO_ROUTES.length} áreas em ${Math.round(sim5.totalTimeSec / 60)} min | Paredes: ${sim5.walls.length}`,
  `- **Ativo (8 cliques/s):** ${sim8.routes.length}/${KANTO_ROUTES.length} áreas em ${Math.round(sim8.totalTimeSec / 60)} min | Paredes: ${sim8.walls.length}`,
  ``,
  `## Paredes Detectadas (> 3× média ou Ginásio travado — 5 cliques/s)`,
  ...(sim5.walls.length ? sim5.walls.map((w) => `- ⚠️ ${w}`) : ['- Nenhuma parede > 3× detectada.']),
  ``,
  `## Curva Rota a Rota (5 cliques/s)`,
  `| # | Área | Tipo | HP | Dano/s Efetivo | TTK (s) | Duração (s) | Acumulado (min) | Auto-Ataque |`,
  `|---:|---|---|---:|---:|---:|---:|---:|:---:|`,
  ...sim5.routes.map(
    (r) =>
      `| ${r.order} | ${r.name} | ${r.isGym ? 'Ginásio' : 'Rota'} | ${r.avgHp} | ${r.effectiveDps} | ${r.ttkSec}s | ${r.routeDurationSec}s | ${(r.clearTimeSec / 60).toFixed(1)}m | ${r.autoAttackUnlocked ? 'Sim' : 'Não'} |`
  ),
];

fs.writeFileSync(path.join(outDir, `${label}.md`), lines.join('\n'));
console.log(`Simulation (${label}) written to docs/balance/${label}.md`);
console.log(`5 cps: ${sim5.routes.length}/${KANTO_ROUTES.length} routes, ${Math.round(sim5.totalTimeSec / 60)}m, walls: ${sim5.walls.length}`);
