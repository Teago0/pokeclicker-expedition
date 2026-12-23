import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { autoCaptureReason, chooseStarter, clickAttack, isRareSpecies, newGame, throwBall } from '../../src/core/engine';
import { seededRng } from '../../src/core/rng';
import type { AutoCaptureConfig, GameState } from '../../src/core/types';
import { sanitize } from '../../src/platform/storage';

function game(config: Partial<AutoCaptureConfig>, enemy: Partial<GameState['enemy']> = {}): GameState {
  const base = chooseStarter(newGame(0), 4, seededRng(42), 0);
  return {
    ...base,
    autoCapture: { mode: 'rules', shiny: false, newSpecies: false, rare: false, rareTier: 'very-rare', ...config },
    dexCaught: [4, 16],
    inventory: { 'poke-ball': 10, 'master-ball': 1 },
    selectedBall: 'poke-ball',
    enemy: { speciesId: 16, hp: 1, maxHp: 10, shiny: false, level: 5, boss: false, ...enemy },
  };
}

function ko(state: GameState) {
  return clickAttack({ ...state, clickUpgradeLevel: 50 }, seededRng(7), 1000);
}

describe('autobola: regras combináveis (OU)', () => {
  it('padrão sempre joga no KO (comportamento atual)', () => {
    const { state, events } = ko(game({ mode: 'always' }));
    expect(events.some((e) => e.type === 'captureAttempt')).toBe(true);
    expect(state.inventory['poke-ball']).toBe(9);
  });

  it('nunca não gasta bola no KO', () => {
    const { state, events } = ko(game({ mode: 'never', shiny: true }, { shiny: true }));
    expect(events.some((e) => e.type === 'captureAttempt')).toBe(false);
    expect(state.inventory['poke-ball']).toBe(10);
  });

  it('só shiny: comum conhecido passa, shiny joga com motivo', () => {
    expect(ko(game({ shiny: true })).events.some((e) => e.type === 'captureAttempt')).toBe(false);
    const { events } = ko(game({ shiny: true }, { shiny: true }));
    const attempt = events.find((e) => e.type === 'captureAttempt');
    expect(attempt?.type === 'captureAttempt' && attempt.autoReason).toContain('shiny');
  });

  it('espécie nova joga; já registrada não', () => {
    expect(ko(game({ newSpecies: true })).events.some((e) => e.type === 'captureAttempt')).toBe(false);
    const { events } = ko(game({ newSpecies: true }, { speciesId: 25 }));
    const attempt = events.find((e) => e.type === 'captureAttempt');
    expect(attempt?.type === 'captureAttempt' && attempt.autoReason).toContain('espécie nova');
  });

  it('raridade a partir do corte: lendário e muito rara jogam, comum não', () => {
    expect(isRareSpecies(150, 'legendary')).toBe(true);
    expect(isRareSpecies(3, 'very-rare')).toBe(true);
    expect(isRareSpecies(3, 'legendary')).toBe(false);
    expect(isRareSpecies(16, 'rare')).toBe(false);
    const { events } = ko(game({ rare: true, rareTier: 'legendary' }, { speciesId: 150 }));
    const attempt = events.find((e) => e.type === 'captureAttempt');
    expect(attempt?.type === 'captureAttempt' && attempt.autoReason).toContain('lendário');
    expect(ko(game({ rare: true }, { speciesId: 16 })).events.some((e) => e.type === 'captureAttempt')).toBe(false);
  });

  it('regras combinam em OU e motivos somam', () => {
    const state = game({ shiny: true, newSpecies: true }, { speciesId: 25, shiny: true });
    expect(autoCaptureReason(state)).toBe('shiny! + espécie nova');
  });

  it('manual ignora a config e Master só sai manual selecionada', () => {
    const never = game({ mode: 'never' });
    const manual = throwBall(never, seededRng(3), 1000);
    expect(manual.events.some((e) => e.type === 'captureAttempt')).toBe(true);
    const masterSelected = { ...game({ mode: 'always' }), selectedBall: 'master-ball' as const, inventory: { 'master-ball': 1 } };
    const auto = ko(masterSelected);
    expect(auto.state.inventory['master-ball']).toBe(1);
    expect(auto.events.some((e) => e.type === 'captureSkipped')).toBe(true);
  });

  it('fallback de bola comum avisa no evento; sem bola, sem erro', () => {
    const state = { ...game({ mode: 'always' }), selectedBall: 'ultra-ball' as const, inventory: { 'poke-ball': 5 } };
    const { events } = ko(state);
    const attempt = events.find((e) => e.type === 'captureAttempt');
    expect(attempt?.type === 'captureAttempt' && attempt.fallbackBall).toBe('poke-ball');
    const empty = ko({ ...game({ mode: 'always' }), inventory: {} });
    expect(empty.events.some((e) => e.type === 'captureSkipped')).toBe(true);
  });

  it('save antigo sem autoCapture migra para sempre; lixo vira padrão seguro', () => {
    const base = chooseStarter(newGame(0), 4, seededRng(42), 0) as unknown as Record<string, unknown>;
    delete base.autoCapture;
    expect(sanitize(base as never, 1000).autoCapture.mode).toBe('always');
    const junk = { ...base, autoCapture: { mode: 'banana', rareTier: 'x' } };
    const clean = sanitize(junk as never, 1000).autoCapture;
    expect(clean.mode).toBe('always');
    expect(clean.rareTier).toBe('very-rare');
  });

  it('toast combina motivo + fallback + resultado num só (cross-review ledrão)', () => {
    const app = readFileSync(new URL('../../src/App.tsx', import.meta.url), 'utf8');
    expect(app).toContain("parts.push(`Pokébola automática: ${event.autoReason}`)");
    expect(app).toContain('parts.push(`Bola escolhida zerada');
    expect(app).toContain('escapou da bola!');
    expect(app).toContain("showToast(parts.join(' '))");
    const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.autobola-panel \{[\s\S]*?position: absolute/);
  });
});
