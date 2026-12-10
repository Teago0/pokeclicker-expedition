import fs from 'node:fs';
import path from 'node:path';
import { KANTO_ROUTES } from '../src/data/kantoCampaign';
import { getXpForNextLevel } from '../src/data/kantoPokedex';
import { SKILL_TREE_NODES, TEAM_HELPERS, SPECIAL_UPGRADES } from '../src/data/shopAndSkills';
import {
  calculateRebirthPoints,
  canBuySkillNode,
  canRebirth,
  computeCombatStats,
  createInitialState,
  createStateAfterRebirth,
  getAutoClickerUpgradeCost,
  getHelperCost,
  getMaxSquadSlots,
  getPartnerTrainCost,
  getSquadSlotUnlockCost,
} from '../src/utils/gameMath';
import { getGymDifficulty, getPartnerSurvivalSeconds } from '../src/utils/battleSystems';
import type { GameState } from '../src/types/game';

/**
 * Simulador determinístico (1s/step, compras gananciosas).
 * Estratégias: sem Rebirth (farma até passar) vs com Rebirth (ao travar
 * >120s num ginásio com Rebirth disponível, renasce, gasta PM na
 * Constelação e refaz a run). Ginásio só é vencido se o TTK couber no
 * timer E no tempo de sobrevivência do parceiro (HP/dano inimigo).
 * Premissas: sem buffs de roleta/fever/mega, sem vantagem de tipo,
 * squad capturado nas rotas, parceiro Charmander.
 */

interface RouteSimResult {
  order: number;
  id: string;
  name: string;
  isGym: boolean;
  entryTtkSec: number;
  ttkSec: number;
  timerSeconds: number | null;
  survivalSec: number | null;
  farmSec: number;
  routeDurationSec: number;
  clearTimeSec: number;
  gymCleared: boolean;
  partnerLevel: number;
  rebirthsAtClear: number;
  difficultyTier: string;
}

interface RebirthEvent {
  atGymId: string;
  atTimeSec: number;
  masterPointsGained: number;
  totalRebirths: number;
}

function addPartnerXp(level: number, xp: number, gain: number) {
  let l = level;
  let x = xp + gain;
  while (x >= getXpForNextLevel(l)) {
    x -= getXpForNextLevel(l);
    l += 1;
  }
  return { level: l, xp: x };
}

const SKILL_PRIORITY = [
  'e-1', 'n-1', 'e-2a', 'n-2a', 's-1', 'w-1', 'e-2b', 'n-2b',
  'e-3', 'n-3', 's-2a', 'w-2a', 'n-4-mega', 'e-4-mega', 's-3', 'w-3',
  's-4-tycoon', 'w-4-master',
];

function spendMasterPoints(state: GameState): GameState {
  let next = state;
  let bought = true;
  let safety = 0;
  while (bought && safety++ < 200) {
    bought = false;
    for (const nodeId of SKILL_PRIORITY) {
      if (canBuySkillNode(next, nodeId)) {
        const node = SKILL_TREE_NODES.find((n) => n.id === nodeId)!;
        next = {
          ...next,
          masterPoints: next.masterPoints - node.cost,
          skillTree: { ...next.skillTree, [nodeId]: (next.skillTree[nodeId] || 0) + 1 },
        };
        bought = true;
        break;
      }
    }
  }
  return next;
}

function greedyPurchases(state: GameState): GameState {
  let next = state;
  let bought = true;
  let safety = 0;
  while (bought && safety++ < 20) {
    bought = false;
    const combat = computeCombatStats(next);
    if (next.autoClickerLevel === 0 && next.money >= 500) {
      next = { ...next, money: next.money - 500, autoClickerLevel: 1 };
      bought = true;
      continue;
    }
    const curSlots = getMaxSquadSlots(next);
    if (curSlots < 6) {
      const slotCost = getSquadSlotUnlockCost(curSlots + 1);
      if (slotCost && next.money >= slotCost) {
        next = { ...next, money: next.money - slotCost, unlockedSquadSlots: curSlots + 1 };
        bought = true;
        continue;
      }
    }
    const trainCost = getPartnerTrainCost(next.partnerTrainLevel, combat.shopDiscount);
    if (next.money >= trainCost && trainCost <= next.money * 0.6) {
      next = { ...next, money: next.money - trainCost, partnerTrainLevel: next.partnerTrainLevel + 1 };
      bought = true;
      continue;
    }
    if (next.autoClickerLevel > 0) {
      const autoCost = getAutoClickerUpgradeCost(next.autoClickerLevel, combat.shopDiscount);
      if (next.money >= autoCost && autoCost <= next.money * 0.5) {
        next = { ...next, money: next.money - autoCost, autoClickerLevel: next.autoClickerLevel + 1 };
        bought = true;
        continue;
      }
    }
    for (const helper of TEAM_HELPERS) {
      if (next.unlockedRouteIndex + 1 >= helper.unlockRouteOrder) {
        const lvl = next.helpers[helper.id] || 0;
        const hCost = getHelperCost(helper, lvl, combat.shopDiscount);
        if (next.money >= hCost && hCost <= next.money * 0.5) {
          next = { ...next, money: next.money - hCost, helpers: { ...next.helpers, [helper.id]: lvl + 1 } };
          bought = true;
          break;
        }
      }
    }
    if (bought) continue;
    for (const upg of SPECIAL_UPGRADES) {
      if (
        !next.purchasedUpgrades.includes(upg.id) &&
        (!upg.minRouteOrder || next.unlockedRouteIndex + 1 >= upg.minRouteOrder) &&
        next.money >= upg.cost
      ) {
        next = { ...next, money: next.money - upg.cost, purchasedUpgrades: [...next.purchasedUpgrades, upg.id] };
        bought = true;
        break;
      }
    }
  }
  return next;
}

function simulateRun(clicksPerSec: number, useRebirth: boolean) {
  let state: GameState = {
    ...createInitialState(),
    starter: 'charmander',
    activePartnerId: 4,
    squad: [4],
    capturedSpecies: { 4: 1 },
  };
  let timeSec = 0;
  const maxSimTimeSec = 60 * 60 * 10;
  const resultsByOrder = new Map<number, RouteSimResult>();
  const rebirthEvents: RebirthEvent[] = [];
  let currentRouteIdx = 0;
  let routeKills = 0;
  let routeStartTime = 0;
  let gymFarmSec = 0;
  let gymEntryTtk: number | null = null;
  let stuckGym: string | null = null;

  const gainMoney = (amount: number) => {
    state = {
      ...state,
      money: state.money + amount,
      stats: {
        ...state.stats,
        totalMoneyEarned: state.stats.totalMoneyEarned + amount,
        runMoneyEarned: state.stats.runMoneyEarned + amount,
      },
    };
  };

  while (currentRouteIdx < KANTO_ROUTES.length && timeSec < maxSimTimeSec) {
    const route = KANTO_ROUTES[currentRouteIdx];
    state = { ...state, currentRouteIndex: currentRouteIdx, unlockedRouteIndex: Math.max(state.unlockedRouteIndex, currentRouteIdx) };
    const combat = computeCombatStats(state);
    const effectiveDps = combat.clickDamage * clicksPerSec + combat.totalDps;
    const avgHp = route.spawns.reduce((s, e) => s + e.hp, 0) / route.spawns.length;
    const avgReward = route.spawns.reduce((s, e) => s + e.rewardMoney, 0) / route.spawns.length;
    const avgXp = route.spawns.reduce((s, e) => s + e.rewardXp, 0) / route.spawns.length;

    if (route.isGym) {
      const totalGymHp = route.spawns.reduce((s, e) => s + e.hp, 0);
      const gymTtk = totalGymHp / Math.max(1, effectiveDps);
      if (gymEntryTtk === null) gymEntryTtk = gymTtk;
      const timer = route.timerSeconds ?? 45;
      const avgEnemyLevel =
        route.spawns.reduce((s, e) => s + (e.levelLabel || route.order * 3), 0) / route.spawns.length;
      const survival = getPartnerSurvivalSeconds({
        route,
        partnerLevel: state.starterLevel,
        enemyLevel: avgEnemyLevel,
        typeAdvantage: false,
        megaActive: false,
        adminMode: false,
      });
      const clearable = gymTtk <= timer && gymTtk <= survival;
      if (clearable) {
        timeSec += Math.ceil(gymTtk);
        const gymReward = route.spawns.reduce((s, e) => s + e.rewardMoney, 0);
        const gymXp = route.spawns.reduce((s, e) => s + e.rewardXp, 0);
        const xpRes = addPartnerXp(state.starterLevel, state.starterXp, gymXp);
        state = {
          ...state,
          starterLevel: xpRes.level,
          starterXp: xpRes.xp,
          badges: route.badgeName && !state.badges.includes(route.id) ? [...state.badges, route.id] : state.badges,
          unlockedRouteIndex: Math.max(state.unlockedRouteIndex, currentRouteIdx + 1),
        };
        gainMoney(gymReward);
        resultsByOrder.set(route.order, {
          order: route.order, id: route.id, name: route.name, isGym: true,
          entryTtkSec: Number((gymEntryTtk ?? gymTtk).toFixed(2)),
          ttkSec: Number(gymTtk.toFixed(2)), timerSeconds: timer,
          survivalSec: Number(survival.toFixed(1)), farmSec: gymFarmSec,
          routeDurationSec: Math.max(1, timeSec - routeStartTime),
          clearTimeSec: timeSec, gymCleared: true,
          partnerLevel: state.starterLevel, rebirthsAtClear: state.totalRebirths,
          difficultyTier: getGymDifficulty(route).tier,
        });
        currentRouteIdx++;
        routeKills = 0;
        routeStartTime = timeSec;
        gymFarmSec = 0;
        gymEntryTtk = null;
        state = greedyPurchases(state);
        continue;
      }

      // Travado: renascer (se estratégia permitir) ou farmar a rota anterior.
      if (useRebirth && gymFarmSec >= 120 && canRebirth(state) && state.totalRebirths < 6) {
        const gained = calculateRebirthPoints(state);
        if (gained > 0) {
          rebirthEvents.push({
            atGymId: route.id, atTimeSec: timeSec,
            masterPointsGained: gained, totalRebirths: state.totalRebirths + 1,
          });
          state = spendMasterPoints(createStateAfterRebirth(state, gained));
          currentRouteIdx = 0;
          routeKills = 0;
          routeStartTime = timeSec;
          gymFarmSec = 0;
          gymEntryTtk = null;
          continue;
        }
      }
      if (gymFarmSec > 3600) {
        stuckGym = route.id;
        resultsByOrder.set(route.order, {
          order: route.order, id: route.id, name: route.name, isGym: true,
          entryTtkSec: Number((gymEntryTtk ?? gymTtk).toFixed(2)),
          ttkSec: Number(gymTtk.toFixed(2)), timerSeconds: timer,
          survivalSec: Number(survival.toFixed(1)), farmSec: gymFarmSec,
          routeDurationSec: timeSec - routeStartTime, clearTimeSec: timeSec,
          gymCleared: false, partnerLevel: state.starterLevel,
          rebirthsAtClear: state.totalRebirths,
          difficultyTier: getGymDifficulty(route).tier,
        });
        break;
      }
      const prevRoute = KANTO_ROUTES[Math.max(0, currentRouteIdx - 1)];
      const prevAvgHp = prevRoute.spawns.reduce((s, e) => s + e.hp, 0) / prevRoute.spawns.length;
      const prevAvgReward = prevRoute.spawns.reduce((s, e) => s + e.rewardMoney, 0) / prevRoute.spawns.length;
      const prevAvgXp = prevRoute.spawns.reduce((s, e) => s + e.rewardXp, 0) / prevRoute.spawns.length;
      const killsPerSec = Math.min(20, effectiveDps / Math.max(1, prevAvgHp));
      const xpRes = addPartnerXp(state.starterLevel, state.starterXp, prevAvgXp * killsPerSec);
      state = { ...state, starterLevel: xpRes.level, starterXp: xpRes.xp };
      gainMoney(prevAvgReward * killsPerSec);
      gymFarmSec += 1;
      timeSec += 1;
      state = greedyPurchases(state);
      continue;
    }

    // Rota normal: 1s de dano
    const killsThisSec = Math.min(20, effectiveDps / Math.max(1, avgHp));
    routeKills += killsThisSec;
    const xpRes = addPartnerXp(state.starterLevel, state.starterXp, avgXp * killsThisSec);
    const nextSquad = [...state.squad];
    const nextCaptured = { ...state.capturedSpecies };
    for (const s of route.spawns) {
      nextCaptured[s.pokemonId] = Math.max(1, nextCaptured[s.pokemonId] || 0);
      if (nextSquad.length < getMaxSquadSlots(state) && !nextSquad.includes(s.pokemonId)) {
        nextSquad.push(s.pokemonId);
      }
    }
    state = {
      ...state, starterLevel: xpRes.level, starterXp: xpRes.xp,
      squad: nextSquad, capturedSpecies: nextCaptured,
    };
    gainMoney(avgReward * killsThisSec);
    timeSec += 1;
    if (routeKills >= route.requiredKillsToUnlockNext) {
      resultsByOrder.set(route.order, {
        order: route.order, id: route.id, name: route.name, isGym: false,
        entryTtkSec: Number((avgHp / Math.max(1, effectiveDps)).toFixed(2)),
        ttkSec: Number((avgHp / Math.max(1, effectiveDps)).toFixed(2)),
        timerSeconds: null, survivalSec: null, farmSec: 0,
        routeDurationSec: Math.max(1, timeSec - routeStartTime),
        clearTimeSec: timeSec, gymCleared: false,
        partnerLevel: state.starterLevel, rebirthsAtClear: state.totalRebirths,
        difficultyTier: 'normal',
      });
      currentRouteIdx++;
      routeKills = 0;
      routeStartTime = timeSec;
      state = { ...state, unlockedRouteIndex: Math.max(state.unlockedRouteIndex, currentRouteIdx) };
    }
    state = greedyPurchases(state);
  }

  const routes = [...resultsByOrder.values()].sort((a, b) => a.order - b.order);
  const completed = currentRouteIdx >= KANTO_ROUTES.length;
  const walls = routes
    .filter((r) => r.isGym && (r.farmSec >= 120 || !r.gymCleared))
    .map((r) => `${r.order}. ${r.name}: entrada TTK ${r.entryTtkSec}s / timer ${r.timerSeconds}s / sobrevivência ${r.survivalSec}s, farm ${r.farmSec}s`);
  return { routes, totalTimeSec: timeSec, walls, rebirthEvents, completed, stuckGym };
}

const label = process.argv[2] || 'before';
const runs = {
  casualNoRebirth: simulateRun(2, false),
  casualRebirth: simulateRun(2, true),
  standardNoRebirth: simulateRun(5, false),
  standardRebirth: simulateRun(5, true),
  activeNoRebirth: simulateRun(8, false),
  activeRebirth: simulateRun(8, true),
};

const outDir = path.resolve('docs/balance');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, `${label}.json`),
  JSON.stringify({ generatedAt: new Date().toISOString(), ...runs }, null, 2)
);

const summary = (name: string, run: ReturnType<typeof simulateRun>) =>
  `- **${name}:** ${run.completed ? '63/63' : `${run.routes.length}/63 (travado em ${run.stuckGym || '?'})`} em ${Math.round(run.totalTimeSec / 60)} min | Rebirths: ${run.rebirthEvents.length}${run.rebirthEvents.length ? ` (${run.rebirthEvents.map((e) => `${e.atGymId} +${e.masterPointsGained}PM`).join(', ')})` : ''} | Travas de ginásio: ${run.walls.length}`;

const gymTable = (run: ReturnType<typeof simulateRun>) =>
  run.routes
    .filter((r) => r.isGym)
    .map(
      (r) =>
        `| ${r.order} | ${r.name} | ${r.difficultyTier} | ${r.entryTtkSec}s | ${r.timerSeconds}s | ${r.survivalSec}s | ${r.farmSec}s | ${r.rebirthsAtClear} | ${r.gymCleared ? 'Sim' : 'NÃO'} |`
    );

const lines: string[] = [
  `# Simulação de Balanceamento (${label.toUpperCase()})`,
  ``,
  `Gerado em: ${new Date().toISOString()}`,
  ``,
  `Premissas: compras gananciosas, sem buffs de roleta/fever/mega, sem vantagem de tipo; ginásio exige TTK ≤ timer e TTK ≤ sobrevivência do parceiro; estratégia com Rebirth renasce após 120s travado num ginásio (se desbloqueado) e gasta PM na Constelação.`,
  ``,
  `## Resumo por perfil e estratégia`,
  summary('Casual 2/s sem Rebirth', runs.casualNoRebirth),
  summary('Casual 2/s com Rebirth', runs.casualRebirth),
  summary('Padrão 5/s sem Rebirth', runs.standardNoRebirth),
  summary('Padrão 5/s com Rebirth', runs.standardRebirth),
  summary('Ativo 8/s sem Rebirth', runs.activeNoRebirth),
  summary('Ativo 8/s com Rebirth', runs.activeRebirth),
  ``,
  `## Travas de ginásio (5/s, sem Rebirth)`,
  ...(runs.standardNoRebirth.walls.length ? runs.standardNoRebirth.walls.map((w) => `- ⚠️ ${w}`) : ['- Nenhuma.']),
  ``,
  `## Ginásios (5/s, sem Rebirth)`,
  `| # | Ginásio | Tier | TTK entrada | Timer | Sobrevivência | Farm | Rebirths | Venceu |`,
  `|---:|---|---|---:|---:|---:|---:|---:|:---:|`,
  ...gymTable(runs.standardNoRebirth),
  ``,
  `## Ginásios (5/s, com Rebirth)`,
  `| # | Ginásio | Tier | TTK entrada | Timer | Sobrevivência | Farm | Rebirths | Venceu |`,
  `|---:|---|---|---:|---:|---:|---:|---:|:---:|`,
  ...gymTable(runs.standardRebirth),
  ``,
  `## Curva rota a rota (5/s, com Rebirth)`,
  `| # | Área | Tipo | TTK entrada | Duração final (s) | Acumulado (min) | Nv. parceiro |`,
  `|---:|---|---|---:|---:|---:|---:|`,
  ...runs.standardRebirth.routes.map(
    (r) =>
      `| ${r.order} | ${r.name} | ${r.isGym ? 'Ginásio' : 'Rota'} | ${r.entryTtkSec}s | ${r.routeDurationSec}s | ${(r.clearTimeSec / 60).toFixed(1)}m | ${r.partnerLevel} |`
  ),
];

fs.writeFileSync(path.join(outDir, `${label}.md`), lines.join('\n'));
console.log(`Simulation (${label}) written to docs/balance/${label}.md`);
for (const [name, run] of Object.entries(runs)) {
  console.log(`${name}: completed=${run.completed} ${Math.round(run.totalTimeSec / 60)}m rebirths=${run.rebirthEvents.length} walls=${run.walls.length} stuck=${run.stuckGym}`);
}
