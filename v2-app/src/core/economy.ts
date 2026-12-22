import {
  BALANCE,
  clickUpgradeCost,
  enemyHp,
  itemPrice,
  moneyReward,
  rouletteBatchCost,
} from '../config/balance';
import { ITEMS } from '../data/items';
import { EGG_POOL, speciesById } from '../data/pokemon';
import { applyBuff, maybeEvolve } from './engine';
import { checkGoals } from './goals';
import type { Rng } from './rng';
import type { GameEvent, GameState, MemberState } from './types';

/**
 * Economia em ₽: loja, uso de itens, roleta e pacote de legado.
 * Sem ajudantes, sem QP/BP: ₽ vai para time, itens e melhorias do mapa.
 */

function shopDiscount(state: GameState): number {
  return state.improvements.includes('pokemart')
    ? (BALANCE.improvements.pokemart.shopDiscount ?? 0)
    : 0;
}

export function priceOf(state: GameState, itemId: string): number {
  return itemPrice(itemId, {
    candiesBought: state.candiesBought,
    eggsBought: state.eggsBought,
    shopDiscount: shopDiscount(state),
    referenceStage: rouletteCostStage(state),
  });
}

function spend(state: GameState, amount: number): GameState | null {
  if (state.money < amount) return null;
  return { ...state, money: state.money - amount };
}

function addItem(state: GameState, itemId: string, qty: number): GameState {
  return { ...state, inventory: { ...state.inventory, [itemId]: (state.inventory[itemId] ?? 0) + qty } };
}

/** Compra item da loja (bolas em lote têm desconto implícito de tempo, não de preço). */
export function buyItem(state: GameState, itemId: string, qty = 1): GameState {
  const price = priceOf(state, itemId);
  if (price <= 0 || qty <= 0) return state; // Master Ball não é vendida
  // Candy/ovo encarecem a cada unidade: preço do lote é a soma progressiva.
  let total = 0;
  let probe = state;
  for (let i = 0; i < qty; i++) {
    total += priceOf(probe, itemId);
    probe = {
      ...probe,
      candiesBought: probe.candiesBought + (itemId === 'rare-candy' ? 1 : 0),
      eggsBought: probe.eggsBought + (itemId === 'egg' ? 1 : 0),
    };
  }
  const paid = spend(state, total);
  if (!paid) return state;
  return addItem(
    {
      ...paid,
      candiesBought: state.candiesBought + (itemId === 'rare-candy' ? qty : 0),
      eggsBought: state.eggsBought + (itemId === 'egg' ? qty : 0),
    },
    itemId,
    qty,
  );
}

export function buyClickUpgrade(state: GameState): GameState {
  const paid = spend(state, clickUpgradeCost(state.clickUpgradeLevel));
  if (!paid) return state;
  return checkGoals({ ...paid, clickUpgradeLevel: state.clickUpgradeLevel + 1 }, []);
}

export function nextSlotCost(state: GameState): number | null {
  if (state.slotsUnlocked >= BALANCE.team.maxSlots) return null;
  return BALANCE.team.slotCosts[state.slotsUnlocked];
}

export function buySlot(state: GameState): GameState {
  const cost = nextSlotCost(state);
  if (cost === null) return state;
  const paid = spend(state, cost);
  if (!paid) return state;
  return { ...paid, slotsUnlocked: state.slotsUnlocked + 1 };
}

export function buyImprovement(state: GameState, improvementId: string): GameState {
  const def = BALANCE.improvements[improvementId];
  if (!def || state.improvements.includes(improvementId)) return state;
  const paid = spend(state, def.price);
  if (!paid) return state;
  return { ...paid, improvements: [...state.improvements, improvementId] };
}

/** Sorteia a espécie de um ovo: formas-base, raras aparecem menos. */
export function rollEggSpecies(rng: Rng): number {
  const weights = EGG_POOL.map((id) => speciesById(id).captureChance);
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < EGG_POOL.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return EGG_POOL[i];
  }
  return EGG_POOL[EGG_POOL.length - 1];
}

export interface UseItemResult {
  state: GameState;
  events: GameEvent[];
  ok: boolean;
  message?: string;
}

/**
 * Usa um item da mochila. `teamIndex` é o alvo para pedra/candy.
 * Pedra só funciona na espécie certa; cura só em batalha de chefe.
 */
export function useItem(
  state: GameState,
  itemId: string,
  rng: Rng,
  now: number,
  teamIndex?: number,
): UseItemResult {
  const events: GameEvent[] = [];
  const count = state.inventory[itemId] ?? 0;
  if (count <= 0) return { state, events, ok: false, message: 'Você não tem esse item.' };
  const consume = (s: GameState): GameState => ({
    ...s,
    inventory: { ...s.inventory, [itemId]: (s.inventory[itemId] ?? 0) - 1 },
  });

  if (itemId === 'x-attack') {
    const { multiplier, seconds } = BALANCE.buffs.xAttack;
    return { state: consume(applyBuff(state, 'damage', multiplier, seconds, now)), events, ok: true };
  }
  if (itemId === 'lucky-egg') {
    const { multiplier, seconds } = BALANCE.buffs.luckyEgg;
    return { state: consume(applyBuff(state, 'xp', multiplier, seconds, now)), events, ok: true };
  }
  if (itemId === 'egg') {
    if (state.eggs.length >= BALANCE.eggs.maxIncubating) {
      return { state, events, ok: false, message: 'Incubadora cheia (máx. 3 ovos).' };
    }
    const egg = {
      speciesId: rollEggSpecies(rng),
      shiny: rng.next() < BALANCE.capture.shinyChance,
      stepsDone: 0,
      stepsNeeded: BALANCE.eggs.stepsNeeded,
    };
    return { state: { ...consume(state), eggs: [...state.eggs, egg] }, events, ok: true };
  }
  if (itemId === 'oran-berry' || itemId === 'sacred-ash') {
    if (!state.boss) return { state, events, ok: false, message: 'Cura só faz sentido em batalha de chefe.' };
    const heal = itemId === 'sacred-ash' ? state.boss.partnerMaxHp : state.boss.partnerMaxHp / 2;
    const boss = { ...state.boss, partnerHp: Math.min(state.boss.partnerMaxHp, state.boss.partnerHp + heal) };
    return { state: consume({ ...state, boss }), events, ok: true };
  }
  // Pedras de evolução incluem o Metal Coat (sem preço = não vendido,
  // mas usável): antes ele caía no "não se usa assim" e Steelix/Scizor
  // e suas Megas eram inalcançáveis.
  const isEvolutionItem = ITEMS.find((i) => i.id === itemId)?.kind === 'stone';
  if (itemId === 'rare-candy' || isEvolutionItem) {
    const index = teamIndex ?? state.partnerIndex;
    const member = state.team[index];
    if (!member) return { state, events, ok: false, message: 'Escolha um Pokémon do time.' };
    if (itemId === 'rare-candy') {
      if (member.level >= BALANCE.team.maxLevel) {
        return { state, events, ok: false, message: 'Já está no nível máximo.' };
      }
      const leveled: MemberState = { ...member, level: member.level + 1, xp: 0 };
      events.push({ type: 'levelUp', speciesId: member.speciesId, level: leveled.level, isPartner: index === state.partnerIndex });
      const evolved = maybeEvolve(leveled, events);
      const team = [...state.team];
      team[index] = evolved;
      let next = consume({ ...state, team });
      if (!next.dexCaught.includes(evolved.speciesId)) {
        next = {
          ...next,
          dexSeen: [...new Set([...next.dexSeen, evolved.speciesId])],
          dexCaught: [...new Set([...next.dexCaught, evolved.speciesId])],
        };
      }
      return { state: checkGoals(next, events), events, ok: true };
    }
    // Pedra/Cabo Link: só na espécie com essa receita.
    const evo = speciesById(member.speciesId).evolution;
    if (!evo || evo.kind !== 'item' || evo.itemId !== itemId) {
      return { state, events, ok: false, message: `${speciesById(member.speciesId).name} não evolui com isso.` };
    }
    events.push({ type: 'evolved', fromId: member.speciesId, toId: evo.toId });
    const team = [...state.team];
    team[index] = { ...member, speciesId: evo.toId };
    let next = consume({ ...state, team });
    next = {
      ...next,
      dexSeen: [...new Set([...next.dexSeen, evo.toId])],
      dexCaught: [...new Set([...next.dexCaught, evo.toId])],
      dexShiny: member.shiny ? [...new Set([...next.dexShiny, evo.toId])] : next.dexShiny,
    };
    return { state: next, events, ok: true };
  }
  return { state, events, ok: false, message: 'Esse item não se usa assim.' };
}

export interface RouletteSummaryEntry {
  prizeId: string;
  label: string;
  count: number;
}

export interface RouletteResult {
  state: GameState;
  events: GameEvent[];
  summary: RouletteSummaryEntry[];
  cost: number;
  freeUsed: boolean;
  ok: boolean;
  message?: string;
}

/** Dia local do jogador: reset da roleta à meia-noite local, não UTC. */
export function rouletteDayKey(now: number): string {
  const date = new Date(now);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Etapa de referência do custo/prêmio da roleta: progressão, não rota. */
export function rouletteCostStage(state: GameState): number {
  const badgeFloor =
    BALANCE.roulette.badgeCostStage[
      Math.min(state.badges.length, BALANCE.roulette.badgeCostStage.length - 1)
    ];
  return Math.max(
    state.stage,
    state.maxStageUnlocked,
    badgeFloor,
    state.leagueWins > 0 ? 25 : 1,
  );
}

export function rouletteFreeReady(state: GameState, now: number): boolean {
  return now >= state.roulette.freeReadyAt;
}

/**
 * Desbloqueio permanente da Poké-Roleta. Na primeira jornada ela abre ao
 * alcançar a etapa configurada; depois disso, registros sagrados que
 * atravessam o Rebirth (insígnias/Liga) mantêm o sistema acessível mesmo
 * quando a nova run volta para a Rota 1 e `maxStageUnlocked` reseta.
 */
export function rouletteUnlocked(state: GameState): boolean {
  return (
    state.maxStageUnlocked >= BALANCE.unlocks.rouletteStage ||
    state.badges.length >= 1 ||
    state.leagueWins > 0 ||
    state.runNumber > 1 ||
    state.masterPoints > 0 ||
    state.talents.length > 0
  );
}

/**
 * Roleta: 1 giro grátis com cooldown OU lote pago em ₽ (1–100), cobrado
 * integralmente no início. Prêmios sem Rayquaza/Mega/lendário; buffs
 * repetidos somam duração. Resumo agrupado para a animação rápida da UI.
 */
export function spinRoulette(
  state: GameState,
  spins: number,
  rng: Rng,
  now: number,
): RouletteResult {
  const events: GameEvent[] = [];
  const count = Math.max(1, Math.min(BALANCE.roulette.maxBatch, Math.floor(spins)));
  const today = rouletteDayKey(now);
  const extrasToday = state.roulette.extrasDay === today ? state.roulette.extrasToday : 0;
  const useFree = count === 1 && rouletteFreeReady(state, now);
  const costStage = rouletteCostStage(state);
  const cost = useFree ? 0 : rouletteBatchCost(count, extrasToday, costStage);
  if (state.money < cost) {
    return { state, events, summary: [], cost, freeUsed: false, ok: false, message: '₽ insuficiente para esse lote.' };
  }
  let next: GameState = {
    ...state,
    money: state.money - cost,
    roulette: useFree
      ? { ...state.roulette, freeReadyAt: now + BALANCE.roulette.freeCooldownSeconds * 1000, extrasDay: today, extrasToday }
      : { ...state.roulette, extrasDay: today, extrasToday: extrasToday + count },
  };

  const prizes = BALANCE.roulette.prizes;
  const totalWeight = prizes.reduce((a, p) => a + p.weight, 0);
  const counts = new Map<string, number>();
  // Prêmio em ₽ pela rota atual (renda de agora); só o CUSTO é pela
  // progressão — senão o giro grátis pós-Rebirth pagava prêmio de Liga na Rota 1.
  const moneyPrize = moneyReward(enemyHp(state.stage)) * BALANCE.roulette.moneyPrizeKills;

  for (let i = 0; i < count; i++) {
    let roll = rng.next() * totalWeight;
    let prize = prizes[prizes.length - 1];
    for (const candidate of prizes) {
      roll -= candidate.weight;
      if (roll <= 0) {
        prize = candidate;
        break;
      }
    }
    counts.set(prize.id, (counts.get(prize.id) ?? 0) + 1);
    switch (prize.id) {
      case 'money':
      case 'money-jackpot': {
        const amount = Math.round(
          moneyPrize * (prize.id === 'money-jackpot' ? BALANCE.roulette.moneyJackpotMultiplier : 1),
        );
        next = { ...next, money: next.money + amount, runLifetimeMoney: next.runLifetimeMoney + amount };
        break;
      }
      case 'damage': {
        const { multiplier, seconds } = BALANCE.buffs.rouletteDamage;
        next = applyBuff(next, 'damage', multiplier, seconds, now);
        break;
      }
      case 'money-buff': {
        const { multiplier, seconds } = BALANCE.buffs.rouletteMoney;
        next = applyBuff(next, 'money', multiplier, seconds, now);
        break;
      }
      case 'shiny': {
        const { multiplier, seconds } = BALANCE.buffs.rouletteShiny;
        next = applyBuff(next, 'shiny', multiplier, seconds, now);
        break;
      }
      case 'balls':
        next = addItem(next, 'great-ball', 5);
        break;
      case 'candy':
        next = addItem(next, 'rare-candy', 2);
        break;
      case 'egg':
        next = addItem(next, 'egg', 1);
        events.push({ type: 'eggReceived' });
        break;
      case 'x-attack':
        next = addItem(next, 'x-attack', 2);
        break;
      case 'master-ball':
        next = addItem(next, 'master-ball', 1);
        break;
      default:
        break;
    }
  }

  const summary = prizes
    .filter((p) => counts.has(p.id))
    .map((p) => ({ prizeId: p.id, label: p.label, count: counts.get(p.id)! }));
  return { state: next, events, summary, cost, freeUsed: useFree, ok: true };
}

/** Pacote de legado: reconhece o jogador antigo sem importar a economia velha. */
export interface LegacyPackage {
  seenIds: number[];
  badges: number;
  welcomeMoney: number;
}

export function claimLegacy(state: GameState, pkg: LegacyPackage): GameState {
  if (state.legacyClaimed) return state;
  return {
    ...state,
    legacyClaimed: true,
    legacyTitle: true,
    money: state.money + pkg.welcomeMoney,
    runLifetimeMoney: state.runLifetimeMoney + pkg.welcomeMoney,
    dexSeen: [...new Set([...state.dexSeen, ...pkg.seenIds])],
  };
}
