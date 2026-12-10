import { KANTO_ROUTES } from '../data/kantoCampaign';
import { getPokemonById } from '../data/kantoPokedex';
import { RESEARCH_PROJECTS } from '../data/shopAndSkills';
import { EXPEDITION_MISSIONS } from '../data/systemsData';
import type { GameState } from '../types/game';
import { calculateRebirthPoints, canRebirth } from './gameMath';

export interface NextGoal {
  kind:
    | 'egg'
    | 'quest'
    | 'expedition'
    | 'research'
    | 'route'
    | 'species'
    | 'gym'
    | 'rebirth'
    | 'achievement'
    | 'complete';
  title: string;
  detail: string;
  progress?: number;
  target?: number;
}

/** Torre de Batalha: desbloqueia ao vencer Misty (Ginásio de Cerulean). */
export function isBattleTowerUnlocked(state: Pick<GameState, 'badges'>): boolean {
  return state.badges.includes('cerulean-gym');
}

const ACHIEVEMENT_GOALS: Array<{
  id: string;
  label: string;
  target: number;
  value: (s: GameState, uniqueCaught: number) => number;
}> = [
  { id: 'clicks-100', label: '100 cliques na arena', target: 100, value: (s) => s.stats.totalClicks },
  { id: 'clicks-1000', label: '1.000 cliques na arena', target: 1000, value: (s) => s.stats.totalClicks },
  { id: 'clicks-10000', label: '10.000 cliques na arena', target: 10000, value: (s) => s.stats.totalClicks },
  { id: 'kills-100', label: '100 Pokémon derrotados', target: 100, value: (s) => s.stats.totalKills },
  { id: 'kills-1000', label: '1.000 Pokémon derrotados', target: 1000, value: (s) => s.stats.totalKills },
  { id: 'catch-10', label: '10 espécies capturadas', target: 10, value: (_s, u) => u },
  { id: 'catch-50', label: '50 espécies capturadas', target: 50, value: (_s, u) => u },
  { id: 'catch-100', label: '100 espécies capturadas', target: 100, value: (_s, u) => u },
  { id: 'catch-151', label: '151 espécies capturadas', target: 151, value: (_s, u) => u },
  { id: 'catch-251', label: '251 espécies capturadas', target: 251, value: (_s, u) => u },
  { id: 'catch-386', label: '386 espécies capturadas', target: 386, value: (_s, u) => u },
  { id: 'shiny-1', label: 'primeiro Pokémon Shiny', target: 1, value: (s) => s.stats.totalShiniesCaught },
  { id: 'shiny-5', label: '5 Pokémon Shiny', target: 5, value: (s) => s.stats.totalShiniesCaught },
  { id: 'eggs-5', label: '5 Ovos chocados', target: 5, value: (s) => s.stats.totalEggsHatched },
];

/**
 * Próxima Meta derivada do estado atual — sem campo novo no save.
 * Prioridade: recompensa pronta > rota atual > ginásio > Rebirth > conquista.
 */
export function getNextGoal(state: GameState, now: number = Date.now()): NextGoal {
  const readyEgg = state.incubatingEggs.find((e) => e.progress >= e.requiredKills);
  if (readyEgg) {
    return {
      kind: 'egg',
      title: `${readyEgg.name} pronto para chocar`,
      detail: 'Abra a aba Ovos e choque o ovo para revelar o Pokémon.',
      progress: readyEgg.requiredKills,
      target: readyEgg.requiredKills,
    };
  }

  const doneQuest = state.activeQuests.find((q) => q.progress >= q.target);
  if (doneQuest) {
    return {
      kind: 'quest',
      title: `Missão completa: ${doneQuest.title}`,
      detail: `Resgate +${doneQuest.rewardQp} QP na aba Missões.`,
      progress: doneQuest.target,
      target: doneQuest.target,
    };
  }

  const readyExpedition = state.activeExpeditions.find((e) => e.endsAt <= now);
  if (readyExpedition) {
    const mission = EXPEDITION_MISSIONS.find((m) => m.id === readyExpedition.missionId);
    return {
      kind: 'expedition',
      title: `Expedição concluída${mission ? `: ${mission.name}` : ''}`,
      detail: mission ? `Recompensa: ${mission.rewardText}.` : 'Colete a recompensa da expedição.',
    };
  }

  if (state.activeResearch) {
    const research = RESEARCH_PROJECTS.find((r) => r.id === state.activeResearch?.id);
    if (research && state.activeResearch.progress >= research.target * 0.8) {
      const remaining = Math.max(0, research.target - state.activeResearch.progress);
      return {
        kind: 'research',
        title: `Pesquisa quase pronta: ${research.name}`,
        detail:
          remaining === 0
            ? `Concluída — recompensa: ${research.rewardText}.`
            : `Faltam ${remaining} ${research.goalType === 'kills' ? 'abates' : 'capturas'} para ${research.rewardText}.`,
        progress: Math.min(state.activeResearch.progress, research.target),
        target: research.target,
      };
    }
  }

  const currentRoute = KANTO_ROUTES[state.currentRouteIndex];
  const nextRoute = KANTO_ROUTES[state.currentRouteIndex + 1];
  if (currentRoute && nextRoute && !currentRoute.isGym) {
    const kills = state.routeKills[currentRoute.id] || 0;
    const required = currentRoute.requiredKillsToUnlockNext;
    if (state.unlockedRouteIndex <= state.currentRouteIndex && kills < required) {
      return {
        kind: 'route',
        title: `Desbloquear ${nextRoute.name}`,
        detail: `Derrote mais ${required - kills} Pokémon em ${currentRoute.name}.`,
        progress: kills,
        target: required,
      };
    }
  }

  if (currentRoute && !currentRoute.isGym) {
    const missingIds = [...new Set(currentRoute.spawns.map((s) => s.pokemonId))].filter(
      (id) => !(state.capturedSpecies[id] > 0)
    );
    if (missingIds.length > 0) {
      const names = missingIds.slice(0, 3).map((id) => getPokemonById(id).name);
      return {
        kind: 'species',
        title: `Completar ${currentRoute.name}`,
        detail: `Falta capturar: ${names.join(', ')}${missingIds.length > 3 ? ` e mais ${missingIds.length - 3}` : ''}.`,
        progress: new Set(currentRoute.spawns.map((s) => s.pokemonId)).size - missingIds.length,
        target: new Set(currentRoute.spawns.map((s) => s.pokemonId)).size,
      };
    }
  }

  const nextGym = KANTO_ROUTES.find(
    (r) => r.isGym && !r.isEliteFour && !state.badges.includes(r.id)
  );
  if (nextGym) {
    return {
      kind: 'gym',
      title: `Próximo ginásio: ${nextGym.name}`,
      detail: `Vença ${nextGym.gymLeader || 'o líder'}${nextGym.badgeName ? ` e conquiste a ${nextGym.badgeName}` : ''}.`,
    };
  }

  if (canRebirth(state)) {
    return {
      kind: 'rebirth',
      title: 'Rebirth disponível',
      detail: `Renascer agora rende cerca de +${calculateRebirthPoints(state)} PM para a Constelação.`,
    };
  }

  const uniqueCaught = Object.keys(state.capturedSpecies).filter(
    (id) => state.capturedSpecies[Number(id)] > 0
  ).length;
  const candidates = ACHIEVEMENT_GOALS.filter((g) => !state.achievements.includes(g.id))
    .map((g) => ({ ...g, current: g.value(state, uniqueCaught) }))
    .filter((g) => g.current < g.target)
    .sort((a, b) => b.current / b.target - a.current / a.target);
  if (candidates.length > 0) {
    const goal = candidates[0];
    return {
      kind: 'achievement',
      title: `Próxima conquista: ${goal.label}`,
      detail: `${goal.current}/${goal.target} — faltam ${goal.target - goal.current}.`,
      progress: goal.current,
      target: goal.target,
    };
  }

  return {
    kind: 'complete',
    title: 'Expedição completa!',
    detail: 'Você conquistou as três regiões. Continue caçando shinies e subindo a Torre.',
  };
}
