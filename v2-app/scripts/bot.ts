/**
 * Bot de simulação de balanceamento (Fase 0 §6): jogador casual clicando
 * 2,5×/s, comprando razoavelmente, SEM Rebirth e SEM Mega. Se ele não zera
 * a Liga, o balanceamento está errado — não o jogador.
 */
import {
  BALANCE,
  bossMemberHp,
  bossTimerMs,
  bossTotalHp,
  clickUpgradeCost,
  enemyHp,
  moneyReward,
} from '../src/config/balance';
import {
  buyClickUpgrade,
  buyImprovement,
  buyItem,
  buySlot,
  nextSlotCost,
  priceOf,
  rouletteFreeReady,
  spinRoulette,
  useItem as applyItem,
} from '../src/core/economy';
import {
  activateMega,
  autoTeam,
  chooseStarter,
  clickAttack,
  estimatedDps,
  newGame,
  startBoss,
  throwBall,
  tick,
  travelToStage,
} from '../src/core/engine';
import { applyPrestige } from '../src/core/prestige';
import { claimFuji } from '../src/core/progression';
import { seededRng } from '../src/core/rng';
import { beginRun, buyTalent, canActivateMega } from '../src/core/talents';
import { TALENTS } from '../src/data/talents';
import type { GameState } from '../src/core/types';
import { speciesById } from '../src/data/pokemon';
import { STAGES, stageByIndex } from '../src/data/routes';

export interface SimMilestone {
  label: string;
  atSeconds: number;
}

export interface StageStats {
  stage: number;
  name: string;
  seconds: number;
  moneyEarned: number;
  moneySpent: number;
  kos: number;
  captures: number;
}

export interface SimReport {
  leagueWon: boolean;
  totalSeconds: number;
  milestones: SimMilestone[];
  badgeTimes: number[];
  ttkOnEntry: { stage: number; name: string; ttk: number }[];
  bossLosses: number;
  maxPurchaseGapSeconds: number;
  finalState: GameState;
  snapshots: { atSeconds: number; stage: number; badges: number; dex: number; money: number; partnerLevel: number }[];
  stageStats: StageStats[];
}

const STEP_MS = 250;
const CLICKS_PER_SECOND = 2.5;

export interface SimOptions {
  /** Estado inicial (ex.: pós-Rebirth com talentos comprados). */
  initialState?: GameState;
  /** Bot usa Mega quando o medidor enche (e reivindica o Sr. Fuji). */
  useMega?: boolean;
}

export function runSimulation(maxHours = 12, seed = 20261215, options: SimOptions = {}): SimReport {
  const rng = seededRng(seed);
  let now = 0;
  let state = options.initialState ?? chooseStarter(newGame(0), 4, rng, 0);
  const leagueWinsAtStart = state.leagueWins;
  const milestones: SimMilestone[] = [];
  const badgeTimes: number[] = [];
  const ttkOnEntry: SimReport['ttkOnEntry'] = [];
  const snapshots: SimReport['snapshots'] = [];
  let bossLosses = 0;
  let lastPurchaseAt = 0;
  let maxPurchaseGap = 0;
  let lastStageSeen = 1;
  let farmUntil = 0;
  let clickCredit = 0;
  let decisionAt = 0;
  const snapshotTimes = [300, 3600, 86_400];
  const stageStatsMap = new Map<number, StageStats>();
  const statsFor = (stage: number): StageStats => {
    let entry = stageStatsMap.get(stage);
    if (!entry) {
      entry = {
        stage,
        name: stageByIndex(stage).name,
        seconds: 0,
        moneyEarned: 0,
        moneySpent: 0,
        kos: 0,
        captures: 0,
      };
      stageStatsMap.set(stage, entry);
    }
    return entry;
  };
  let snapshotIndex = 0;

  const recordStage = () => {
    if (state.stage !== lastStageSeen) {
      lastStageSeen = state.stage;
      const dps = Math.max(0.1, estimatedDps(state, now, CLICKS_PER_SECOND));
      ttkOnEntry.push({
        stage: state.stage,
        name: stageByIndex(state.stage).name,
        ttk: enemyHp(state.stage) / dps,
      });
    }
  };
  recordStage();

  const decide = () => {
    const stage = stageByIndex(state.stage);
    if (options.useMega) {
      if (!state.fujiClaimed && state.badges.length >= 4) {
        state = claimFuji(state, 'charizardite-x').state;
      }
      if (canActivateMega(state, now)) state = activateMega(state, now).state;
    }
    // Bola: Master só em lendário/shiny; Great em espécie nova; Poké no resto.
    const enemy = speciesById(state.enemy.speciesId);
    const wantMaster = (enemy.legendary || state.enemy.shiny) && (state.inventory['master-ball'] ?? 0) > 0;
    const wantGreat = !state.dexCaught.includes(enemy.id) && (state.inventory['great-ball'] ?? 0) > 0;
    const ball = wantMaster ? 'master-ball' : wantGreat ? 'great-ball' : 'poke-ball';
    if (state.selectedBall !== ball) state = { ...state, selectedBall: ball };
    // Master só sai no lançamento manual (auditoria 16/12): o bot joga
    // como o jogador — seleciona e arremessa no lendário/shiny.
    if (wantMaster && !state.boss) {
      state = throwBall(state, rng, now).state;
      state = { ...state, selectedBall: 'poke-ball' };
    }

    // Compras razoáveis (reserva para bolas).
    const before = state.money;
    if ((state.inventory['poke-ball'] ?? 0) < 20 && state.money > priceOf(state, 'poke-ball') * 10) {
      state = buyItem(state, 'poke-ball', 10);
    }
    if ((state.inventory['great-ball'] ?? 0) < 10 && state.money > priceOf(state, 'great-ball') * 40) {
      state = buyItem(state, 'great-ball', 10);
    }
    if (state.money >= clickUpgradeCost(state.clickUpgradeLevel) * 1.3) {
      state = buyClickUpgrade(state);
    }
    const slotCost = nextSlotCost(state);
    if (slotCost !== null && state.box.length > 0 && state.money >= slotCost * 1.6) {
      state = buySlot(state);
      state = autoTeam(state);
    }
    // Pedra de evolução para quem está no time.
    for (let i = 0; i < state.team.length; i++) {
      const evo = speciesById(state.team[i].speciesId).evolution;
      if (evo?.kind === 'item') {
        if ((state.inventory[evo.itemId] ?? 0) === 0 && state.money > priceOf(state, evo.itemId) * 3) {
          state = buyItem(state, evo.itemId, 1);
        }
        if ((state.inventory[evo.itemId] ?? 0) > 0) {
          state = applyItem(state, evo.itemId, rng, now, i).state;
        }
      }
    }
    if ((state.inventory['rare-candy'] ?? 0) > 0) {
      state = applyItem(state, 'rare-candy', rng, now, state.partnerIndex).state;
    }
    if ((state.inventory.egg ?? 0) > 0 && state.eggs.length < BALANCE.eggs.maxIncubating) {
      state = applyItem(state, 'egg', rng, now).state;
    }
    if (!state.improvements.includes('pokemart') && state.money > BALANCE.improvements.pokemart.price * 3) {
      state = buyImprovement(state, 'pokemart');
    }
    if (!state.improvements.includes('centro-pokemon') && state.money > BALANCE.improvements['centro-pokemon'].price * 3) {
      state = buyImprovement(state, 'centro-pokemon');
    }
    if (state.money < before) {
      maxPurchaseGap = Math.max(maxPurchaseGap, (now - lastPurchaseAt) / 1000);
      lastPurchaseAt = now;
    }

    if (state.money < before) statsFor(state.stage).moneySpent += before - state.money;

    // Roleta grátis quando libera.
    if (state.maxStageUnlocked >= BALANCE.unlocks.rouletteStage && rouletteFreeReady(state, now)) {
      state = spinRoulette(state, 1, rng, now).state;
    }

    // Jornada: chefe quando o poder estimado fecha em ~80% do timer
    // (ou depois de farmar 3 min, tenta mesmo assim — jogador real tenta).
    if (!state.boss && stage.bossTeam && stage.kind !== 'route' && stage.kind !== 'bonus') {
      const cleared = state.clearedStages.includes(stage.index);
      if (!cleared) {
        const needed = bossTotalHp(stage.index, stage.kind) / (bossTimerMs(stage.kind) / 1000) / 0.8;
        const dps = estimatedDps(state, now, CLICKS_PER_SECOND);
        if (dps >= needed || now >= farmUntil) {
          state = autoTeam(state);
          state = startBoss(state, rng, now).state;
        }
      } else if (state.stage < state.maxStageUnlocked) {
        state = travelToStage(state, state.maxStageUnlocked, rng, now);
      }
    } else if (!state.boss && state.clearedStages.includes(state.stage) && state.stage < state.maxStageUnlocked) {
      state = travelToStage(state, state.maxStageUnlocked, rng, now);
    }
    recordStage();
  };

  const maxMs = maxHours * 3600 * 1000;
  while (now < maxMs && state.leagueWins === leagueWinsAtStart) {
    const prevLifetime = state.runLifetimeMoney;
    const prevKos = state.totalKos;
    const prevCaptures = state.totalCaptures;
    const stageAtStep = state.stage;
    now += STEP_MS;
    clickCredit += (CLICKS_PER_SECOND * STEP_MS) / 1000;
    while (clickCredit >= 1) {
      clickCredit -= 1;
      const result = clickAttack(state, rng, now);
      state = result.state;
      for (const event of result.events) {
        if (event.type === 'bossWon' && event.badge) {
          badgeTimes.push(now / 1000);
          milestones.push({ label: event.badge, atSeconds: now / 1000 });
        }
        if (event.type === 'bossLost') {
          bossLosses += 1;
          farmUntil = now + 600_000;
        }
      }
    }
    const ticked = tick(state, STEP_MS, rng, now);
    state = ticked.state;
    for (const event of ticked.events) {
      if (event.type === 'bossWon' && event.badge) {
        badgeTimes.push(now / 1000);
        milestones.push({ label: event.badge, atSeconds: now / 1000 });
      }
      if (event.type === 'bossLost') {
        bossLosses += 1;
        farmUntil = now + 600_000;
      }
      if (event.type === 'stageCleared') {
        milestones.push({ label: `Limpou ${stageByIndex(event.stage).name}`, atSeconds: now / 1000 });
      }
    }
    if (now >= decisionAt) {
      decisionAt = now + 1000;
      decide();
    }
    const stepStats = statsFor(stageAtStep);
    stepStats.seconds += STEP_MS / 1000;
    stepStats.moneyEarned += Math.max(0, state.runLifetimeMoney - prevLifetime);
    stepStats.kos += Math.max(0, state.totalKos - prevKos);
    stepStats.captures += Math.max(0, state.totalCaptures - prevCaptures);
    while (snapshotIndex < snapshotTimes.length && now / 1000 >= snapshotTimes[snapshotIndex]) {
      snapshots.push({
        atSeconds: snapshotTimes[snapshotIndex],
        stage: state.stage,
        badges: state.badges.length,
        dex: state.dexCaught.length,
        money: Math.floor(state.money),
        partnerLevel: state.team[state.partnerIndex]?.level ?? 0,
      });
      snapshotIndex += 1;
    }
  }

  return {
    leagueWon: state.leagueWins > leagueWinsAtStart,
    totalSeconds: now / 1000,
    milestones,
    badgeTimes,
    ttkOnEntry,
    bossLosses,
    maxPurchaseGapSeconds: maxPurchaseGap,
    finalState: state,
    snapshots,
    stageStats: [...stageStatsMap.values()].sort((a, b) => a.stage - b.stage),
  };
}


export interface FarmCandidate {
  label: string;
  kind: 'route' | 'rematch';
  moneyPerMinute: number;
}

/**
 * Varredura de farm no MESMO poder (estado final da run): ₽/min teórico
 * de cada rota e de cada revanche de chefe, com piso de cadência de
 * 0,4s por KO (clique 2,5/s + tick) para o overkill não inflar rotas
 * fracas. Se uma revanche dominar as rotas, ela é o farm óbvio.
 */
export function farmSweep(state: GameState): FarmCandidate[] {
  const dps = Math.max(0.1, estimatedDps(state, 0, CLICKS_PER_SECOND));
  const cadenceFloor = 0.4;
  const candidates: FarmCandidate[] = [];
  for (const stage of STAGES) {
    if (stage.kind === 'route' || stage.kind === 'bonus') {
      const hp = enemyHp(stage.index);
      const secondsPerKo = Math.max(hp / dps, cadenceFloor);
      candidates.push({
        label: stage.name,
        kind: 'route',
        moneyPerMinute: (moneyReward(hp) / secondsPerKo) * 60,
      });
    } else if (stage.bossTeam) {
      const members = bossMemberHp(stage.index, stage.kind, stage.bossTeam.length);
      const memberMoney = members.reduce((sum, hp) => sum + moneyReward(hp), 0);
      const prizeMultiplier =
        stage.kind === 'gym'
          ? BALANCE.reward.gymPrizeMultiplier
          : stage.kind === 'elite'
            ? BALANCE.reward.elitePrizeMultiplier
            : BALANCE.reward.championPrizeMultiplier;
      const rematchPrize =
        moneyReward(enemyHp(stage.index)) * prizeMultiplier * BALANCE.reward.rematchPrizeFraction;
      const totalHp = members.reduce((sum, hp) => sum + hp, 0);
      const seconds = Math.max(totalHp / dps, cadenceFloor * members.length);
      candidates.push({
        label: `Revanche: ${stage.name}`,
        kind: 'rematch',
        moneyPerMinute: ((memberMoney + rematchPrize) / seconds) * 60,
      });
    }
  }
  return candidates.sort((a, b) => b.moneyPerMinute - a.moneyPerMinute);
}

/**
 * Cenários de aceleração da Fase 3 a partir do fim da run base:
 * - 'first': renasce com o PM real da run e compra Ímpeto completo +
 *   Equipe Pronta/Piloto (build de clicador do gate), usa Mega.
 * - 'full': árvore completa (60 PM), Keystone Rotina de Mestre, usa Mega.
 */
export function rebirthScenarioState(baseFinal: GameState, kind: 'first' | 'full'): GameState {
  const reborn = applyPrestige(baseFinal, 0).state;
  if (kind === 'first') {
    let build = reborn;
    for (const id of [
      'respiro',
      'carga-guardada',
      'troca-em-ritmo',
      'coracao-em-chamas',
      'equipe-pronta',
      'piloto-de-rota',
    ]) {
      build = buyTalent(build, id);
    }
    return beginRun(build);
  }
  let full: GameState = { ...reborn, masterPoints: 60 };
  for (const talent of TALENTS) full = buyTalent(full, talent.id);
  return beginRun({ ...full, activeKeystone: 'rotina-de-mestre' });
}
