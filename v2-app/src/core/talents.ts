import { BALANCE } from '../config/balance';
import { megaStoneById, stonesForSpecies, type MegaStoneDef } from '../data/mega';
import { previousTalent, talentById, type TalentId } from '../data/talents';
import type { GameState } from './types';

/** Regras de talentos/Mega compartilhadas por engine, economia e UI. */

export function hasTalent(state: GameState, id: TalentId): boolean {
  return state.talents.includes(id);
}

/** Keystone só vale se comprado E escolhido como ativo da run. */
export function keystoneActive(state: GameState, id: TalentId): boolean {
  return state.activeKeystone === id && hasTalent(state, id);
}

export function talentCost(id: string): number {
  const def = talentById(id);
  return def ? BALANCE.talents.costByTier[def.tier] : Number.POSITIVE_INFINITY;
}

export function talentState(
  state: GameState,
  id: string,
): 'owned' | 'available' | 'locked' {
  const def = talentById(id);
  if (!def) return 'locked';
  if (hasTalent(state, def.id)) return 'owned';
  const prev = previousTalent(def);
  if (prev && !hasTalent(state, prev.id)) return 'locked';
  return 'available';
}

export function buyTalent(state: GameState, id: string): GameState {
  const def = talentById(id);
  if (!def || talentState(state, id) !== 'available') return state;
  const cost = talentCost(id);
  if (state.masterPoints < cost) return state;
  return {
    ...state,
    masterPoints: state.masterPoints - cost,
    talents: [...state.talents, def.id],
    // Primeiro Keystone comprado já entra ativo se nenhum estiver ativo.
    activeKeystone:
      def.keystone && !state.activeKeystone ? def.id : state.activeKeystone,
  };
}

/**
 * Respec grátis ENTRE runs (travado durante a run): devolve todos os PM
 * gastos e limpa a árvore e o Keystone ativo.
 */
export function respecTalents(state: GameState): GameState {
  if (!state.betweenRuns || state.talents.length === 0) return state;
  const refund = state.talents.reduce((sum, id) => sum + talentCost(id), 0);
  return {
    ...state,
    masterPoints: state.masterPoints + refund,
    talents: [],
    activeKeystone: null,
  };
}

/** Trocar o Keystone ativo só entre runs (identidade da jornada). */
export function setActiveKeystone(state: GameState, id: string | null): GameState {
  if (!state.betweenRuns) return state;
  if (id === null) return { ...state, activeKeystone: null };
  const def = talentById(id);
  if (!def?.keystone || !hasTalent(state, def.id)) return state;
  return { ...state, activeKeystone: def.id };
}

/** Fecha a janela entre runs e começa a jornada de verdade. */
export function beginRun(state: GameState): GameState {
  return state.betweenRuns ? { ...state, betweenRuns: false } : state;
}

// --- Mega ---

/** Pedra equipável do parceiro atual (escolhida, ou a única que ele tem). */
export function partnerMegaStone(state: GameState): MegaStoneDef | null {
  const partnerMember = state.team[state.partnerIndex];
  if (!partnerMember || !state.keyStone) return null;
  const owned = stonesForSpecies(partnerMember.speciesId).filter((s) =>
    state.megaStones.includes(s.id),
  );
  if (owned.length === 0) return null;
  return owned.find((s) => s.id === state.selectedMegaStone) ?? owned[0];
}

export function megaActive(state: GameState, now: number): MegaStoneDef | null {
  if (!state.megaActiveStone || now >= state.megaActiveUntil) return null;
  const partnerMember = state.team[state.partnerIndex];
  // A forma pertence a quem ativou: trocar de parceiro nunca transfere.
  if (!partnerMember || partnerMember.speciesId !== state.megaActiveSpeciesId) return null;
  return megaStoneById(state.megaActiveStone) ?? null;
}

export function megaDamageMultiplier(state: GameState, now: number): number {
  const stone = megaActive(state, now);
  return stone ? (BALANCE.mega.damageMultByStone[stone.id] ?? 1) : 1;
}

export function canActivateMega(state: GameState, now: number): boolean {
  return (
    state.started &&
    partnerMegaStone(state) !== null &&
    state.megaMeter >= 100 &&
    !megaActive(state, now) &&
    state.megaUsedBattleId !== state.battleId
  );
}

export function synchronyActive(state: GameState, now: number): boolean {
  return now < state.synchronyUntil;
}
