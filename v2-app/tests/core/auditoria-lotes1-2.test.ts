import { describe, expect, it } from 'vitest';
import { BALANCE, rouletteBatchCost } from '../../src/config/balance';
import {
  chooseStarter, clickAttack, fleeBoss, newGame, startStoneChallenge, throwBall, tick,
} from '../../src/core/engine';
import { priceOf, rouletteCostStage, spinRoulette, useItem } from '../../src/core/economy';
import { stoneAction } from '../../src/core/progression';
import { seededRng } from '../../src/core/rng';
import type { GameState } from '../../src/core/types';

function base(): GameState {
  return chooseStarter(newGame(0), 4, seededRng(42), 0);
}
const weakEnemy = (s: GameState): GameState => ({
  ...s, enemy: { ...s.enemy, hp: 0.01, shiny: false },
});

describe('auditoria Lote 1 — bugs graves', () => {
  it('captura automática nunca gasta Master Ball (fallback ou selecionada)', () => {
    for (const selectedBall of ['poke-ball', 'master-ball'] as const) {
      const s = weakEnemy({
        ...base(), selectedBall,
        inventory: { 'poke-ball': 0, 'great-ball': 0, 'ultra-ball': 0, 'master-ball': 1 },
      });
      const { state, events } = clickAttack(s, seededRng(3), 1000);
      expect(state.inventory['master-ball']).toBe(1);
      expect(events.some((e) => e.type === 'captureSkipped' && e.masterOnly)).toBe(true);
    }
    // Manual com Master selecionada de propósito: usa (captura garantida).
    const manual = throwBall(
      { ...base(), selectedBall: 'master-ball', inventory: { 'master-ball': 1 } },
      seededRng(3), 1000,
    );
    expect(manual.state.inventory['master-ball']).toBe(0);
    // Manual sem selecionar a Master: não arremessa nada.
    const shy = throwBall(
      { ...base(), selectedBall: 'poke-ball', inventory: { 'poke-ball': 0, 'master-ball': 1 } },
      seededRng(3), 1000,
    );
    expect(shy.state.inventory['master-ball']).toBe(1);
  });

  it('Metal Coat evolui Onix→Steelix e Scyther→Scizor', () => {
    for (const [from, to] of [[95, 208], [123, 212]] as const) {
      const s: GameState = {
        ...base(),
        team: [{ speciesId: from, level: 30, xp: 0, shiny: false }],
        partnerIndex: 0,
        inventory: { 'metal-coat': 1 },
      };
      const result = useItem(s, 'metal-coat', seededRng(1), 0, 0);
      expect(result.ok).toBe(true);
      expect(result.state.team[0].speciesId).toBe(to);
      expect(result.state.dexCaught).toContain(to);
      expect(result.state.inventory['metal-coat']).toBe(0);
    }
  });

  it('desafio de Mega Stone exige etapa liberada nesta jornada (pós-Rebirth)', () => {
    const s: GameState = {
      ...base(), stage: 1, maxStageUnlocked: 1,
      badges: ['a', 'b', 'c', 'd', 'e', 'f'], // insígnias permanentes
    };
    const refused = startStoneChallenge(s, 'alakazite', seededRng(1), 0); // etapa 14
    expect(refused.state).toBe(s);
    expect(stoneAction(s, 'alakazite').label).toContain('nesta jornada');
  });

  it('evento Mega volta à etapa de origem ao fugir/vencer (não prende)', () => {
    const s: GameState = {
      ...base(), stage: 4, maxStageUnlocked: 4, stageKos: 37,
      badges: ['Insígnia da Rocha'],
      team: [{ speciesId: 4, level: 50, xp: 0, shiny: false }],
    };
    const started = startStoneChallenge(s, 'beedrillite', seededRng(1), 0).state;
    expect(started.boss?.kind).toBe('event');
    expect(started.stage).toBe(2); // Floresta durante o evento
    const fled = fleeBoss(started, seededRng(1), 0);
    expect(fled.stage).toBe(4);
    expect(fled.stageKos).toBe(37);
    // Vitória: derruba a fila inteira clicando.
    let cur = started;
    for (let i = 0; i < 30 && cur.boss; i++) {
      cur = clickAttack(
        { ...cur, enemy: { ...cur.enemy, hp: 0.01 } }, seededRng(i + 1), 1000 + i,
      ).state;
    }
    expect(cur.boss).toBeNull();
    expect(cur.stage).toBe(4);
    expect(cur.megaStones).toContain('beedrillite');
  });

  it('roleta paga na Rota 1 não é farm: custo pela progressão, EV < custo', () => {
    const veteran: GameState = {
      ...base(), stage: 1, maxStageUnlocked: 1, money: 100_000_000,
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], leagueWins: 1,
      roulette: { freeReadyAt: Number.MAX_SAFE_INTEGER, extrasToday: 0, extrasDay: '' },
      inventory: {},
    };
    expect(rouletteCostStage(veteran)).toBe(25);
    const result = spinRoulette(veteran, 100, seededRng(99), 0);
    expect(result.ok).toBe(true);
    expect(result.cost).toBe(rouletteBatchCost(100, 0, 25));
    // Valor de loja dos itens ganhos + ₽ de prêmio << custo do lote.
    const inv = result.state.inventory;
    const itemValue =
      (inv['great-ball'] ?? 0) * BALANCE.balls['great-ball'].price +
      (inv['rare-candy'] ?? 0) * BALANCE.items['rare-candy'] +
      (inv.egg ?? 0) * BALANCE.items.egg +
      (inv['x-attack'] ?? 0) * priceOf(veteran, 'x-attack');
    const moneyGained = result.state.money - (veteran.money - result.cost);
    expect(itemValue + moneyGained).toBeLessThan(result.cost);
  });

  it('sem shiny falso antes do inicial', () => {
    const fresh = newGame(0);
    expect(fresh.started).toBe(false);
    expect(fresh.enemy.shiny).toBe(false);
    expect(fresh.dexSeen).toEqual([]);
  });

  it('derrota por tempo emite bossLost (UI mostra diálogo com dica)', () => {
    const s = base();
    const bossState: GameState = {
      ...s, stage: 3, maxStageUnlocked: 3,
      boss: {
        stageIndex: 3, kind: 'gym', queue: [], queueHp: [],
        timerMs: 50, timerTotalMs: 30000, partnerHp: 999, partnerMaxHp: 999,
      },
      enemy: { speciesId: 74, hp: 9999, maxHp: 9999, shiny: false, level: 9, boss: true },
    };
    const { state, events } = tick(bossState, 100, seededRng(1), 1000);
    expect(state.boss).toBeNull();
    expect(events.some((e) => e.type === 'bossLost' && e.reason === 'timer')).toBe(true);
  });
});
