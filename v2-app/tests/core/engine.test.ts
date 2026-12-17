import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import {
  chooseStarter,
  clickAttack,
  fleeBoss,
  newGame,
  startBoss,
  teamAutoDamageUnlocked,
  teamDps,
  throwBall,
  tick,
  travelToStage,
} from '../../src/core/engine';
import { applyOffline, offlineProgress } from '../../src/core/offline';
import { applyPrestige, prestigeAvailable } from '../../src/core/prestige';
import { seededRng } from '../../src/core/rng';
import type { GameState } from '../../src/core/types';

function startedGame(): GameState {
  return chooseStarter(newGame(0), 4, seededRng(42), 0);
}

function clickUntil(state: GameState, predicate: (s: GameState) => boolean, max = 5000): GameState {
  const rng = seededRng(1234);
  let current = state;
  for (let i = 0; i < max && !predicate(current); i++) {
    current = clickAttack(current, rng, i * 400).state;
  }
  return current;
}

describe('motor (core puro)', () => {
  it('escolha do inicial registra Pokédex e monta o time', () => {
    const state = startedGame();
    expect(state.started).toBe(true);
    expect(state.team).toHaveLength(1);
    expect(state.dexCaught).toContain(4);
    expect(state.inventory['poke-ball']).toBe(BALANCE.capture.startingBalls);
  });

  it('cliques derrotam, pagam ₽, dão XP e emitem eventos', () => {
    const state = clickUntil(startedGame(), (s) => s.totalKos >= 1);
    expect(state.totalKos).toBeGreaterThanOrEqual(1);
    expect(state.money).toBeGreaterThan(0);
  });

  it('sem autoclicker inicial: parceiro sozinho não dá dano automático', () => {
    const state = startedGame();
    expect(teamAutoDamageUnlocked(state)).toBe(false);
    expect(teamDps(state, 0)).toBe(0);
    const { state: after } = tick(state, 60_000, seededRng(1), 60_000);
    expect(after.enemy.hp).toBe(state.enemy.hp);
    expect(after.totalKos).toBe(0);
    expect(offlineProgress({ ...state, lastSeenAt: 0 }, 8 * 3600 * 1000).kills).toBe(0);
  });

  it('primeira captura desbloqueia o dano automático do time', () => {
    const state = { ...startedGame(), totalCaptures: 1 };
    expect(teamAutoDamageUnlocked(state)).toBe(true);
    expect(teamDps(state, 0)).toBeGreaterThan(0);
    const { state: after } = tick(state, 100, seededRng(1), 100);
    expect(after.enemy.hp).toBeLessThan(state.enemy.hp);
  });

  it('captura com bola escolhida consome a bola e registra visto/capturado', () => {
    // Master Ball garante no lançamento MANUAL selecionado (auditoria
    // 16/12: automática nunca gasta Master) — isola consumo/registro do RNG.
    const base = startedGame();
    const state = {
      ...base,
      selectedBall: 'master-ball' as const,
      inventory: { ...base.inventory, 'master-ball': 3 },
    };
    const after = throwBall(state, seededRng(7), 0).state;
    expect(after.totalCaptures).toBeGreaterThanOrEqual(1);
    expect(after.inventory['master-ball']).toBeLessThan(3);
    expect(after.dexCaught.length).toBeGreaterThanOrEqual(2);
    expect(after.team.length + after.box.length).toBeGreaterThanOrEqual(2);
  });

  it('sem bola não há tentativa de captura (e nada quebra)', () => {
    const base = startedGame();
    const state = { ...base, inventory: { 'poke-ball': 0 } };
    const after = clickUntil(state, (s) => s.totalKos >= 3);
    expect(after.totalCaptures).toBe(0);
  });

  it('limpar a rota desbloqueia e avança; para antes do ginásio', () => {
    const afterRoute1 = clickUntil(startedGame(), (s) => s.stage >= 2);
    expect(afterRoute1.clearedStages).toContain(1);
    expect(afterRoute1.maxStageUnlocked).toBeGreaterThanOrEqual(2);
    // Rota 2 limpa → desbloqueia Pewter (etapa 3) mas NÃO entra sozinho no ginásio.
    const afterRoute2 = clickUntil(afterRoute1, (s) => s.clearedStages.includes(2), 20000);
    expect(afterRoute2.maxStageUnlocked).toBeGreaterThanOrEqual(3);
    expect(afterRoute2.stage).toBe(2);
    expect(afterRoute2.boss).toBeNull();
  });

  it('ginásio: timer é a pressão; vencer dá insígnia, prêmio e ovo', () => {
    const base = startedGame();
    const strong: GameState = {
      ...base,
      stage: 3,
      maxStageUnlocked: 3,
      clickUpgradeLevel: 30,
      team: [{ speciesId: 9, level: 30, xp: 0, shiny: false }],
    };
    const { state: inBoss, events } = startBoss(strong, seededRng(5), 0);
    expect(events.some((e) => e.type === 'bossStarted')).toBe(true);
    expect(inBoss.boss?.timerMs).toBe(BALANCE.enemy.gymTimerSeconds * 1000);
    expect(inBoss.enemy.boss).toBe(true);
    const after = clickUntil(inBoss, (s) => s.boss === null && s.badges.length > 0);
    expect(after.badges).toContain('Insígnia da Rocha');
    expect(after.runBadges).toBe(1);
    expect(after.inventory.egg ?? 0).toBeGreaterThanOrEqual(1);
    expect(after.maxStageUnlocked).toBeGreaterThanOrEqual(4);
  });

  it('ginásio: timer estourado perde sem punição e volta ao selvagem', () => {
    const base = startedGame();
    const weak: GameState = { ...base, stage: 3, maxStageUnlocked: 3 };
    const { state: inBoss } = startBoss(weak, seededRng(5), 0);
    // Time fraco não mata o Onix: 31s de tick estouram o timer de 30s.
    let current = inBoss;
    const rng = seededRng(9);
    for (let t = 0; t < 400 && current.boss; t++) {
      current = tick(current, 100, rng, t * 100).state;
    }
    expect(current.boss).toBeNull();
    expect(current.badges).toHaveLength(0);
    expect(current.enemy.boss).toBe(false);
  });

  it('fugir do chefe e viajar entre etapas desbloqueadas', () => {
    const base = { ...startedGame(), stage: 3, maxStageUnlocked: 5 };
    const { state: inBoss } = startBoss(base, seededRng(5), 0);
    const fled = fleeBoss(inBoss, seededRng(5), 0);
    expect(fled.boss).toBeNull();
    const traveled = travelToStage(fled, 1, seededRng(5), 0);
    expect(traveled.stage).toBe(1);
    const blocked = travelToStage(traveled, 20, seededRng(5), 0);
    expect(blocked.stage).toBe(1);
  });

  it('evolução por nível acontece ao subir de nível', () => {
    const base = startedGame();
    const almost: GameState = {
      ...base,
      team: [{ speciesId: 4, level: 15, xp: 0, shiny: false }],
      clickUpgradeLevel: 40,
    };
    const after = clickUntil(almost, (s) => s.team[0].speciesId === 5, 20000);
    expect(after.team[0].speciesId).toBe(5);
    expect(after.dexCaught).toContain(5);
  });

  it('offline respeita teto/eficiência, captura com teto e não avança etapa', () => {
    const state = { ...startedGame(), totalCaptures: 1, lastSeenAt: 0 };
    const report = offlineProgress(state, 100 * 3600 * 1000);
    expect(report.seconds).toBe(8 * 3600);
    expect(report.kills).toBeGreaterThan(0);
    const { state: after, report: applied } = applyOffline(state, report, seededRng(3), 1000);
    expect(after.stage).toBe(state.stage);
    expect(after.money).toBeGreaterThan(state.money);
    expect(applied.captures.length).toBeLessThanOrEqual(BALANCE.offline.maxCaptures);
  });

  it('Rebirth é pós-campanha: bloqueado até vencer a Liga, coleção sagrada', () => {
    const early = startedGame();
    expect(prestigeAvailable(early)).toBe(false);
    const eightBadges: GameState = {
      ...early,
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      runLifetimeMoney: 2_000_000,
    };
    expect(prestigeAvailable(eightBadges)).toBe(false);
    const champion: GameState = { ...eightBadges, leagueWins: 1, runLeagueWon: true, money: 9999 };
    expect(prestigeAvailable(champion)).toBe(true);
    const reborn = applyPrestige(champion, 1000).state;
    expect(reborn.dexCaught).toEqual(champion.dexCaught);
    expect(reborn.badges).toHaveLength(8);
    expect(reborn.leagueWins).toBe(1);
    expect(reborn.money).toBe(0);
    expect(reborn.runBadges).toBe(0);
    expect(reborn.masterPoints).toBeGreaterThanOrEqual(20);
    expect(reborn.masterPoints).toBeLessThanOrEqual(28);
  });
});
