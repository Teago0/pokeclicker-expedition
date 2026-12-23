import {
  BALANCE,
  bossDamagePerSecond,
  bossMemberHp,
  bossTimerMs,
  clickDamage,
  enemyHp,
  memberDps,
  moneyReward,
  partnerMaxHp,
  xpForNextLevel,
  xpReward,
} from '../config/balance';
import { BALL_IDS } from '../data/items';
import { speciesById, typeMatchup } from '../data/pokemon';
import { stageByIndex, TOTAL_STAGES } from '../data/routes';
import { megaStoneById } from '../data/mega';
import { checkGoals } from './goals';
import {
  canActivateMega,
  hasTalent,
  keystoneActive,
  megaActive,
  megaDamageMultiplier,
  partnerMegaStone,
  synchronyActive,
} from './talents';
import type { Rng } from './rng';
import {
  SCHEMA_VERSION,
  type BuffsState,
  type GameEvent,
  type AutoCaptureConfig,
  type GameState,
  type MemberState,
} from './types';

/**
 * Motor do jogo: funções puras com RNG e relógio injetados.
 * tick/click(state, …, rng, now) → { state, events[] } — sem React, sem DOM.
 * Toda regra mora aqui (ou em economy.ts); componente só desenha e despacha.
 */

export function emptyBuffs(): BuffsState {
  return {
    damageUntil: 0, damageMult: 1,
    moneyUntil: 0, moneyMult: 1,
    xpUntil: 0, xpMult: 1,
    shinyUntil: 0, shinyMult: 1,
  };
}

export function newGame(now: number): GameState {
  const state: GameState = {
    schemaVersion: SCHEMA_VERSION,
    started: false,
    money: 0,
    masterPoints: 0,
    stage: 1,
    maxStageUnlocked: 1,
    stageKos: 0,
    clearedStages: [],
    autoAdvance: true,
    totalKos: 0,
    totalCaptures: 0,
    totalClicks: 0,
    clickUpgradeLevel: 0,
    team: [],
    box: [],
    partnerIndex: 0,
    slotsUnlocked: 2,
    enemy: { speciesId: 16, hp: 1, maxHp: 1, shiny: false, level: 5, boss: false },
    boss: null,
    inventory: { 'poke-ball': BALANCE.capture.startingBalls },
    selectedBall: 'poke-ball',
    autoCapture: { mode: 'always', shiny: true, newSpecies: true, rare: false, rareTier: 'very-rare' },
    dexSeen: [],
    dexCaught: [],
    dexShiny: [],
    badges: [],
    runBadges: 0,
    leagueWins: 0,
    runLifetimeMoney: 0,
    eggs: [],
    buffs: emptyBuffs(),
    roulette: { freeReadyAt: 0, extrasToday: 0, extrasDay: '' },
    improvements: [],
    candiesBought: 0,
    eggsBought: 0,
    claimedGoals: [],
    legacyClaimed: false,
    legacyTitle: false,
    starterId: 0,
    keyStone: false,
    megaStones: [],
    selectedMegaStone: null,
    fujiClaimed: false,
    celadonFreeStoneClaimed: false,
    blueRematchWon: false,
    mewtwoLeaguePartnerWon: false,
    megaMeter: 0,
    megaActiveUntil: 0,
    megaActiveStone: null,
    megaActiveSpeciesId: 0,
    battleId: 0,
    megaUsedBattleId: -1,
    seenMegaAnimation: false,
    seenRebirthAnimation: false,
    synchronyMeter: 0,
    synchronyUntil: 0,
    synchronyReserve: 0,
    synchronyExtensionUsed: 0,
    lastClickAt: 0,
    talents: [],
    activeKeystone: null,
    betweenRuns: false,
    runNumber: 1,
    runLeagueWon: false,
    runSpeciesCaught: [],
    lendaCandiesGranted: 0,
    lendaLegendaryGranted: false,
    capturePity: {},
    shinyPityDefeats: 0,
    shinyEscapeMark: null,
    safariEncounters: 0,
    targetSpeciesId: null,
    targetEncounters: 0,
    offlineFocus: 'money',
    teamPresets: [null, null],
    pilotoEnabled: true,
    martTarget: BALANCE.talents.martDefaultTarget,
    martSpendCap: BALANCE.talents.martDefaultSpendCap,
    martSpentThisRun: 0,
    autoCaptureBall: 'poke-ball',
    autoCaptureSpendCap: BALANCE.talents.autoCaptureDefaultSpendCap,
    autoCaptureSpentThisRun: 0,
    lastSeenAt: now,
  };
  // Encontro de fundo pré-inicial SEM shiny e SEM marcar a Pokédex:
  // RNG zero gerava Pidgey shiny falso atrás da escolha do inicial.
  // A UI nem desenha o inimigo antes de started; chooseStarter sorteia
  // o primeiro selvagem de verdade.
  return { ...spawnEnemy(state, { next: () => 0.5 }, now), dexSeen: [] };
}

export function partner(state: GameState): MemberState | undefined {
  return state.team[state.partnerIndex];
}

/** Multiplicador de buff ativo no instante `now` (1 = sem buff). */
export function activeBuff(state: GameState, kind: 'damage' | 'money' | 'xp' | 'shiny', now: number): number {
  const until = state.buffs[`${kind}Until`];
  if (now >= until) return 1;
  const mult = state.buffs[`${kind}Mult`];
  // Grupo Buffs tem teto (rev29 fatia 1): X-Attack + Frenesi não passam de ×3.
  return kind === 'damage' ? Math.min(mult, BALANCE.groups.buffCap) : mult;
}

/**
 * Multiplicador do grupo Tipo (fatia 2, tipos suavizados): super ×1,6,
 * fraco ×0,6, neutro ×1 — sempre dentro do clamp [0,3–2,4] do balance,
 * preparando o terreno para tipo duplo/imunidade um dia.
 */
export function typeMultiplier(matchup: 'super' | 'neutral' | 'weak'): number {
  const raw =
    matchup === 'super'
      ? BALANCE.click.superEffectiveMultiplier
      : matchup === 'weak'
        ? BALANCE.click.notVeryEffectiveMultiplier
        : 1;
  const [min, max] = BALANCE.groups.typeCap;
  return Math.min(max, Math.max(min, raw));
}

/** Aplica/estende um buff: repetidos somam duração, vale o maior multiplicador. */
export function applyBuff(
  state: GameState,
  kind: 'damage' | 'money' | 'xp' | 'shiny',
  multiplier: number,
  seconds: number,
  now: number,
): GameState {
  const untilKey = `${kind}Until` as const;
  const multKey = `${kind}Mult` as const;
  const currentUntil = state.buffs[untilKey];
  const base = Math.max(now, currentUntil);
  return {
    ...state,
    buffs: {
      ...state.buffs,
      [untilKey]: base + seconds * 1000,
      [multKey]: now < currentUntil ? Math.max(state.buffs[multKey], multiplier) : multiplier,
    },
  };
}

function markSeen(state: GameState, speciesId: number): GameState {
  return state.dexSeen.includes(speciesId)
    ? state
    : { ...state, dexSeen: [...state.dexSeen, speciesId] };
}

/** Sorteio ponderado pela raridade: espécie rara aparece menos. */
function pickSpawn(state: GameState, rng: Rng): number {
  const pool = stageByIndex(state.stage).spawnIds;
  const weights = pool.map(
    (id) =>
      speciesById(id).captureChance *
      (hasTalent(state, 'isca-da-rota') && state.targetSpeciesId === id
        ? BALANCE.talents.iscaWeightMultiplier
        : 1),
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function spawnEnemy(state: GameState, rng: Rng, now: number): GameState {
  const stage = stageByIndex(state.stage);
  let working = state;
  // Brilho Familiar: shiny que escapou fica marcado e reaparece na rota.
  let forcedSpecies: number | null = null;
  let forcedShiny = false;
  if (working.shinyEscapeMark && stage.spawnIds.includes(working.shinyEscapeMark.speciesId)) {
    const left = working.shinyEscapeMark.encountersLeft - 1;
    if (left <= 0) {
      forcedSpecies = working.shinyEscapeMark.speciesId;
      forcedShiny = true;
      working = { ...working, shinyEscapeMark: null };
    } else {
      working = {
        ...working,
        shinyEscapeMark: { ...working.shinyEscapeMark, encountersLeft: left },
      };
    }
  }
  // Pity do Safari: Kangaskhan aparece garantido após N encontros.
  let safariEncounters = working.safariEncounters;
  if (stage.id === 'fuchsia-safari' && !working.megaStones.includes('kangaskhanite')) {
    safariEncounters += 1;
    if (safariEncounters >= BALANCE.mega.kangaskhanPityEncounters) {
      forcedSpecies = 115;
      safariEncounters = 0;
    }
  }
  const speciesId = forcedSpecies ?? pickSpawn(working, rng);
  const hp = enemyHp(state.stage, Math.min(state.stageKos, BALANCE.enemy.kosToAdvance));
  const pityMult = hasTalent(working, 'brilho-familiar')
    ? 1 +
      (Math.min(working.shinyPityDefeats, BALANCE.talents.shinyPityCapDefeats) /
        BALANCE.talents.shinyPityCapDefeats) *
        (BALANCE.talents.shinyPityMaxMultiplier - 1)
    : 1;
  const shinyChance = BALANCE.capture.shinyChance * activeBuff(working, 'shiny', now) * pityMult;
  const shiny = forcedShiny || rng.next() < shinyChance;
  const next = markSeen(
    {
      ...working,
      safariEncounters,
      targetEncounters:
        working.targetSpeciesId === speciesId ? working.targetEncounters + 1 : working.targetEncounters,
      battleId: working.battleId + 1,
      enemy: { speciesId, hp, maxHp: hp, shiny, level: stage.level, boss: false },
    },
    speciesId,
  );
  return next;
}

export function chooseStarter(state: GameState, starterId: number, rng: Rng, now: number): GameState {
  if (state.started) return state;
  const member: MemberState = { speciesId: starterId, level: 5, xp: 0, shiny: false };
  const next: GameState = {
    ...state,
    started: true,
    starterId,
    runSpeciesCaught: [...new Set([...state.runSpeciesCaught, starterId])],
    team: [member],
    partnerIndex: 0,
    dexSeen: [...new Set([...state.dexSeen, starterId])],
    dexCaught: [...new Set([...state.dexCaught, starterId])],
  };
  return spawnEnemy(next, rng, now);
}

/** Registra captura na Pokédex e coloca o membro no time ou na caixa. */
export function addCapturedMember(
  state: GameState,
  member: MemberState,
  events: GameEvent[],
): { state: GameState; isNew: boolean; toBox: boolean } {
  const isNew = !state.dexCaught.includes(member.speciesId);
  let next: GameState = {
    ...state,
    dexSeen: [...new Set([...state.dexSeen, member.speciesId])],
    dexCaught: [...new Set([...state.dexCaught, member.speciesId])],
    dexShiny: member.shiny
      ? [...new Set([...state.dexShiny, member.speciesId])]
      : state.dexShiny,
  };
  // Capturado já em nível de evolução evolui na hora (celebração inclusa).
  const evolved = maybeEvolve(member, events);
  if (evolved.speciesId !== member.speciesId) {
    next = {
      ...next,
      dexSeen: [...new Set([...next.dexSeen, evolved.speciesId])],
      dexCaught: [...new Set([...next.dexCaught, evolved.speciesId])],
      dexShiny: evolved.shiny
        ? [...new Set([...next.dexShiny, evolved.speciesId])]
        : next.dexShiny,
    };
  }
  const toBox = next.team.length >= next.slotsUnlocked;
  next = toBox
    ? { ...next, box: [...next.box, evolved] }
    : { ...next, team: [...next.team, evolved] };
  next = registerRunCapture(next, evolved.speciesId, events);
  // Pedras que vêm com a captura (doc aprovado): Kangaskhan e Mewtwo Y.
  if (evolved.speciesId === 115) next = grantMegaStone(next, 'kangaskhanite', events);
  if (evolved.speciesId === 150) next = grantMegaStone(next, 'mewtwonite-y', events);
  return { state: next, isNew, toBox };
}

/** Concede uma Mega Stone (permanente, única) com evento de celebração. */
export function grantMegaStone(state: GameState, stoneId: string, events: GameEvent[]): GameState {
  if (state.megaStones.includes(stoneId)) return state;
  const stone = megaStoneById(stoneId);
  if (!stone) return state;
  events.push({ type: 'megaStoneObtained', stoneId, stoneName: stone.name });
  return { ...state, megaStones: [...state.megaStones, stoneId] };
}

/** Lenda Viva + contador da run: espécie nova NA RUN (Pokédex não reseta). */
export function registerRunCapture(
  state: GameState,
  speciesId: number,
  events: GameEvent[],
): GameState {
  if (state.runSpeciesCaught.includes(speciesId)) return state;
  let next: GameState = {
    ...state,
    runSpeciesCaught: [...state.runSpeciesCaught, speciesId],
  };
  if (keystoneActive(next, 'lenda-viva')) {
    const due = Math.floor(next.runSpeciesCaught.length / BALANCE.talents.lendaSpeciesPerCandy);
    if (due > next.lendaCandiesGranted) {
      const qty = due - next.lendaCandiesGranted;
      next = {
        ...next,
        lendaCandiesGranted: due,
        inventory: { ...next.inventory, 'rare-candy': (next.inventory['rare-candy'] ?? 0) + qty },
      };
      events.push({ type: 'goalCompleted', text: `Lenda Viva: +${qty} Rare Candy`, reward: 0 });
    }
    if (speciesById(speciesId).legendary && !next.lendaLegendaryGranted) {
      next = {
        ...next,
        lendaLegendaryGranted: true,
        inventory: {
          ...next.inventory,
          'rare-candy':
            (next.inventory['rare-candy'] ?? 0) + BALANCE.talents.lendaLegendaryBonusCandies,
        },
      };
      events.push({ type: 'goalCompleted', text: 'Lenda Viva: lendário da run, +1 Rare Candy', reward: 0 });
    }
  }
  return next;
}

/** Evolução por nível (automática). Pedra/item é ação do jogador (economy). */
export function maybeEvolve(member: MemberState, events: GameEvent[]): MemberState {
  let current = member;
  for (;;) {
    const evo = speciesById(current.speciesId).evolution;
    if (!evo || evo.kind !== 'level' || current.level < evo.level) return current;
    events.push({ type: 'evolved', fromId: current.speciesId, toId: evo.toId });
    current = { ...current, speciesId: evo.toId };
  }
}

/** XP para o time inteiro (parceiro integral, resto fração) com nível/evolução. */
export function gainTeamXp(state: GameState, xp: number, now: number, events: GameEvent[]): GameState {
  const buffed = xp * activeBuff(state, 'xp', now);
  const team = state.team.map((member, index) => {
    const share = index === state.partnerIndex ? buffed : buffed * BALANCE.reward.teamXpShare;
    let { level, xp: current } = member;
    current += share;
    while (level < BALANCE.team.maxLevel && current >= xpForNextLevel(level)) {
      current -= xpForNextLevel(level);
      level += 1;
      events.push({
        type: 'levelUp',
        speciesId: member.speciesId,
        level,
        isPartner: index === state.partnerIndex,
      });
    }
    const leveled = { ...member, level, xp: current };
    const evolved = maybeEvolve(leveled, events);
    return evolved;
  });
  let next: GameState = { ...state, team };
  for (const member of team) {
    if (!next.dexCaught.includes(member.speciesId)) {
      next = {
        ...next,
        dexSeen: [...new Set([...next.dexSeen, member.speciesId])],
        dexCaught: [...new Set([...next.dexCaught, member.speciesId])],
      };
    }
  }
  return next;
}

/** Passos de incubação dos ovos (clique/KO). Choca e registra na Pokédex. */
export function advanceEggs(state: GameState, steps: number, events: GameEvent[]): GameState {
  if (state.eggs.length === 0 || steps <= 0) return state;
  const multiplier = state.improvements.includes('bicicleta')
    ? (BALANCE.improvements['bicicleta'].eggStepMultiplier ?? 1)
    : 1;
  let next = state;
  const remaining = [];
  for (const egg of state.eggs) {
    const done = egg.stepsDone + steps * multiplier;
    if (done >= egg.stepsNeeded) {
      const added = addCapturedMember(
        next,
        { speciesId: egg.speciesId, level: 1, xp: 0, shiny: egg.shiny },
        events,
      );
      next = added.state;
      events.push({ type: 'eggHatched', speciesId: egg.speciesId, shiny: egg.shiny, isNew: added.isNew });
    } else {
      remaining.push({ ...egg, stepsDone: done });
    }
  }
  return { ...next, eggs: remaining };
}

function gainMoney(state: GameState, amount: number, now: number): GameState {
  const improvementBonus = state.improvements.includes('moeda-amuleto')
    ? (BALANCE.improvements['moeda-amuleto'].moneyBonus ?? 0)
    : 0;
  const total = Math.round(
    amount *
      activeBuff(state, 'money', now) *
      (synchronyActive(state, now) ? BALANCE.synchrony.moneyMultiplier : 1) *
      (1 + improvementBonus),
  );
  return {
    ...state,
    money: state.money + total,
    runLifetimeMoney: state.runLifetimeMoney + total,
  };
}

/** Raridade alta pela régua do jogo: lendário ou chance base baixa. */
export function isRareSpecies(speciesId: number, tier: AutoCaptureConfig['rareTier']): boolean {
  const species = speciesById(speciesId);
  if (species.legendary) return true;
  if (tier === 'legendary') return false;
  return species.captureChance <= (tier === 'rare' ? 0.08 : 0.05);
}

/**
 * Motivo para a Pokébola automática sair neste selvagem, ou null para
 * guardar a bola. Regras combinam em OU; sempre/nunca são atalhos.
 */
export function autoCaptureReason(state: GameState): string | null {
  const config = state.autoCapture;
  if (!config || config.mode === 'always') return 'sempre';
  if (config.mode === 'never') return null;
  const reasons: string[] = [];
  if (config.shiny && state.enemy.shiny) reasons.push('shiny!');
  if (config.newSpecies && !state.dexCaught.includes(state.enemy.speciesId)) {
    reasons.push('espécie nova');
  }
  if (config.rare && isRareSpecies(state.enemy.speciesId, config.rareTier)) {
    reasons.push(speciesById(state.enemy.speciesId).legendary ? 'lendário!' : 'raridade alta');
  }
  return reasons.length > 0 ? reasons.join(' + ') : null;
}

/** Tenta capturar o selvagem derrotado com a bola escolhida (consome a bola). */
function attemptCapture(
  state: GameState,
  rng: Rng,
  events: GameEvent[],
  manual = false,
): GameState {
  // Config da autobola: fora das regras, o KO não gasta bola nenhuma.
  // Lançamento manual (Capturar) ignora a config — decisão do jogador.
  const autoReason = manual ? undefined : autoCaptureReason(state);
  if (!manual && !autoReason) return state;
  // Auditoria 16/12: a captura AUTOMÁTICA (KO) nunca gasta Master Ball —
  // nem como fallback, nem se ela estiver selecionada. Master só sai no
  // lançamento manual (Capturar/tecla C) com ela selecionada de propósito.
  // Fallback entre bolas comuns mantém a captura viva sem punir o jogador.
  const commonBalls = BALL_IDS.filter((id) => id !== 'master-ball');
  const ball =
    manual && state.selectedBall === 'master-ball' && (state.inventory['master-ball'] ?? 0) > 0
      ? 'master-ball'
      : state.selectedBall !== 'master-ball' && (state.inventory[state.selectedBall] ?? 0) > 0
        ? state.selectedBall
        : commonBalls.find((id) => (state.inventory[id] ?? 0) > 0);
  if (!ball) {
    events.push({ type: 'captureSkipped', masterOnly: (state.inventory['master-ball'] ?? 0) > 0 });
    return state;
  }
  const fallbackBall = ball !== state.selectedBall ? ball : undefined;
  const count = state.inventory[ball] ?? 0;
  const species = speciesById(state.enemy.speciesId);
  const multiplier = BALANCE.balls[ball].multiplier;
  const chance = Math.min(BALANCE.capture.maxChance, species.captureChance * multiplier);
  // Registro Vivo: pity visível garante a captura no teto.
  const pityThreshold =
    species.captureChance < BALANCE.talents.capturePityRareChanceBelow
      ? BALANCE.talents.capturePityRare
      : BALANCE.talents.capturePityCommon;
  const pityGuaranteed =
    hasTalent(state, 'registro-vivo') &&
    state.dexCaught.includes(species.id) &&
    (state.capturePity[String(species.id)] ?? 0) >= pityThreshold;
  // Rotina de Mestre: auto-captura de registrado com teto de gasto.
  const autoGuaranteed =
    keystoneActive(state, 'rotina-de-mestre') &&
    state.dexCaught.includes(species.id) &&
    ball === state.autoCaptureBall &&
    state.autoCaptureSpentThisRun + (BALANCE.balls[ball].price || 0) <= state.autoCaptureSpendCap;
  const success =
    multiplier === Number.POSITIVE_INFINITY || pityGuaranteed || autoGuaranteed || rng.next() < chance;
  let next: GameState = {
    ...state,
    selectedBall: ball,
    inventory: { ...state.inventory, [ball]: count - 1 },
    autoCaptureSpentThisRun: autoGuaranteed
      ? state.autoCaptureSpentThisRun + (BALANCE.balls[ball].price || 0)
      : state.autoCaptureSpentThisRun,
    capturePity: success
      ? { ...state.capturePity, [String(species.id)]: 0 }
      : state.capturePity,
  };
  if (!success) {
    // Brilho Familiar: shiny que escapa fica marcado para reaparecer.
    if (state.enemy.shiny && hasTalent(state, 'brilho-familiar')) {
      next = {
        ...next,
        shinyEscapeMark: {
          speciesId: species.id,
          encountersLeft: BALANCE.talents.shinyEscapeReturnEncounters,
        },
      };
    }
    events.push({
      type: 'captureAttempt', speciesId: species.id, ball, success: false,
      shiny: state.enemy.shiny, isNew: false, toBox: false,
      autoReason: !autoReason || autoReason === 'sempre' ? undefined : autoReason, fallbackBall,
    });
    return next;
  }
  const stage = stageByIndex(state.stage);
  const level = Math.max(1, stage.level - BALANCE.capture.capturedLevelOffset);
  const added = addCapturedMember(
    next,
    { speciesId: species.id, level, xp: 0, shiny: state.enemy.shiny },
    events,
  );
  next = { ...added.state, totalCaptures: added.state.totalCaptures + 1 };
  events.push({
    type: 'captureAttempt', speciesId: species.id, ball, success: true,
    shiny: state.enemy.shiny, isNew: added.isNew, toBox: added.toBox,
    autoReason: !autoReason || autoReason === 'sempre' ? undefined : autoReason, fallbackBall,
  });
  return next;
}

/**
 * Lançamento manual de Pokébola (comando Capturar, Marco 2.5.1): tenta
 * capturar o selvagem atual sem precisar do KO, com a mesma chance da
 * captura automática. Sucesso registra e traz o próximo selvagem (sem
 * prêmio de KO); falha consome a bola e o selvagem fica. Chefe não é
 * capturável. Sem nenhuma bola em estoque, nada acontece.
 */
export function throwBall(
  state: GameState,
  rng: Rng,
  now: number,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (!state.started || state.boss || state.enemy.boss) return { state, events };
  const next = attemptCapture(state, rng, events, true);
  if (next === state) return { state, events };
  const event = events.find((e) => e.type === 'captureAttempt');
  const resolved =
    event?.type === 'captureAttempt' && event.success ? spawnEnemy(next, rng, now) : next;
  return { state: checkGoals(resolved, events), events };
}

/** Limpa a etapa: desbloqueia a próxima, paga marco de evento, avança se der. */
function clearStage(state: GameState, now: number, events: GameEvent[]): GameState {
  const stage = stageByIndex(state.stage);
  let next: GameState = {
    ...state,
    clearedStages: [...new Set([...state.clearedStages, stage.index])],
    maxStageUnlocked: Math.min(TOTAL_STAGES, Math.max(state.maxStageUnlocked, stage.index + 1)),
  };
  let eventText: string | undefined;
  const reward = stage.event ? BALANCE.eventRewards[stage.event] : undefined;
  if (reward) {
    eventText = reward.text;
    if (reward.moneyKills) {
      next = gainMoney(next, moneyReward(enemyHp(stage.index)) * reward.moneyKills, now);
    }
    if (reward.itemId) {
      next = {
        ...next,
        inventory: {
          ...next.inventory,
          [reward.itemId]: (next.inventory[reward.itemId] ?? 0) + (reward.qty ?? 1),
        },
      };
      if (reward.itemId === 'egg') events.push({ type: 'eggReceived' });
    }
  }
  events.push({ type: 'stageCleared', stage: stage.index, eventText });
  const nextStage = stage.index + 1;
  if (next.autoAdvance && nextStage <= TOTAL_STAGES) {
    const upcoming = stageByIndex(nextStage);
    // Avanço automático para antes de ginásio/Liga: chefe é decisão do jogador.
    if (upcoming.kind === 'route' || upcoming.kind === 'bonus') {
      next = { ...next, stage: nextStage, stageKos: 0 };
      events.push({ type: 'stageAdvanced', stage: nextStage });
    }
  }
  return next;
}

function defeatWild(state: GameState, rng: Rng, now: number, events: GameEvent[]): GameState {
  const money = moneyReward(state.enemy.maxHp);
  const xp = xpReward(state.enemy.maxHp);
  events.push({ type: 'enemyDefeated', speciesId: state.enemy.speciesId, money: Math.round(money), xp: Math.round(xp), boss: false });
  let next: GameState = {
    ...state,
    totalKos: state.totalKos + 1,
    stageKos: state.stageKos + 1,
  };
  next = gainMoney(next, money, now);
  next = gainTeamXp(next, xp, now, events);
  next = {
    ...next,
    megaMeter: Math.min(100, next.megaMeter + BALANCE.mega.gainPerKo),
    shinyPityDefeats: state.enemy.shiny ? 0 : next.shinyPityDefeats + 1,
    capturePity: next.dexCaught.includes(state.enemy.speciesId)
      ? {
          ...next.capturePity,
          [String(state.enemy.speciesId)]:
            (next.capturePity[String(state.enemy.speciesId)] ?? 0) + 1,
        }
      : next.capturePity,
  };
  const beforeCapture = next;
  next = attemptCapture(next, rng, events);
  const captureEvent = [...events].reverse().find((e) => e.type === 'captureAttempt');
  if (captureEvent?.type === 'captureAttempt' && captureEvent.success) {
    const bonus =
      money * BALANCE.reward.captureMoneyFraction +
      (captureEvent.isNew ? BALANCE.reward.newSpeciesBonusPerStage * state.stage : 0);
    next = gainMoney(next, bonus, now);
  } else if (next === beforeCapture) {
    // Sem bola: sem tentativa, sem bônus — a loja resolve.
  }
  next = advanceEggs(next, BALANCE.eggs.stepsPerKo, events);
  const stage = stageByIndex(next.stage);
  if (
    !next.clearedStages.includes(stage.index) &&
    stage.kind !== 'gym' && stage.kind !== 'elite' && stage.kind !== 'champion' &&
    next.stageKos >= BALANCE.enemy.kosToAdvance
  ) {
    next = clearStage(next, now, events);
  }
  return spawnEnemy(next, rng, now);
}

function defeatBossMember(state: GameState, rng: Rng, now: number, events: GameEvent[]): GameState {
  const boss = state.boss!;
  const stage = stageByIndex(boss.stageIndex);
  const money = moneyReward(state.enemy.maxHp);
  const xp = xpReward(state.enemy.maxHp);
  events.push({ type: 'enemyDefeated', speciesId: state.enemy.speciesId, money: Math.round(money), xp: Math.round(xp), boss: true });
  let next: GameState = { ...state, totalKos: state.totalKos + 1 };
  next = gainMoney(next, money, now);
  next = gainTeamXp(next, xp, now, events);
  next = advanceEggs(next, BALANCE.eggs.stepsPerKo, events);

  if (boss.queue.length > 0) {
    const [speciesId, ...queue] = boss.queue;
    const [hp, ...queueHp] = boss.queueHp;
    next = markSeen(
      {
        ...next,
        boss: { ...boss, queue, queueHp },
        enemy: { speciesId, hp, maxHp: hp, shiny: false, level: stage.level, boss: true },
      },
      speciesId,
    );
    return next;
  }

  // Chefe vencido!
  const firstWin = !next.clearedStages.includes(stage.index);
  const prizeMultiplier =
    boss.kind === 'gym'
      ? BALANCE.reward.gymPrizeMultiplier
      : boss.kind === 'elite'
        ? BALANCE.reward.elitePrizeMultiplier
        : boss.kind === 'event'
          ? BALANCE.reward.gymPrizeMultiplier
          : BALANCE.reward.championPrizeMultiplier;
  const prize = Math.round(
    moneyReward(enemyHp(stage.index)) * prizeMultiplier *
      (firstWin ? 1 : BALANCE.reward.rematchPrizeFraction),
  );
  next = gainMoney({ ...next, boss: null, stageKos: 0 }, prize, now);
  if (boss.kind === 'gym' && stage.badge && firstWin) {
    next = {
      ...next,
      badges: [...new Set([...next.badges, stage.badge])],
      runBadges: next.runBadges + 1,
    };
    // Ginásio vencido rende um ovo (recompensa de mundo, sem moeda paralela).
    next = { ...next, inventory: { ...next.inventory, egg: (next.inventory.egg ?? 0) + 1 } };
    events.push({ type: 'eggReceived' });
  }
  if (boss.kind === 'champion') {
    const partnerMember = next.team[next.partnerIndex];
    next = {
      ...next,
      leagueWins: next.leagueWins + 1,
      runLeagueWon: true,
      blueRematchWon: next.blueRematchWon || next.leagueWins >= 1,
      mewtwoLeaguePartnerWon:
        next.mewtwoLeaguePartnerWon || partnerMember?.speciesId === 150,
    };
    events.push({ type: 'leagueWon', prize });
    if (partnerMember?.speciesId === 150) {
      next = grantMegaStone(next, 'mewtwonite-x', events);
    }
  }
  if (boss.kind === 'event' && boss.stoneId) {
    next = grantMegaStone(next, boss.stoneId, events);
    const stone = megaStoneById(boss.stoneId);
    if (stone?.grantsMetalCoat) {
      next = {
        ...next,
        inventory: { ...next.inventory, 'metal-coat': (next.inventory['metal-coat'] ?? 0) + 1 },
      };
    }
  }
  events.push({
    type: 'bossWon',
    leader: stage.leader ?? stage.name,
    badge: firstWin ? stage.badge : undefined,
    prize,
    kind: boss.kind === 'event' ? 'gym' : boss.kind,
  });
  if (firstWin && boss.kind !== 'event') next = clearStage(next, now, events);
  if (boss.kind === 'event' && boss.returnStage) {
    // Evento não prende o jogador na etapa do evento: volta à origem.
    next = { ...next, stage: boss.returnStage, stageKos: boss.returnStageKos ?? 0 };
  }
  return spawnEnemy(next, rng, now);
}

function defeatEnemy(state: GameState, rng: Rng, now: number, events: GameEvent[]): GameState {
  return state.boss ? defeatBossMember(state, rng, now, events) : defeatWild(state, rng, now, events);
}

/** Dano de clique do parceiro (tipo/crítico/buff inclusos), sem aplicar. */
export function clickDamageNow(state: GameState, now: number): { damage: number; matchup: 'super' | 'neutral' | 'weak' } {
  const p = partner(state);
  if (!p) return { damage: 0, matchup: 'neutral' };
  const partnerSpecies = speciesById(p.speciesId);
  const enemySpecies = speciesById(state.enemy.speciesId);
  const mega = megaActive(state, now);
  const matchup = typeMatchup(mega ? mega.megaTypes : partnerSpecies.types, enemySpecies.types);
  const typeMult = typeMultiplier(matchup);
  const damage =
    clickDamage(state.clickUpgradeLevel, p.level, partnerSpecies.power) *
    typeMult *
    activeBuff(state, 'damage', now) *
    (synchronyActive(state, now) ? Math.min(BALANCE.synchrony.damageMultiplier, BALANCE.groups.synchronyCap) : 1) *
    megaDamageMultiplier(state, now);
  return { damage, matchup };
}

/** Clique de ataque: evento imediato, dano determinístico dado o RNG. */
export function clickAttack(
  state: GameState,
  rng: Rng,
  now: number,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (!state.started) return { state, events };
  const crit = rng.next() < BALANCE.click.critChance;
  const { damage: base, matchup } = clickDamageNow(state, now);
  const damage = base * (crit ? BALANCE.click.critMultiplier : 1);
  events.push({ type: 'enemyHit', damage, crit, matchup });
  let next: GameState = {
    ...state,
    totalClicks: state.totalClicks + 1,
    lastClickAt: now,
    enemy: { ...state.enemy, hp: state.enemy.hp - damage },
  };
  next = chargeMeters(next, crit, now, events);
  next = advanceEggs(next, BALANCE.eggs.stepsPerClick, events);
  if (next.enemy.hp <= 0) next = defeatEnemy(next, rng, now, events);
  next = checkGoals(next, events);
  return { state: next, events };
}

/** Clique carrega Sincronia e Mega; Sincronia ativa sozinha no topo. */
export function chargeMeters(
  state: GameState,
  crit: boolean,
  now: number,
  events: GameEvent[],
): GameState {
  let next = state;
  const syncOn = synchronyActive(next, now);
  // Coração em Chamas: crítico no pico estende e carrega a Mega em dobro.
  let megaGain = BALANCE.mega.gainPerClick;
  if (syncOn && crit && keystoneActive(next, 'coracao-em-chamas')) {
    megaGain *= 2;
    const extension = Math.min(
      BALANCE.synchrony.critExtensionSeconds,
      Math.max(0, BALANCE.synchrony.critExtensionCapSeconds - next.synchronyExtensionUsed),
    );
    if (extension > 0) {
      next = {
        ...next,
        synchronyUntil: next.synchronyUntil + extension * 1000,
        synchronyExtensionUsed: next.synchronyExtensionUsed + extension,
      };
    }
  }
  next = { ...next, megaMeter: Math.min(100, next.megaMeter + megaGain) };
  if (!syncOn) {
    const meter = next.synchronyMeter + BALANCE.synchrony.gainPerClick;
    if (meter >= 100) {
      const overflow = meter - 100;
      next = {
        ...next,
        synchronyMeter: 0,
        synchronyUntil: now + BALANCE.synchrony.activeSeconds * 1000,
        synchronyExtensionUsed: 0,
        synchronyReserve: hasTalent(next, 'carga-guardada')
          ? Math.min(100, overflow + BALANCE.synchrony.cargaReserveBonus)
          : 0,
      };
      events.push({ type: 'synchronyStarted' });
    } else {
      next = { ...next, synchronyMeter: meter };
    }
  }
  return next;
}

/**
 * Ativa a Mega do parceiro: medidor cheio, pedra dele, 1 por batalha.
 * A forma pertence a quem ativou — trocar de parceiro nunca transfere.
 */
export function activateMega(
  state: GameState,
  now: number,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (!canActivateMega(state, now)) return { state, events };
  const stone = partnerMegaStone(state)!;
  const partnerMember = partner(state)!;
  const next: GameState = {
    ...state,
    megaMeter: 0,
    megaActiveUntil: now + BALANCE.mega.durationSeconds * 1000,
    megaActiveStone: stone.id,
    megaActiveSpeciesId: partnerMember.speciesId,
    megaUsedBattleId: state.battleId,
    selectedMegaStone: stone.id,
  };
  events.push({
    type: 'megaActivated',
    stoneId: stone.id,
    speciesId: partnerMember.speciesId,
    megaName: stone.megaName,
  });
  return { state: next, events };
}

/**
 * Dano automático é conquista, não estado inicial: só liga depois da
 * primeira captura (formar time). Antes disso o jogador clica — o
 * parceiro sozinho não vira autoclicker no boot. Saves antigos/Rebirth
 * já têm capturas/time e continuam desbloqueados.
 */
export function teamAutoDamageUnlocked(state: GameState): boolean {
  return (
    state.totalCaptures > 0 ||
    state.team.length + state.box.length > 1 ||
    state.dexCaught.length > 1 ||
    state.badges.length > 0 ||
    state.leagueWins > 0 ||
    state.claimedGoals.includes('first-capture')
  );
}

/** DPS passivo do time capturado contra o inimigo atual (tipo/buff inclusos). */
export function teamDps(state: GameState, now: number): number {
  if (!teamAutoDamageUnlocked(state)) return 0;
  const enemySpecies = speciesById(state.enemy.speciesId);
  const mega = megaActive(state, now);
  const total = state.team.reduce((sum, member, index) => {
    const species = speciesById(member.speciesId);
    const isMegaPartner = mega !== null && index === state.partnerIndex;
    const matchup = typeMatchup(isMegaPartner ? mega.megaTypes : species.types, enemySpecies.types);
    const typeMult = typeMultiplier(matchup);
    return (
      sum +
      memberDps(species.power, member.level, member.shiny) *
        typeMult *
        (isMegaPartner ? megaDamageMultiplier(state, now) : 1)
    );
  }, 0);
  return total * activeBuff(state, 'damage', now);
}

/** Poder total estimado (clique a 2,5/s + time) — UI/simulação usam. */
export function estimatedDps(state: GameState, now: number, clicksPerSecond = 2.5): number {
  return clickDamageNow(state, now).damage * clicksPerSecond + teamDps(state, now);
}

function loseBoss(state: GameState, rng: Rng, now: number, events: GameEvent[], reason: 'timer' | 'partnerFainted'): GameState {
  const boss = state.boss!;
  const stage = stageByIndex(boss.stageIndex);
  events.push({ type: 'bossLost', leader: stage.leader ?? stage.name, reason });
  const back =
    boss.kind === 'event' && boss.returnStage
      ? { ...state, boss: null, stage: boss.returnStage, stageKos: boss.returnStageKos ?? 0 }
      : { ...state, boss: null };
  return spawnEnemy(back, rng, now);
}

/**
 * Um passo fixo de lógica. dtMs é múltiplo de BALANCE.tickMs (acumulador na
 * store), mas o motor aceita passos maiores (simulador) carregando o dano
 * excedente para os próximos inimigos.
 */
export function tick(
  state: GameState,
  dtMs: number,
  rng: Rng,
  now: number,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (!state.started) return { state, events };
  let next = state;
  let remainingMs = dtMs;

  // Sincronia: expira (reserva vira medidor) e decai no silêncio.
  if (next.synchronyUntil > 0 && now >= next.synchronyUntil) {
    next = {
      ...next,
      synchronyUntil: 0,
      synchronyMeter: next.synchronyReserve,
      synchronyReserve: 0,
      synchronyExtensionUsed: 0,
    };
  } else if (!synchronyActive(next, now) && next.synchronyMeter > 0) {
    const delay = hasTalent(next, 'respiro')
      ? BALANCE.synchrony.respiroDelayMs
      : BALANCE.synchrony.decayDelayMs;
    if (now - next.lastClickAt > delay) {
      next = {
        ...next,
        synchronyMeter: Math.max(
          0,
          next.synchronyMeter - (BALANCE.synchrony.decayPerSecond * dtMs) / 1000,
        ),
      };
    }
  }
  if (next.megaActiveStone && now >= next.megaActiveUntil) {
    next = { ...next, megaActiveStone: null, megaActiveSpeciesId: 0 };
  }
  next = runAutomation(next, rng, now, events);

  if (next.boss) {
    const boss = next.boss;
    const timerMs = boss.timerMs - dtMs;
    const partnerHp = boss.partnerHp - (bossDamagePerSecond(boss.stageIndex) * dtMs) / 1000;
    if (partnerHp <= 0) {
      return { state: checkGoals(loseBoss(next, rng, now, events, 'partnerFainted'), events), events };
    }
    if (timerMs <= 0) {
      return { state: checkGoals(loseBoss(next, rng, now, events, 'timer'), events), events };
    }
    next = { ...next, boss: { ...boss, timerMs, partnerHp } };
  }

  // Dano do time com carry-over entre inimigos (teto de KOs por passo).
  let guard = 0;
  while (remainingMs > 0 && guard < 50) {
    guard += 1;
    const dps = teamDps(next, now);
    if (dps <= 0) break;
    const damage = (dps * remainingMs) / 1000;
    if (damage < next.enemy.hp) {
      next = { ...next, enemy: { ...next.enemy, hp: next.enemy.hp - damage } };
      remainingMs = 0;
    } else {
      const msToKill = (next.enemy.hp / dps) * 1000;
      remainingMs -= msToKill;
      next = { ...next, enemy: { ...next.enemy, hp: 0 } };
      next = defeatEnemy(next, rng, now, events);
      if (next.boss && next.boss.timerMs <= 0) break;
    }
  }
  next = checkGoals(next, events);
  return { state: next, events };
}

/** Automação conquistada (Mochila): Mart Expresso e Piloto de Rota. */
export function runAutomation(
  state: GameState,
  rng: Rng,
  now: number,
  events: GameEvent[],
): GameState {
  let next = state;
  if (hasTalent(next, 'mart-expresso')) {
    const price = BALANCE.balls['poke-ball'].price;
    const stock = next.inventory['poke-ball'] ?? 0;
    if (
      stock < next.martTarget &&
      next.martSpentThisRun + price <= next.martSpendCap &&
      next.money >= price
    ) {
      const qty = Math.min(
        next.martTarget - stock,
        Math.floor(Math.max(0, next.money - BALANCE.talents.martReserveMoney) / price),
        Math.floor((next.martSpendCap - next.martSpentThisRun) / price),
      );
      if (qty > 0) {
        next = {
          ...next,
          money: next.money - qty * price,
          martSpentThisRun: next.martSpentThisRun + qty * price,
          inventory: { ...next.inventory, 'poke-ball': stock + qty },
        };
      }
    }
  }
  if (
    hasTalent(next, 'piloto-de-rota') &&
    next.pilotoEnabled &&
    !next.boss &&
    !next.enemy.shiny &&
    next.dexCaught.includes(next.enemy.speciesId)
  ) {
    const stage = stageByIndex(next.stage);
    const nextStage = stageByIndex(next.stage + 1);
    const ttk = next.enemy.maxHp / Math.max(0.1, estimatedDps(next, now));
    if (
      stage.kind === 'route' &&
      nextStage.kind === 'route' &&
      next.stage < TOTAL_STAGES &&
      next.stageKos >= BALANCE.talents.pilotoMinStageKos &&
      ttk <= BALANCE.talents.pilotoMaxTtkSeconds &&
      nextStage.spawnIds.every((id) => next.dexSeen.includes(id))
    ) {
      // Sobe de rota com o abate folgado; para antes do chefe (não desafia).
      const unlocked = Math.max(next.maxStageUnlocked, next.stage + 1);
      next = spawnEnemy(
        { ...next, maxStageUnlocked: unlocked, stage: next.stage + 1, stageKos: 0 },
        rng,
        now,
      );
      events.push({ type: 'stageAdvanced', stage: next.stage });
    }
  }
  return next;
}

/** Desafio leve de Mega Stone no mesmo motor de chefe (timer, fila). */
export function startStoneChallenge(
  state: GameState,
  stoneId: string,
  rng: Rng,
  now: number,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const stone = megaStoneById(stoneId);
  if (!stone?.challengeTeam || state.boss || state.megaStones.includes(stoneId)) {
    return { state, events };
  }
  if (state.badges.length < stone.badgesNeeded) return { state, events };
  // Insígnias são permanentes, mas a etapa do desafio precisa estar
  // liberada na run atual — sem teleporte pós-Rebirth para etapa bloqueada.
  if (stone.stage && stone.stage > state.maxStageUnlocked) return { state, events };
  const stage = stageByIndex(stone.stage ?? state.stage);
  const totalHp = enemyHp(stage.index) * BALANCE.mega.challengeHpMultiplier;
  const hps = stone.challengeTeam.map(() => totalHp / stone.challengeTeam!.length);
  const p = partner(state);
  const hpBonus = state.improvements.includes('centro-pokemon')
    ? (BALANCE.improvements['centro-pokemon'].partnerHpBonus ?? 0)
    : 0;
  const maxHp = p ? partnerMaxHp(p.level, speciesById(p.speciesId).power, hpBonus) : 100;
  const [firstId, ...queue] = stone.challengeTeam;
  const [firstHp, ...queueHp] = hps;
  let next: GameState = {
    ...state,
    stage: stage.index,
    battleId: state.battleId + 1,
    boss: {
      stageIndex: stage.index,
      kind: 'event',
      stoneId,
      queue,
      queueHp,
      timerMs: BALANCE.mega.challengeTimerSeconds * 1000,
      timerTotalMs: BALANCE.mega.challengeTimerSeconds * 1000,
      partnerHp: maxHp,
      partnerMaxHp: maxHp,
      returnStage: state.stage,
      returnStageKos: state.stageKos,
    },
    enemy: { speciesId: firstId, hp: firstHp, maxHp: firstHp, shiny: false, level: stage.level, boss: true },
  };
  next = markSeen(next, firstId);
  events.push({ type: 'bossStarted', leader: stone.sourceLabel, kind: 'gym' });
  void rng;
  void now;
  return { state: next, events };
}

/** Desafia o líder/Elite/campeão da etapa atual (timer como pressão). */
export function startBoss(state: GameState, rng: Rng, now: number): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const stage = stageByIndex(state.stage);
  if (state.boss || !stage.bossTeam || stage.kind === 'route' || stage.kind === 'bonus') {
    return { state, events };
  }
  const kind = stage.kind;
  const hps = bossMemberHp(stage.index, kind, stage.bossTeam.length);
  const p = partner(state);
  const hpBonus = state.improvements.includes('centro-pokemon')
    ? (BALANCE.improvements['centro-pokemon'].partnerHpBonus ?? 0)
    : 0;
  const maxHp = p ? partnerMaxHp(p.level, speciesById(p.speciesId).power, hpBonus) : 100;
  const [firstId, ...queue] = stage.bossTeam;
  const [firstHp, ...queueHp] = hps;
  let next: GameState = {
    ...state,
    battleId: state.battleId + 1,
    boss: {
      stageIndex: stage.index,
      kind,
      queue,
      queueHp,
      timerMs: bossTimerMs(kind),
      timerTotalMs: bossTimerMs(kind),
      partnerHp: maxHp,
      partnerMaxHp: maxHp,
    },
    enemy: { speciesId: firstId, hp: firstHp, maxHp: firstHp, shiny: false, level: stage.level, boss: true },
  };
  next = markSeen(next, firstId);
  events.push({ type: 'bossStarted', leader: stage.leader ?? stage.name, kind });
  void rng;
  void now;
  return { state: next, events };
}

/** Desiste do chefe e volta ao selvagem da etapa (sem punição). */
export function fleeBoss(state: GameState, rng: Rng, now: number): GameState {
  if (!state.boss) return state;
  const boss = state.boss;
  const back =
    boss.kind === 'event' && boss.returnStage
      ? { ...state, boss: null, stage: boss.returnStage, stageKos: boss.returnStageKos ?? 0 }
      : { ...state, boss: null };
  return spawnEnemy(back, rng, now);
}

/** Viaja para uma etapa já desbloqueada (farm/captura sem anti-farm). */
export function travelToStage(state: GameState, stageIndex: number, rng: Rng, now: number): GameState {
  if (stageIndex < 1 || stageIndex > state.maxStageUnlocked || stageIndex === state.stage) {
    return state.boss ? fleeBoss(state, rng, now) : state;
  }
  return spawnEnemy(
    { ...state, stage: stageIndex, stageKos: 0, boss: null },
    rng,
    now,
  );
}

export function setPartner(state: GameState, teamIndex: number): GameState {
  if (teamIndex < 0 || teamIndex >= state.team.length || teamIndex === state.partnerIndex) {
    return state;
  }
  // Troca em Ritmo preserva medidores ANTES da ativação; Mega ativa
  // nunca transfere — ela encerra ao trocar (pertence a quem ativou).
  const preserve = hasTalent(state, 'troca-em-ritmo');
  return {
    ...state,
    partnerIndex: teamIndex,
    megaActiveStone: null,
    megaActiveSpeciesId: 0,
    megaActiveUntil: 0,
    synchronyMeter: preserve ? state.synchronyMeter : 0,
    synchronyUntil: preserve ? state.synchronyUntil : 0,
    synchronyReserve: preserve ? state.synchronyReserve : 0,
    megaMeter: preserve ? state.megaMeter : 0,
  };
}

/** Troca um membro do time com um da caixa (parceiro não sai do time). */
export function swapWithBox(state: GameState, teamIndex: number, boxIndex: number): GameState {
  if (teamIndex === state.partnerIndex) return state;
  const teamMember = state.team[teamIndex];
  const boxMember = state.box[boxIndex];
  if (!teamMember || !boxMember) return state;
  const team = [...state.team];
  const box = [...state.box];
  team[teamIndex] = boxMember;
  box[boxIndex] = teamMember;
  return { ...state, team, box };
}

/** Traz um da caixa para o time se houver slot livre. */
export function bringFromBox(state: GameState, boxIndex: number): GameState {
  const member = state.box[boxIndex];
  if (!member || state.team.length >= state.slotsUnlocked) return state;
  return {
    ...state,
    team: [...state.team, member],
    box: state.box.filter((_, i) => i !== boxIndex),
  };
}

/** Monta o melhor time por DPS (parceiro fica), resto vai para a caixa. */
export function autoTeam(state: GameState): GameState {
  const p = partner(state);
  if (!p) return state;
  const everyone = [...state.team.filter((_, i) => i !== state.partnerIndex), ...state.box];
  const score = (m: MemberState) => memberDps(speciesById(m.speciesId).power, m.level, m.shiny);
  everyone.sort((a, b) => score(b) - score(a));
  const chosen = everyone.slice(0, state.slotsUnlocked - 1);
  const rest = everyone.slice(state.slotsUnlocked - 1);
  return { ...state, team: [p, ...chosen], box: rest, partnerIndex: 0 };
}
