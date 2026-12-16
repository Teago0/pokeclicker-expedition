import { BALANCE } from '../config/balance';
import { STAGES, stageByIndex } from '../data/routes';
import type { GameEvent, GameState } from './types';

export interface Goal {
  id: string;
  text: string;
  current: number;
  target: number;
  reward: number;
}

/**
 * Próxima Meta: UM objetivo por vez, sempre visível na caixa de diálogo.
 * Cadeia autoral nos primeiros marcos (com recompensa pequena ao cumprir);
 * depois dinâmica: próximo chefe, Liga, Pokédex. Nunca duas metas competindo.
 */
interface AuthoredGoal {
  id: string;
  text: string;
  reward: number;
  progress: (s: GameState) => { current: number; target: number };
}

const AUTHORED: AuthoredGoal[] = [
  { id: 'first-ko', text: 'Derrote seu primeiro Pokémon selvagem!', reward: 30, progress: (s) => ({ current: Math.min(1, s.totalKos), target: 1 }) },
  { id: 'first-capture', text: 'Capture um Pokémon para desbloquear o dano automático do time', reward: 50, progress: (s) => ({ current: Math.min(1, s.totalCaptures), target: 1 }) },
  { id: 'clear-route-1', text: `Limpe a Rota 1 derrotando ${BALANCE.enemy.kosToAdvance} Pokémon`, reward: 80, progress: (s) => ({ current: s.clearedStages.includes(1) ? BALANCE.enemy.kosToAdvance : s.stage === 1 ? s.stageKos : BALANCE.enemy.kosToAdvance, target: BALANCE.enemy.kosToAdvance }) },
  { id: 'first-upgrade', text: 'Compre um upgrade de clique na loja', reward: 100, progress: (s) => ({ current: Math.min(1, s.clickUpgradeLevel), target: 1 }) },
  { id: 'badge-1', text: 'Vença Brock no Ginásio de Pewter', reward: 300, progress: (s) => ({ current: Math.min(1, s.badges.length), target: 1 }) },
  { id: 'dex-10', text: 'Registre 10 espécies capturadas na Pokédex', reward: 400, progress: (s) => ({ current: Math.min(10, s.dexCaught.length), target: 10 }) },
  { id: 'team-4', text: 'Monte um time com 4 Pokémon', reward: 600, progress: (s) => ({ current: Math.min(4, s.team.length), target: 4 }) },
  { id: 'badge-4', text: 'Conquiste 4 insígnias', reward: 1_500, progress: (s) => ({ current: Math.min(4, s.badges.length), target: 4 }) },
  { id: 'evolve-partner', text: 'Evolua seu parceiro (nível 16)', reward: 1_000, progress: (s) => ({ current: Math.min(16, s.team[s.partnerIndex]?.level ?? 1), target: 16 }) },
  { id: 'badge-8', text: 'Conquiste as 8 insígnias de Kanto', reward: 8_000, progress: (s) => ({ current: Math.min(8, s.badges.length), target: 8 }) },
];

export function currentGoal(state: GameState): Goal {
  for (const goal of AUTHORED) {
    if (state.claimedGoals.includes(goal.id)) continue;
    const { current, target } = goal.progress(state);
    return { id: goal.id, text: goal.text, current, target, reward: goal.reward };
  }
  if (state.leagueWins === 0) {
    const nextBoss = STAGES.find(
      (s) => s.index >= state.stage && s.kind !== 'route' && s.kind !== 'bonus' && !state.clearedStages.includes(s.index),
    );
    if (nextBoss?.kind === 'gym') {
      return {
        id: `gym-${nextBoss.index}`,
        text: `Enfrente ${nextBoss.leader} pelo emblema: ${nextBoss.badge}`,
        current: state.badges.length,
        target: 8,
        reward: 0,
      };
    }
    return {
      id: 'league',
      text: 'Atravesse a Victory Road e vença a Liga Pokémon!',
      current: state.badges.length,
      target: 8,
      reward: 0,
    };
  }
  const stage = stageByIndex(state.stage);
  if (state.dexCaught.length < 151) {
    return {
      id: 'dex-complete',
      text: `Complete a Pokédex de Kanto (${stage.name} é um bom lugar para caçar)`,
      current: state.dexCaught.length,
      target: 151,
      reward: 0,
    };
  }
  return { id: 'master', text: 'Você é um Mestre Pokémon de Kanto! Caçe shinies e revanches.', current: 151, target: 151, reward: 0 };
}

/** Concede recompensas das metas autorais cumpridas. Chamado após ações do core. */
export function checkGoals(state: GameState, events: GameEvent[]): GameState {
  let next = state;
  for (const goal of AUTHORED) {
    if (next.claimedGoals.includes(goal.id)) continue;
    const { current, target } = goal.progress(next);
    if (current < target) break; // cadeia em ordem: só a próxima conta
    next = {
      ...next,
      claimedGoals: [...next.claimedGoals, goal.id],
      money: next.money + goal.reward,
      runLifetimeMoney: next.runLifetimeMoney + goal.reward,
    };
    events.push({ type: 'goalCompleted', text: goal.text, reward: goal.reward });
  }
  return next;
}
