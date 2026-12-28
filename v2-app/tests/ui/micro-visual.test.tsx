// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { partnerMaxHp } from '../../src/config/balance';
import { speciesById } from '../../src/data/pokemon';
import { useGameStore } from '../../src/store/gameStore';
import type { GameState } from '../../src/core/types';

function seed(overrides: Partial<GameState>) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 2,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 15, hp: 100000, maxHp: 100000, shiny: false, level: 7, boss: false },
      team: [{ speciesId: 6, level: 80, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      megaActiveStone: null,
      megaActiveSpeciesId: 0,
      megaActiveUntil: 0,
      synchronyUntil: 0,
      synchronyMeter: 0,
      totalClicks: 0,
      badges: ['a', 'b', 'c', 'd'],
      masterPoints: 0,
      talents: [],
      activeKeystone: null,
      betweenRuns: false,
      ...overrides,
    },
  });
}

/** Micro-rodada visual pós-reforma: 4 correções dos prints do Gemini. */
beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('micro-rodada visual', () => {
  it('ginásio sem chefe ativo mostra placa do parceiro à direita com HP numérico cheio', () => {
    seed({ stage: 3, boss: null, team: [{ speciesId: 6, level: 45, xp: 0, shiny: false }] });
    const { container } = render(<App />);
    const plate = container.querySelector('.stage .partner-plate .hp-plate');
    expect(plate).not.toBeNull();
    expect(plate?.textContent).toContain('Charizard');
    expect(plate?.textContent).toContain('Nv 45');
    const max = partnerMaxHp(45, speciesById(6).power, 0);
    expect(plate?.textContent).toContain(`${max} / ${max}`);
    // Sem timer antes de desafiar e sem placa sob a placa do ginásio (CSS).
    expect(container.querySelector('.boss-timer')).toBeNull();
    const css = readFileSync('src/styles/app.css', 'utf8');
    const micro = css.slice(css.indexOf('Micro-rodada visual'));
    expect(micro).toMatch(/\.partner-plate \{ right: 18px; bottom: 18px;/);
  });

  it('rota selvagem continua sem placa do parceiro', () => {
    seed({ stage: 1, boss: null });
    const { container } = render(<App />);
    expect(container.querySelector('.partner-plate')).toBeNull();
  });

  it('evolução tier 4 é cena no palco com diálogo, fora dos comandos', () => {
    seed({ stage: 3, boss: null });
    const { container } = render(<App />);
    act(() =>
      useGameStore.setState({
        events: [{ seq: 9101, event: { type: 'evolved', fromId: 13, toId: 14 } }],
      }),
    );
    const scene = container.querySelector('.stage .evolution-scene');
    expect(scene).not.toBeNull();
    expect(scene?.textContent).toContain('está evoluindo!');
    // Clique acelera pra revelação com diálogo clássico.
    act(() => { (scene as HTMLElement).click(); });
    expect(container.querySelector('.evolution-dialogue')?.textContent)
      .toContain('Weedle evoluiu para Kakuna!');
    // Nunca dentro/perto do grid de comandos (Atacar/Capturar/Mega).
    expect(container.querySelector('.command-grid .evolution-scene')).toBeNull();
    expect(container.querySelector('.command-grid .toast')).toBeNull();
    expect(screen.getAllByRole('button', { name: /Atacar/ }).length).toBeGreaterThan(0);
    // Some sozinha (failsafe de 6s) e no máximo 2 simultâneas (slice no push).
    act(() => vi.advanceTimersByTime(6100));
    expect(container.querySelector('.evolution-scene')).toBeNull();
    const css = readFileSync('src/styles/app.css', 'utf8');
    const micro = css.slice(css.indexOf('Micro-rodada visual'));
    expect(micro).toMatch(/\.stage-notices \{[^}]*position: absolute; left: 14px; top: 124px;/);
    expect(micro).toMatch(/\.stage-notices \.toast \{[^}]*position: static;/);
  });

  it('toast genérico fica no shell, visível fora da Batalha e fora dos comandos', () => {
    seed({ stage: 1, boss: null });
    const { container } = render(<App />);
    act(() => useGameStore.getState().showToast('₽ insuficiente.'));
    const toast = container.querySelector('.game-shell > .stage-notices .toast');
    expect(toast?.textContent).toContain('₽ insuficiente.');
    act(() => vi.advanceTimersByTime(3300));
    expect(container.querySelector('.toast')).toBeNull();
  });

  it('aviso de fuga é balão integrado junto ao inimigo (CSS), transitório', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const micro = css.slice(css.indexOf('Micro-rodada visual'));
    expect(micro).toMatch(/\.capture-label \{[^}]*right: 22px; bottom: 26px; transform: none;/);
    expect(micro).toMatch(/\.capture-label::after/);
    expect(micro).not.toMatch(/\.capture-label \{[^}]*left: 50%/);
  });

  it('mobile tem respiro sob os comandos para a nav inferior (CSS)', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const micro = css.slice(css.indexOf('Micro-rodada visual'));
    expect(micro).toMatch(/@media \(max-width: 760px\) \{[^}]*\.game-shell \{ padding-bottom: calc\(96px/);
    expect(micro).toMatch(/\.bottom-nav \{ padding-bottom: calc\(6px \+ env\(safe-area-inset-bottom/);
  });
});
