import { describe, expect, it } from 'vitest';
import { BALANCE, clickUpgradeCost, rouletteBatchCost } from '../../src/config/balance';
import {
  buyClickUpgrade,
  buyImprovement,
  buyItem,
  buySlot,
  claimLegacy,
  priceOf,
  rouletteFreeReady,
  spinRoulette,
  useItem as applyItem,
} from '../../src/core/economy';
import { chooseStarter, newGame } from '../../src/core/engine';
import { seededRng } from '../../src/core/rng';
import type { GameState } from '../../src/core/types';

function richGame(money = 1_000_000): GameState {
  return { ...chooseStarter(newGame(0), 4, seededRng(1), 0), money };
}

describe('economia em ₽ (sem ajudantes, sem QP)', () => {
  it('loja cobra o preço, entrega o item e recusa sem ₽', () => {
    const state = richGame(1_000);
    const price = priceOf(state, 'great-ball');
    const after = buyItem(state, 'great-ball', 2);
    expect(after.money).toBe(1_000 - price * 2);
    expect(after.inventory['great-ball']).toBe(2);
    const broke = buyItem(richGame(10), 'ultra-ball', 1);
    expect(broke.inventory['ultra-ball'] ?? 0).toBe(0);
    // Master Ball não é vendida.
    const master = buyItem(richGame(), 'master-ball', 1);
    expect(master.inventory['master-ball'] ?? 0).toBe(0);
  });

  it('rare candy encarece a cada compra (sem nível infinito barato)', () => {
    let state = richGame();
    const first = priceOf(state, 'rare-candy');
    state = buyItem(state, 'rare-candy', 1);
    expect(priceOf(state, 'rare-candy')).toBeGreaterThan(first);
  });

  it('upgrade de clique, slot e melhoria do mapa', () => {
    let state = richGame();
    const cost = clickUpgradeCost(0);
    state = buyClickUpgrade(state);
    expect(state.clickUpgradeLevel).toBe(1);
    expect(state.money).toBe(1_000_000 - cost);
    state = buySlot(state);
    expect(state.slotsUnlocked).toBe(3);
    state = buyImprovement(state, 'pokemart');
    expect(state.improvements).toContain('pokemart');
    // PokéMart dá desconto real no preço.
    expect(priceOf(state, 'great-ball')).toBeLessThan(BALANCE.balls['great-ball'].price);
    // Comprar de novo não cobra.
    const again = buyImprovement(state, 'pokemart');
    expect(again.money).toBe(state.money);
  });

  it('pedra evolui só a espécie certa; candy sobe nível e pode evoluir', () => {
    const base = richGame();
    const withPikachu: GameState = {
      ...base,
      team: [{ speciesId: 25, level: 20, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'thunder-stone': 1, 'fire-stone': 1 },
    };
    const wrong = applyItem(withPikachu, 'fire-stone', seededRng(1), 0, 0);
    expect(wrong.ok).toBe(false);
    expect(wrong.state.inventory['fire-stone']).toBe(1);
    const right = applyItem(withPikachu, 'thunder-stone', seededRng(1), 0, 0);
    expect(right.ok).toBe(true);
    expect(right.state.team[0].speciesId).toBe(26);
    expect(right.state.dexCaught).toContain(26);

    const almost: GameState = {
      ...base,
      team: [{ speciesId: 4, level: 15, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'rare-candy': 1 },
    };
    const candied = applyItem(almost, 'rare-candy', seededRng(1), 0, 0);
    expect(candied.state.team[0].level).toBe(16);
    expect(candied.state.team[0].speciesId).toBe(5);
  });

  it('ovo entra na incubadora com teto de 3', () => {
    let state: GameState = { ...richGame(), inventory: { egg: 5 } };
    for (let i = 0; i < 3; i++) {
      const result = applyItem(state, 'egg', seededRng(i + 1), 0);
      expect(result.ok).toBe(true);
      state = result.state;
    }
    expect(state.eggs).toHaveLength(3);
    const fourth = applyItem(state, 'egg', seededRng(9), 0);
    expect(fourth.ok).toBe(false);
  });

  it('roleta: giro grátis com cooldown, lote pago cobrado no início, resumo agrupado', () => {
    const state = richGame(500_000);
    expect(rouletteFreeReady(state, 0)).toBe(true);
    const free = spinRoulette(state, 1, seededRng(7), 0);
    expect(free.ok).toBe(true);
    expect(free.freeUsed).toBe(true);
    expect(free.cost).toBe(0);
    expect(rouletteFreeReady(free.state, 1000)).toBe(false);
    expect(rouletteFreeReady(free.state, BALANCE.roulette.freeCooldownSeconds * 1000)).toBe(true);

    const batch = spinRoulette(free.state, 100, seededRng(8), 1000);
    expect(batch.ok).toBe(true);
    expect(batch.cost).toBe(rouletteBatchCost(100, 0, free.state.stage));
    const totalPrizes = batch.summary.reduce((sum, e) => sum + e.count, 0);
    expect(totalPrizes).toBe(100);
    // Sem jackpot de Rayquaza/Mega/lendário na tabela.
    for (const prize of BALANCE.roulette.prizes) {
      expect(prize.id).not.toMatch(/rayquaza|mega|legendary/);
    }
    const weights = BALANCE.roulette.prizes.reduce((sum, p) => sum + p.weight, 0);
    expect(weights).toBe(100);
  });

  it('roleta: buffs repetidos somam duração em vez de multiplicar', () => {
    // Força muitos giros: qualquer buff de dano deve ter duração somada,
    // nunca multiplicador acima do teto da tabela.
    const state = richGame(10_000_000);
    const result = spinRoulette(state, 100, seededRng(99), 0);
    expect(result.state.buffs.damageMult).toBeLessThanOrEqual(BALANCE.buffs.rouletteDamage.multiplier);
    if (result.state.buffs.damageUntil > 0) {
      expect(result.state.buffs.damageUntil).toBeGreaterThan(BALANCE.buffs.rouletteDamage.seconds * 1000);
    }
  });

  it('pacote de legado concede título, vista e bônus uma única vez', () => {
    const state = richGame(0);
    const claimed = claimLegacy(state, { seenIds: [1, 4, 7, 25], badges: 8, welcomeMoney: 16_400 });
    expect(claimed.legacyTitle).toBe(true);
    expect(claimed.money).toBe(16_400);
    expect(claimed.dexSeen).toEqual(expect.arrayContaining([1, 25]));
    const again = claimLegacy(claimed, { seenIds: [150], badges: 8, welcomeMoney: 999 });
    expect(again.money).toBe(16_400);
  });
});
