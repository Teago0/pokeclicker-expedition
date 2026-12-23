import { BALANCE, enemyHp, moneyReward, xpReward } from '../config/balance';
import { speciesById } from '../data/pokemon';
import { stageByIndex } from '../data/routes';
import { addCapturedMember, advanceEggs, applyBuff, gainTeamXp, isRareSpecies, spawnEnemy, teamDps } from './engine';
import { hasTalent, keystoneActive } from './talents';
import type { Rng } from './rng';
import type { GameEvent, GameState } from './types';

export interface OfflineCapture {
  speciesId: number;
  shiny: boolean;
  isNew: boolean;
}

export interface OfflineReport {
  seconds: number;
  kills: number;
  money: number;
  xp: number;
  captures: OfflineCapture[];
  /** Bolas consumidas nas tentativas offline (Master Ball nunca é usada). */
  ballsUsed: number;
  hatched: number;
  /** Sonho Compartilhado disparou neste retorno. */
  sonho?: boolean;
}

export function offlineCapHours(state: GameState): number {
  if (hasTalent(state, 'vigilia')) return BALANCE.talents.offlineCapVigiliaHours;
  if (hasTalent(state, 'acampamento')) return BALANCE.talents.offlineCapAcampamentoHours;
  return BALANCE.offline.capHours;
}

export function offlineEfficiency(state: GameState): number {
  return hasTalent(state, 'vigilia')
    ? BALANCE.talents.offlineEfficiencyVigilia
    : BALANCE.offline.efficiency;
}

/**
 * Offline analítico (Fase 0 §3): farma a etapa atual com eficiência e teto.
 * Nunca vence ginásio nem avança etapa — progresso de marco é sempre jogado.
 * Pode capturar (com teto) e chocar ovos. Sem trava: funciona para todos.
 */
export function offlineProgress(state: GameState, now: number): OfflineReport {
  const elapsed = Math.max(0, (now - state.lastSeenAt) / 1000);
  const seconds = Math.min(elapsed, offlineCapHours(state) * 3600);
  const hp = enemyHp(state.stage);
  const kills = state.started
    ? Math.floor((teamDps(state, now) * seconds * offlineEfficiency(state)) / hp)
    : 0;
  const focus = hasTalent(state, 'foco-da-equipe') ? state.offlineFocus : 'money';
  const focusMult = BALANCE.talents.offlineFocusMultiplier;
  return {
    seconds,
    kills,
    money: Math.round(kills * moneyReward(hp) * (focus === 'money' ? focusMult : 1)),
    xp: Math.round(kills * xpReward(hp) * (focus === 'xp' ? focusMult : 1)),
    captures: [],
    ballsUsed: 0,
    hatched: 0,
    sonho:
      keystoneActive(state, 'sonho-compartilhado') &&
      seconds >= BALANCE.talents.sonhoOfflineHours * 3600,
  };
}

export function applyOffline(
  state: GameState,
  report: OfflineReport,
  rng: Rng,
  now: number,
): { state: GameState; report: OfflineReport } {
  const events: GameEvent[] = [];
  // Chefe não espera offline — e o Pokémon do treinador também não fica
  // na tela como selvagem capturável. Encerra a batalha e sorteia um
  // selvagem válido da etapa antes de aplicar recompensas/capturas.
  const safeState = state.boss || state.enemy.boss
    ? spawnEnemy({ ...state, boss: null }, rng, now)
    : state;
  let next: GameState = {
    ...safeState,
    boss: null,
    money: safeState.money + report.money,
    runLifetimeMoney: safeState.runLifetimeMoney + report.money,
    totalKos: safeState.totalKos + report.kills,
    lastSeenAt: now,
  };
  if (report.xp > 0 && next.team.length > 0) {
    next = gainTeamXp(next, report.xp, now, events);
  }
  // Capturas offline: rolagens limitadas sobre os KOs, teto por retorno.
  const stage = stageByIndex(next.stage);
  const captures: OfflineCapture[] = [];
  const focusCapture = hasTalent(next, 'foco-da-equipe') && next.offlineFocus === 'capture';
  const rolls = Math.min(
    Math.floor(report.kills * (focusCapture ? BALANCE.talents.offlineFocusMultiplier : 1)),
    400,
  );
  let ballsUsed = 0;
  const offlineBallOrder = ['poke-ball', 'great-ball', 'ultra-ball'] as const;
  for (let i = 0; i < rolls && captures.length < BALANCE.offline.maxCaptures; i++) {
    // Autobola offline segue a config: nunca = nenhuma; regras = só
    // espécie nova/raridade (shiny offline só se revela no sucesso).
    const config = next.autoCapture;
    if (config?.mode === 'never') break;
    const speciesId = stage.spawnIds[Math.floor(rng.next() * stage.spawnIds.length)];
    if (config?.mode === 'rules') {
      const wants =
        (config.newSpecies && !next.dexCaught.includes(speciesId)) ||
        (config.rare && isRareSpecies(speciesId, config.rareTier));
      if (!wants) continue;
    }
    // Offline usa o estoque de verdade: cada tentativa consome 1 bola,
    // na selecionada quando houver, senão na comum mais barata disponível.
    // Master Ball é coleção/segurança do jogador e nunca sai sozinha.
    const ball = offlineBallOrder.includes(next.selectedBall as (typeof offlineBallOrder)[number]) &&
      (next.inventory[next.selectedBall] ?? 0) > 0
      ? next.selectedBall
      : offlineBallOrder.find((id) => (next.inventory[id] ?? 0) > 0);
    if (!ball) break;
    next = {
      ...next,
      selectedBall: ball,
      inventory: { ...next.inventory, [ball]: (next.inventory[ball] ?? 0) - 1 },
    };
    ballsUsed += 1;
    const species = speciesById(speciesId);
    const chance = Math.min(
      BALANCE.capture.maxChance,
      species.captureChance * BALANCE.balls[ball].multiplier,
    );
    if (rng.next() < chance) {
      const shiny = rng.next() < BALANCE.capture.shinyChance;
      const level = Math.max(1, stage.level - BALANCE.capture.capturedLevelOffset);
      const added = addCapturedMember(next, { speciesId, level, xp: 0, shiny }, events);
      next = { ...added.state, totalCaptures: added.state.totalCaptures + 1 };
      captures.push({ speciesId, shiny, isNew: added.isNew });
    }
  }
  const eggsBefore = next.eggs.length;
  next = advanceEggs(next, report.kills * BALANCE.eggs.stepsPerKo, events);
  const hatched = events.filter((e) => e.type === 'eggHatched').length;
  void eggsBefore;
  if (report.sonho) {
    // Sonho Compartilhado: Sincronia cheia, giro grátis pronto, céu generoso.
    next = applyBuff(
      {
        ...next,
        synchronyMeter: 100,
        roulette: { ...next.roulette, freeReadyAt: now },
      },
      'damage',
      BALANCE.talents.sonhoBuffMultiplier,
      BALANCE.talents.sonhoBuffSeconds,
      now,
    );
  }
  return { state: next, report: { ...report, captures, ballsUsed, hatched } };
}
