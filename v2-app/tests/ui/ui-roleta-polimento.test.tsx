// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { BALANCE } from '../../src/config/balance';
import { useGameStore } from '../../src/store/gameStore';
import type { GameState } from '../../src/core/types';

function seed(overrides: Partial<GameState> = {}) {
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
      stage: 4,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 15, hp: 100000, maxHp: 100000, shiny: false, level: 7, boss: false },
      team: [{ speciesId: 6, level: 45, xp: 0, shiny: false }],
      badges: ['a'],
      roulette: { freeReadyAt: 0, extrasToday: 0, extrasDay: '' },
      ...overrides,
    },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Polimento UI + Roleta Game Corner', () => {
  it('roleta tem ponteiro, ícone/rótulo em cada fatia e começa em ×1', () => {
    seed();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Roleta/ }));

    expect(document.querySelector('.roulette-pointer')).toBeTruthy();
    expect(document.querySelectorAll('.roulette-slice')).toHaveLength(BALANCE.roulette.prizes.length);
    expect(document.querySelectorAll('.roulette-slice-label')).toHaveLength(
      BALANCE.roulette.prizes.filter((prize) => prize.weight >= 8).length,
    );
    expect(document.querySelectorAll('.roulette-wheel .roulette-prize-icon, .roulette-wheel .roulette-slice-glyph').length)
      .toBe(BALANCE.roulette.prizes.length);
    expect(document.querySelector('.qty-row [aria-checked="true"]')?.textContent).toBe('×1');
    expect(document.querySelectorAll('.roulette-legend li')).toHaveLength(BALANCE.roulette.prizes.length);
  });

  it('giro é só do rotor com ease-out longo, sem loop na roda inteira (sem TP no fim)', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    // Regressão rev. 18: animação em loop na roda toda (ponteiro junto) e
    // remoção da classe teleportava para a posição final do rotor.
    expect(css).not.toContain('wheel-spin');
    expect(css).not.toMatch(/\.roulette-wheel\.is-spinning\s*\{[^}]*animation:\s+(?!none)/);
    expect(css).toContain('transition-timing-function: cubic-bezier(0.25, 0.85, 0.25, 1)');

    seed();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Roleta/ }));
    fireEvent.click(screen.getByRole('button', { name: /Giro grátis/ }));
    const rotor = document.querySelector<HTMLElement>('.roulette-rotor');
    expect(rotor).toBeTruthy();
    // 5 voltas + delta até a fatia, transição longa de desaceleração.
    const match = /rotate\(([\d.]+)deg\)/.exec(rotor!.style.transform);
    expect(Number(match?.[1])).toBeGreaterThanOrEqual(1800);
    expect(Number(match?.[1])).toBeLessThan(2160);
    expect(rotor!.style.transitionDuration).toBe('3210ms');
    // Ponteiro fora do rotor: fica fixo em cima durante o giro.
    expect(rotor!.querySelector('.roulette-pointer')).toBeNull();
    expect(document.querySelector('.roulette-wheel > .roulette-pointer')).toBeTruthy();
  });

  it('trocar de aba fecha o detalhe da Pokédex em vez de prender o palco', () => {
    seed({ dexSeen: [6], dexCaught: [6] });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Pokédex' }));
    const charizard = [...document.querySelectorAll('.dex-cell')]
      .find((el) => el.textContent?.includes('Charizard'));
    expect(charizard).toBeTruthy();
    fireEvent.click(charizard!);
    expect(document.querySelector('.dex-detail-screen')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Equipe' }));
    expect(document.querySelector('.dex-detail-screen')).toBeNull();
    expect(document.querySelector('.stage')).toBeTruthy();
  });

  it('CSS corrige timer esticado, rota no chefe e glow Mega quadrado', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const finalBlock = css.slice(css.indexOf('Polimento UI + Roleta Game Corner'));
    expect(finalBlock).toContain('.boss-timer');
    expect(finalBlock).toContain('bottom: auto');
    expect(finalBlock).toContain('.stage.is-boss .stage-route-card { display: none; }');
    expect(finalBlock).toContain('.partner-sprite.mega-contour-glow');
    expect(finalBlock).toContain('drop-shadow(0 0 16px');
    expect(finalBlock).not.toContain('drop-shadow(0 0 34px');
    expect(finalBlock).toContain(".game-shell[data-tab='batalha'] .side-column");
  });
});
