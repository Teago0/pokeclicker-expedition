import { prestigeGain } from '../config/balance';
import { newGame, spawnEnemy } from './engine';
import type { GameEvent, GameState, MemberState } from './types';

/**
 * Rebirth = prestígio OPCIONAL PÓS-CAMPANHA (decisão do Thiago, 15/12/2026).
 * Só abre após vencer a Liga NESTA run — nunca é ferramenta para passar
 * de ginásio, e não dá para farmar PM repetindo o botão sem rejogar.
 * Coleção é sagrada: Pokédex, shinies, insígnias (registro), Mega Stones,
 * Key Stone, PM e talentos nunca resetam. Reseta ₽, rota, níveis e itens.
 */
export function prestigeAvailable(state: GameState): boolean {
  return state.runLeagueWon;
}

export function prestigeReward(state: GameState): number {
  return prestigeGain(state.runLifetimeMoney, state.runBadges);
}

export function applyPrestige(
  state: GameState,
  now: number,
): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  if (!prestigeAvailable(state)) return { state, events };
  const pmGained = prestigeReward(state);
  const fresh = newGame(now);
  const starterSpecies = state.starterId || state.team[state.partnerIndex]?.speciesId || 4;
  const resetMember = (m: MemberState): MemberState => ({
    speciesId: m.speciesId,
    level: 5,
    xp: 0,
    shiny: m.shiny,
    nickname: m.nickname,
  });
  const everyone = [...state.team, ...state.box].map(resetMember);
  const starterIndex = everyone.findIndex((m) => m.speciesId === starterSpecies);
  const starter =
    starterIndex >= 0
      ? everyone.splice(starterIndex, 1)[0]
      : {
          speciesId: starterSpecies,
          level: 5,
          xp: 0,
          shiny: state.dexShiny.includes(starterSpecies),
        };
  const team = [starter, ...everyone.slice(0, 1)];
  const box = everyone.slice(1);
  const reborn: GameState = {
    ...fresh,
    started: true,
    starterId: starterSpecies,
    team,
    box,
    partnerIndex: 0,
    slotsUnlocked: 2,
    masterPoints: state.masterPoints + pmGained,
    dexSeen: state.dexSeen,
    dexCaught: state.dexCaught,
    dexShiny: state.dexShiny,
    badges: state.badges,
    leagueWins: state.leagueWins,
    keyStone: state.keyStone,
    megaStones: state.megaStones,
    selectedMegaStone: state.selectedMegaStone,
    fujiClaimed: state.fujiClaimed,
    celadonFreeStoneClaimed: state.celadonFreeStoneClaimed,
    blueRematchWon: state.blueRematchWon,
    mewtwoLeaguePartnerWon: state.mewtwoLeaguePartnerWon,
    seenMegaAnimation: state.seenMegaAnimation,
    seenRebirthAnimation: state.seenRebirthAnimation,
    talents: state.talents,
    activeKeystone: state.activeKeystone,
    legacyClaimed: state.legacyClaimed,
    legacyTitle: state.legacyTitle,
    totalKos: state.totalKos,
    totalCaptures: state.totalCaptures,
    totalClicks: state.totalClicks,
    claimedGoals: state.claimedGoals,
    offlineFocus: state.offlineFocus,
    teamPresets: state.teamPresets,
    pilotoEnabled: state.pilotoEnabled,
    martTarget: state.martTarget,
    martSpendCap: state.martSpendCap,
    autoCaptureBall: state.autoCaptureBall,
    autoCaptureSpendCap: state.autoCaptureSpendCap,
    betweenRuns: true,
    runNumber: state.runNumber + 1,
    runLeagueWon: false,
    runSpeciesCaught: [starterSpecies],
    lastSeenAt: now,
  };
  events.push({ type: 'rebirth', pmGained, runNumber: reborn.runNumber });
  // RNG neutro: zero garantia shiny no 1º encontro pós-Rebirth.
  return { state: spawnEnemy(reborn, { next: () => 0.5 }, now), events };
}
