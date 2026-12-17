import { BALANCE } from '../config/balance';
import { MEGA_STONES, megaStoneById, type MegaStoneId } from '../data/mega';
import { stageByIndex } from '../data/routes';
import { grantMegaStone } from './engine';
import type { GameEvent, GameState } from './types';

/**
 * Fontes das Mega Stones no mundo (gate aprovado): evento leve no mesmo
 * motor, reivindicação determinística ou vitrine de Celadon. Nada de
 * minigame, moeda de evento ou inventário paralelo.
 */

export interface StoneAction {
  kind: 'owned' | 'challenge' | 'claim' | 'fuji' | 'shop' | 'free' | 'locked';
  label: string;
  detail: string;
}

const STARTER_STONE_BY_STARTER: Record<number, MegaStoneId> = {
  1: 'venusaurite',
  4: 'charizardite-x',
  7: 'blastoisinite',
};

export function starterStoneId(state: GameState): MegaStoneId | null {
  return STARTER_STONE_BY_STARTER[state.starterId] ?? null;
}

/** O que o jogador pode fazer com esta pedra agora (UI e testes leem daqui). */
export function stoneAction(state: GameState, stoneId: string): StoneAction {
  const stone = megaStoneById(stoneId);
  if (!stone) return { kind: 'locked', label: '???', detail: '' };
  if (state.megaStones.includes(stone.id)) {
    return {
      kind: 'owned',
      label: state.keyStone ? 'Na mochila ✓' : 'Pedra misteriosa (sem Key Stone ainda)',
      detail: stone.sourceLabel,
    };
  }
  const badges = state.badges.length;
  if (stone.source === 'fuji') {
    if (!state.fujiClaimed && badges >= 4 && starterStoneId(state) === stone.id) {
      return { kind: 'fuji', label: 'Receber do Sr. Fuji', detail: 'Key Stone + pedra do inicial' };
    }
    if (
      !state.fujiClaimed && badges >= 4 && state.starterId === 4 &&
      (stone.id === 'charizardite-x' || stone.id === 'charizardite-y')
    ) {
      return { kind: 'fuji', label: `Escolher ${stone.name} com o Sr. Fuji`, detail: 'Escolha livre X ou Y' };
    }
    if (badges >= BALANCE.mega.celadonBadgesNeeded) {
      if (state.blueRematchWon && !state.celadonFreeStoneClaimed) {
        return { kind: 'free', label: 'Escolher grátis (revanche do Blue)', detail: stone.sourceLabel };
      }
      return {
        kind: 'shop',
        label: `Vitrine de Celadon — ₽ ${BALANCE.mega.celadonStonePrice.toLocaleString('pt-BR')}`,
        detail: 'Rede de segurança cara para inicial não escolhido',
      };
    }
    return { kind: 'locked', label: 'Silhueta misteriosa', detail: stone.hint };
  }
  if (badges < stone.badgesNeeded) {
    return { kind: 'locked', label: 'Silhueta misteriosa', detail: stone.hint };
  }
  switch (stone.source) {
    case 'challenge':
      if (stone.stage && stone.stage > state.maxStageUnlocked) {
        return {
          kind: 'locked',
          label: `Chegue em ${stageByIndex(stone.stage).name} nesta jornada para desafiar`,
          detail: stone.sourceLabel,
        };
      }
      return { kind: 'challenge', label: 'Desafiar', detail: stone.sourceLabel };
    case 'dex-claim':
      return stone.dexSpeciesId && state.dexCaught.includes(stone.dexSpeciesId)
        ? { kind: 'claim', label: 'Receber', detail: stone.sourceLabel }
        : { kind: 'locked', label: 'Silhueta misteriosa', detail: stone.hint };
    case 'stage-claim':
      return stone.stage && state.clearedStages.includes(stone.stage)
        ? { kind: 'claim', label: 'Receber', detail: stone.sourceLabel }
        : { kind: 'locked', label: 'Silhueta misteriosa', detail: stone.hint };
    case 'capture':
      return {
        kind: 'locked',
        label:
          stone.id === 'kangaskhanite'
            ? `Capture no Safari (pity ${Math.min(state.safariEncounters, BALANCE.mega.kangaskhanPityEncounters)}/${BALANCE.mega.kangaskhanPityEncounters})`
            : 'Capture o Mewtwo',
        detail: stone.sourceLabel,
      };
    case 'league-partner':
      return { kind: 'locked', label: 'Vença a Liga com Mewtwo parceiro', detail: stone.sourceLabel };
    default:
      return { kind: 'locked', label: 'Silhueta misteriosa', detail: stone.hint };
  }
}

/**
 * Estreia da Mega: Sr. Fuji na 4ª insígnia entrega Key Stone + pedra do
 * inicial. Charmander escolhe X ou Y livremente (choiceStoneId).
 */
export function claimFuji(
  state: GameState,
  choiceStoneId?: string,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (state.fujiClaimed || state.badges.length < 4) return { state, events };
  let stoneId: MegaStoneId | null = starterStoneId(state);
  if (state.starterId === 4) {
    if (choiceStoneId !== 'charizardite-x' && choiceStoneId !== 'charizardite-y') {
      return { state, events };
    }
    stoneId = choiceStoneId;
  }
  if (!stoneId) return { state, events };
  let next: GameState = { ...state, keyStone: true, fujiClaimed: true };
  events.push({
    type: 'megaStoneObtained',
    stoneId,
    stoneName: megaStoneById(stoneId)?.name ?? stoneId,
    keyStone: true,
  });
  next = grantMegaStone(next, stoneId, events);
  return { state: { ...next, selectedMegaStone: stoneId }, events };
}

/** Reivindicação determinística / vitrine / pedra grátis do Blue. */
export function claimStone(
  state: GameState,
  stoneId: string,
): { state: GameState; events: GameEvent[]; ok: boolean; message?: string } {
  const events: GameEvent[] = [];
  const stone = megaStoneById(stoneId);
  if (!stone) return { state, events, ok: false };
  const action = stoneAction(state, stoneId);
  if (action.kind === 'fuji') {
    const result = claimFuji(state, stoneId);
    return { ...result, ok: result.state !== state };
  }
  if (action.kind === 'claim') {
    let next = grantMegaStone(state, stoneId, events);
    if (stone.grantsMetalCoat) {
      next = {
        ...next,
        inventory: { ...next.inventory, 'metal-coat': (next.inventory['metal-coat'] ?? 0) + 1 },
      };
    }
    return { state: next, events, ok: true };
  }
  if (action.kind === 'free') {
    const next = grantMegaStone(
      { ...state, celadonFreeStoneClaimed: true },
      stoneId,
      events,
    );
    return { state: next, events, ok: true };
  }
  if (action.kind === 'shop') {
    const price = BALANCE.mega.celadonStonePrice;
    if (state.money < price) {
      return { state, events, ok: false, message: '₽ insuficiente para a vitrine de Celadon.' };
    }
    const next = grantMegaStone({ ...state, money: state.money - price }, stoneId, events);
    return { state: next, events, ok: true };
  }
  return { state, events, ok: false, message: action.detail };
}

export function ownedStoneCount(state: GameState): number {
  return MEGA_STONES.filter((s) => state.megaStones.includes(s.id)).length;
}

// --- Equipe Pronta / configurações de automação ---

export function savePreset(state: GameState, slot: number): GameState {
  if (slot < 0 || slot >= BALANCE.talents.presetsCount) return state;
  const presets = [...state.teamPresets];
  presets[slot] = {
    speciesIds: state.team.map((m) => m.speciesId),
    partnerSpeciesId: state.team[state.partnerIndex]?.speciesId ?? 0,
  };
  return { ...state, teamPresets: presets };
}

export function loadPreset(state: GameState, slot: number): GameState {
  const preset = state.teamPresets[slot];
  if (!preset || state.boss) return state; // fora de chefe, como manda o nó
  const pool = [...state.team, ...state.box];
  const chosen: typeof pool = [];
  for (const speciesId of preset.speciesIds) {
    const index = pool.findIndex((m) => m.speciesId === speciesId);
    if (index >= 0 && chosen.length < state.slotsUnlocked) {
      chosen.push(pool.splice(index, 1)[0]);
    }
  }
  if (chosen.length === 0) return state;
  const partnerIndex = Math.max(
    0,
    chosen.findIndex((m) => m.speciesId === preset.partnerSpeciesId),
  );
  return { ...state, team: chosen, box: pool, partnerIndex };
}
