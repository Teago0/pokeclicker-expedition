import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/config/balance';
import {
  activateMega,
  chooseStarter,
  clickAttack,
  newGame,
  setPartner,
  startStoneChallenge,
  tick,
} from '../../src/core/engine';
import { claimFuji, claimStone, stoneAction } from '../../src/core/progression';
import { applyPrestige, prestigeAvailable } from '../../src/core/prestige';
import { seededRng } from '../../src/core/rng';
import {
  beginRun,
  buyTalent,
  respecTalents,
  setActiveKeystone,
} from '../../src/core/talents';
import type { GameState } from '../../src/core/types';
import { MEGA_STONES } from '../../src/data/mega';
import { TALENTS } from '../../src/data/talents';

function started(starter = 4): GameState {
  return chooseStarter(newGame(0), starter, seededRng(7), 0);
}
const BADGES8 = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

describe('Fase 3 core — Mega, pedras, talentos, Rebirth', () => {
  it('catálogo fechado: 17 pedras de Kanto e 16 talentos (60 PM)', () => {
    expect(MEGA_STONES).toHaveLength(17);
    expect(TALENTS).toHaveLength(16);
    const total = TALENTS.reduce(
      (sum, t) => sum + BALANCE.talents.costByTier[t.tier],
      0,
    );
    expect(total).toBe(60);
    expect(MEGA_STONES.some((s) => s.id.includes('rayquaza'))).toBe(false);
  });

  it('Sr. Fuji na 4ª insígnia: Key Stone + escolha livre Charizard X/Y', () => {
    const early = { ...started(4), badges: BADGES8.slice(0, 3) };
    expect(claimFuji(early, 'charizardite-x').state.keyStone).toBe(false);
    const ready = { ...started(4), badges: BADGES8.slice(0, 4) };
    expect(claimFuji(ready).state.keyStone).toBe(false); // sem escolha, não entrega
    const chosen = claimFuji(ready, 'charizardite-y').state;
    expect(chosen.keyStone).toBe(true);
    expect(chosen.megaStones).toContain('charizardite-y');
    expect(chosen.megaStones).not.toContain('charizardite-x');
  });

  it('Mega: medidor enche clicando, ativa 1x por batalha, troca não transfere', () => {
    let state: GameState = {
      ...started(4),
      keyStone: true,
      fujiClaimed: true,
      megaStones: ['charizardite-x'],
      team: [
        { speciesId: 6, level: 40, xp: 0, shiny: false },
        { speciesId: 25, level: 40, xp: 0, shiny: false },
      ],
      enemy: { speciesId: 16, hp: 1_000_000, maxHp: 1_000_000, shiny: false, level: 5, boss: false },
    };
    const rng = seededRng(3);
    for (let i = 0; i < 45 && state.megaMeter < 100; i++) {
      state = clickAttack(state, rng, i * 400).state;
    }
    expect(state.megaMeter).toBe(100);
    const activated = activateMega(state, 20_000);
    state = activated.state;
    expect(activated.events.some((e) => e.type === 'megaActivated')).toBe(true);
    // Segunda ativação na mesma batalha: bloqueada.
    state = { ...state, megaMeter: 100, megaActiveUntil: 0, megaActiveStone: null };
    expect(activateMega(state, 21_000).events).toHaveLength(0);
    // Trocar de parceiro encerra a forma (nunca transfere).
    const active: GameState = {
      ...state,
      megaActiveStone: 'charizardite-x',
      megaActiveSpeciesId: 6,
      megaActiveUntil: 60_000,
    };
    const swapped = setPartner(active, 1);
    expect(swapped.megaActiveStone).toBeNull();
  });

  it('desafio de pedra usa o motor de chefe e entrega a pedra', () => {
    const state: GameState = {
      ...started(4),
      badges: BADGES8.slice(0, 1),
      stage: 2,
      maxStageUnlocked: 2,
      team: [{ speciesId: 6, level: 50, xp: 0, shiny: false }],
      clickUpgradeLevel: 60,
    };
    const startedChallenge = startStoneChallenge(state, 'beedrillite', seededRng(1), 0);
    expect(startedChallenge.state.boss?.kind).toBe('event');
    let current = startedChallenge.state;
    const rng = seededRng(5);
    for (let i = 0; i < 200 && current.boss; i++) {
      current = clickAttack(current, rng, i * 400).state;
      current = tick(current, 100, rng, i * 400).state;
    }
    expect(current.boss).toBeNull();
    expect(current.megaStones).toContain('beedrillite');
  });

  it('vitrine de Celadon só vende inicial não escolhido após a 7ª insígnia', () => {
    const rich: GameState = {
      ...started(4),
      badges: BADGES8.slice(0, 7),
      money: BALANCE.mega.celadonStonePrice + 10,
      fujiClaimed: true,
      keyStone: true,
      megaStones: ['charizardite-x'],
    };
    expect(stoneAction(rich, 'venusaurite').kind).toBe('shop');
    expect(stoneAction(rich, 'gengarite').kind).not.toBe('shop');
    const bought = claimStone(rich, 'venusaurite');
    expect(bought.ok).toBe(true);
    expect(bought.state.megaStones).toContain('venusaurite');
    expect(bought.state.money).toBe(10);
  });

  it('talentos: pré-requisito, custo, 1 Keystone ativo, respec só entre runs', () => {
    let state: GameState = { ...started(4), masterPoints: 60, betweenRuns: true };
    expect(buyTalent(state, 'carga-guardada')).toBe(state); // sem pré-requisito
    for (const id of ['respiro', 'carga-guardada', 'troca-em-ritmo', 'coracao-em-chamas']) {
      state = buyTalent(state, id);
    }
    expect(state.talents).toHaveLength(4);
    expect(state.activeKeystone).toBe('coracao-em-chamas');
    for (const id of ['registro-vivo', 'isca-da-rota', 'brilho-familiar', 'lenda-viva']) {
      state = buyTalent(state, id);
    }
    // Trocar Keystone entre runs ok; durante a run, travado.
    state = setActiveKeystone(state, 'lenda-viva');
    expect(state.activeKeystone).toBe('lenda-viva');
    const inRun = beginRun(state);
    expect(setActiveKeystone(inRun, 'coracao-em-chamas').activeKeystone).toBe('lenda-viva');
    expect(respecTalents(inRun)).toBe(inRun);
    const refunded = respecTalents(state);
    expect(refunded.talents).toHaveLength(0);
    expect(refunded.masterPoints).toBe(60);
  });

  it('Rebirth pós-Liga preserva coleção inteira e abre janela entre runs', () => {
    const champion: GameState = {
      ...started(4),
      badges: BADGES8,
      runBadges: 8,
      leagueWins: 1,
      runLeagueWon: true,
      runLifetimeMoney: 2_000_000,
      money: 999_999,
      keyStone: true,
      fujiClaimed: true,
      megaStones: ['charizardite-x', 'beedrillite'],
      talents: ['respiro'],
      activeKeystone: null,
      dexCaught: [4, 5, 6, 15, 25],
      dexSeen: [4, 5, 6, 15, 25, 150],
      dexShiny: [25],
      team: [{ speciesId: 6, level: 55, xp: 0, shiny: false }],
      box: [{ speciesId: 25, level: 40, xp: 0, shiny: true }],
    };
    expect(prestigeAvailable(champion)).toBe(true);
    const { state: reborn, events } = applyPrestige(champion, 1000);
    expect(events.some((e) => e.type === 'rebirth')).toBe(true);
    expect(reborn.dexCaught).toEqual(champion.dexCaught);
    expect(reborn.dexShiny).toEqual([25]);
    expect(reborn.badges).toHaveLength(8);
    expect(reborn.megaStones).toEqual(['charizardite-x', 'beedrillite']);
    expect(reborn.keyStone).toBe(true);
    expect(reborn.talents).toEqual(['respiro']);
    expect(reborn.money).toBe(0);
    expect(reborn.stage).toBe(1);
    expect(reborn.betweenRuns).toBe(true);
    expect(reborn.runLeagueWon).toBe(false);
    expect(prestigeAvailable(reborn)).toBe(false); // sem farmar PM no botão
    expect(reborn.masterPoints).toBeGreaterThanOrEqual(20);
    expect(reborn.masterPoints).toBeLessThanOrEqual(28);
  });
});
