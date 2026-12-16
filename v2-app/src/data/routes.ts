/**
 * Snapshot de dados de Kanto — jornada de Kanto (27 etapas).
 * GERADO por scripts/generate-kanto-snapshot.mjs em 2026-12-15 a partir do
 * clone de referência do jogo atual (autorizado pelo Thiago); não editar à
 * mão — regenere. Runtime não chama PokéAPI. Tipagem no padrão da Gen I
 * (ex.: Clefairy Normal), como no jogo de referência.
 */

export type StageKind = 'route' | 'gym' | 'elite' | 'champion' | 'bonus';

export interface Stage {
  /** 1-indexado; o HP/recompensa escalam por este índice (config/balance.ts). */
  index: number;
  id: string;
  name: string;
  subtitle: string;
  theme: string;
  kind: StageKind;
  /** Nível exibido dos Pokémon selvagens/chefe desta etapa. */
  level: number;
  /** Pool selvagem (farm/captura). Em ginásio/Liga é o entorno, não o líder. */
  spawnIds: readonly number[];
  leader?: string;
  badge?: string;
  /** Time sequencial do líder/Elite/campeão (batalha com timer). */
  bossTeam?: readonly number[];
  /** Marco leve no mesmo motor de rota (Ponte Nugget, Safari, Silph Co.…). */
  event?: string;
}

export const STAGES: readonly Stage[] = [
  { index: 1, id: 'route-1', name: 'Rota 1', subtitle: 'Trilha de Pallet a Viridian', theme: 'grass', kind: 'route', level: 5, spawnIds: [16, 19] },
  { index: 2, id: 'viridian-forest', name: 'Rota 2 & Floresta de Viridian', subtitle: 'Bosque denso cheio de insetos', theme: 'forest', kind: 'route', level: 7, spawnIds: [10, 11, 13, 14, 25, 12, 15] },
  { index: 3, id: 'pewter-gym', name: 'Ginásio de Pewter', subtitle: 'Líder Brock — Especialista em Pedra', theme: 'gym', kind: 'gym', level: 9, spawnIds: [16, 19, 74], leader: 'Brock', badge: 'Insígnia da Rocha', bossTeam: [74, 95] },
  { index: 4, id: 'mt-moon', name: 'Rota 3 & Mt. Moon', subtitle: 'Encostas e caverna lunar misteriosa', theme: 'cave', kind: 'route', level: 11, spawnIds: [21, 39, 41, 46, 35, 74], event: 'mt-moon' },
  { index: 5, id: 'nugget-bridge', name: 'Rotas 4, 24 & Ponte Nugget', subtitle: 'Caminho dourado ao norte de Cerulean', theme: 'grass', kind: 'route', level: 14, spawnIds: [23, 27, 43, 69, 63, 52], event: 'ponte-nugget' },
  { index: 6, id: 'cerulean-gym', name: 'Ginásio de Cerulean', subtitle: 'Líder Misty — Sereia Molecular', theme: 'water', kind: 'gym', level: 16, spawnIds: [54, 60, 118], leader: 'Misty', badge: 'Insígnia da Cascata', bossTeam: [120, 121] },
  { index: 7, id: 'vermilion-ss-anne', name: 'Rotas 5, 6 & S.S. Anne', subtitle: 'Porto de Vermilion e cruzeiro de luxo', theme: 'city', kind: 'route', level: 18, spawnIds: [56, 58, 37, 66, 96, 100, 54, 17, 20], event: 'ss-anne' },
  { index: 8, id: 'vermilion-gym', name: 'Ginásio de Vermilion', subtitle: 'Líder Lt. Surge — O Relâmpago Americano', theme: 'gym', kind: 'gym', level: 20, spawnIds: [52, 81, 100], leader: 'Lt. Surge', badge: 'Insígnia do Trovão', bossTeam: [100, 25, 26] },
  { index: 9, id: 'lavender-rock-tunnel', name: 'Rotas 9–10, Túnel de Rocha & Torre', subtitle: 'Caverna escura e torre espectral de Lavender', theme: 'tower', kind: 'route', level: 22, spawnIds: [92, 93, 104, 81, 50, 51, 22, 82, 94], event: 'torre-pokemon' },
  { index: 10, id: 'celadon-rocket', name: 'Rotas 7–8 & Esconderijo Rocket', subtitle: 'Subsolo secreto do Cassino de Celadon', theme: 'city', kind: 'route', level: 24, spawnIds: [133, 137, 109, 88, 53, 24, 28, 38, 132], event: 'esconderijo-rocket' },
  { index: 11, id: 'celadon-gym', name: 'Ginásio de Celadon', subtitle: 'Líder Erika — Princesa da Natureza', theme: 'forest', kind: 'gym', level: 26, spawnIds: [43, 48, 69], leader: 'Erika', badge: 'Insígnia do Arco-Íris', bossTeam: [71, 114, 45] },
  { index: 12, id: 'fuchsia-safari', name: 'Rotas 12–15 & Zona do Safari', subtitle: 'Reserva ecológica repleta de espécies raras', theme: 'forest', kind: 'route', level: 28, spawnIds: [29, 30, 32, 33, 48, 49, 102, 111, 113, 123, 127, 128, 115, 147, 84, 85, 83, 108], event: 'zona-safari' },
  { index: 13, id: 'fuchsia-gym', name: 'Ginásio de Fuchsia', subtitle: 'Líder Koga — O Mestre Ninja Venenoso', theme: 'gym', kind: 'gym', level: 30, spawnIds: [48, 84, 102], leader: 'Koga', badge: 'Insígnia da Alma', bossTeam: [109, 89, 110] },
  { index: 14, id: 'saffron-silph', name: 'Saffron City & Silph Co.', subtitle: 'Metrópole tecnológica e Dojo de Luta', theme: 'city', kind: 'route', level: 32, spawnIds: [64, 67, 68, 106, 107, 122, 44, 70, 47, 57, 97, 105], event: 'silph-co' },
  { index: 15, id: 'saffron-gym', name: 'Ginásio de Saffron', subtitle: 'Líder Sabrina — Mestra dos Poderes Psíquicos', theme: 'gym', kind: 'gym', level: 35, spawnIds: [63, 66, 96], leader: 'Sabrina', badge: 'Insígnia do Pântano', bossTeam: [64, 122, 49, 65] },
  { index: 16, id: 'sea-routes-seafoam', name: 'Rotas Marítimas 19–21 & Seafoam', subtitle: 'Águas abertas e cavernas glaciais de Kanto', theme: 'water', kind: 'route', level: 37, spawnIds: [72, 73, 116, 117, 118, 119, 90, 91, 86, 87, 131, 79, 80, 98, 99, 60, 61, 62, 55, 129, 130, 124] },
  { index: 17, id: 'cinnabar-mansion', name: 'Mansão Pokémon (Cinnabar)', subtitle: 'Ruínas antigas e laboratório de fósseis', theme: 'cave', kind: 'route', level: 39, spawnIds: [77, 78, 126, 125, 138, 139, 140, 141, 142, 143, 134, 135, 136, 103, 36, 40], event: 'mansao-pokemon' },
  { index: 18, id: 'cinnabar-gym', name: 'Ginásio de Cinnabar', subtitle: 'Líder Blaine — O Quiz Vulcânico', theme: 'gym', kind: 'gym', level: 41, spawnIds: [58, 77, 109], leader: 'Blaine', badge: 'Insígnia do Vulcão', bossTeam: [58, 77, 78, 59] },
  { index: 19, id: 'viridian-gym', name: 'Ginásio de Viridian', subtitle: 'Líder Giovanni — Chefe da Equipe Rocket', theme: 'gym', kind: 'gym', level: 43, spawnIds: [23, 50, 111], leader: 'Giovanni', badge: 'Insígnia da Terra', bossTeam: [111, 51, 31, 34, 112] },
  { index: 20, id: 'victory-road', name: 'Rota 23 & Victory Road', subtitle: 'O desafio final antes do Planalto Índigo', theme: 'cave', kind: 'route', level: 45, spawnIds: [75, 76, 42, 95, 148, 149] },
  { index: 21, id: 'elite-four-lorelei', name: 'Elite Four — Lorelei', subtitle: 'Mestra do Gelo do Planalto Índigo', theme: 'elite-four', kind: 'elite', level: 47, spawnIds: [42, 75, 95, 148], leader: 'Lorelei', bossTeam: [87, 91, 80, 124, 131] },
  { index: 22, id: 'elite-four-bruno', name: 'Elite Four — Bruno', subtitle: 'Mestre Lutador do Planalto Índigo', theme: 'elite-four', kind: 'elite', level: 49, spawnIds: [42, 75, 95, 148], leader: 'Bruno', bossTeam: [95, 107, 106, 68] },
  { index: 23, id: 'elite-four-agatha', name: 'Elite Four — Agatha', subtitle: 'Mestra Fantasma do Planalto Índigo', theme: 'elite-four', kind: 'elite', level: 51, spawnIds: [42, 75, 95, 148], leader: 'Agatha', bossTeam: [94, 42, 24, 94] },
  { index: 24, id: 'elite-four-lance', name: 'Elite Four — Lance', subtitle: 'Domador de Dragões do Planalto Índigo', theme: 'elite-four', kind: 'elite', level: 53, spawnIds: [42, 75, 95, 148], leader: 'Lance', bossTeam: [130, 148, 142, 149] },
  { index: 25, id: 'champion-blue', name: 'Campeão Blue', subtitle: 'Batalha pelo Título de Mestre Pokémon!', theme: 'elite-four', kind: 'champion', level: 56, spawnIds: [42, 75, 95, 148], leader: 'Campeão Blue', bossTeam: [18, 65, 112, 59, 130, 6] },
  { index: 26, id: 'legendary-birds', name: 'Santuário das Aves Lendárias', subtitle: 'Usina Elétrica • Seafoam Profunda • Monte Ember', theme: 'cave', kind: 'bonus', level: 58, spawnIds: [144, 145, 146] },
  { index: 27, id: 'cerulean-cave', name: 'Caverna de Cerulean', subtitle: 'O abismo secreto de Mewtwo & Mew', theme: 'cave', kind: 'bonus', level: 60, spawnIds: [150, 151, 149] },
];

export const TOTAL_STAGES = STAGES.length;
export const GYM_STAGES = STAGES.filter((s) => s.kind === 'gym');
export const CHAMPION_STAGE = STAGES.find((s) => s.kind === 'champion')!;

export function stageByIndex(index: number): Stage {
  return STAGES[Math.min(Math.max(1, index), STAGES.length) - 1];
}

