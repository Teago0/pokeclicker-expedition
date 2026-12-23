// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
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
      team: [{ speciesId: 6, level: 45, xp: 0, shiny: false }],
      badges: ['a', 'b'],
      masterPoints: 7,
      roulette: { freeReadyAt: 0, extrasToday: 0, extrasDay: '' },
      ...overrides,
    },
  });
}

/** Rodada UX (feedback do Thiago): Roleta/Progresso fora da barrinha. */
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
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Rodada UX — Roleta e Progresso no HUD', () => {
  it('barrinha da direita tem só Equipe/Mochila/Pokédex/Jornada/Menu', () => {
    seed({});
    render(<App />);
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['Equipe', 'Mochila', 'Pokédex', 'Jornada', 'Menu']);
    expect(screen.queryByRole('tab', { name: /Roleta/ })).toBeNull();
    expect(screen.queryByRole('tab', { name: /Progresso/ })).toBeNull();
  });

  it('Roleta pelo botão do HUD mostra giro grátis pronto e gira', () => {
    seed({});
    render(<App />);
    const button = screen.getByRole('button', { name: /Roleta/ });
    expect(button.textContent).toContain('giro grátis pronto!');
    // Unslop item 5: sem badge GRÁTIS redundante (o texto já diz o estado).
    expect(button.textContent).not.toContain('GRÁTIS');
    expect(button.className).toContain('is-ready');
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    const freeSpin = screen.getByRole('button', { name: 'Giro grátis!' });
    fireEvent.click(freeSpin);
    expect(useGameStore.getState().state.roulette.freeReadyAt).toBeGreaterThan(Date.now());
  });

  it('Progresso pelo botão do HUD mostra PM/insígnias e abre o painel', () => {
    seed({});
    render(<App />);
    const button = screen.getByRole('button', { name: /Progresso/ });
    expect(button.textContent).toContain('7 PM');
    expect(button.textContent).toContain('2/8 insígnias');
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.side-column .panel')).toBeTruthy();
    expect(screen.getAllByText(/Árvore de Talentos|Mega Stones|Rebirth/).length).toBeGreaterThan(0);
  });

  it('botões travados explicam o desbloqueio em vez de zona morta', () => {
    seed({
      stage: 1,
      maxStageUnlocked: 1,
      badges: [],
      masterPoints: 0,
      megaStones: [],
      talents: [],
      leagueWins: 0,
      runNumber: 1,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Roleta/ }));
    expect(useGameStore.getState().toast).toMatch(/Poké-Roleta desbloqueia/);
    fireEvent.click(screen.getByRole('button', { name: /Progresso/ }));
    expect(useGameStore.getState().toast).toMatch(/1ª insígnia/);
    // Painel continua com conteúdo (Equipe), nada vazio.
    expect(document.querySelector('.side-column .panel')).toBeTruthy();
  });

  it('teclas [ ] continuam alcançando Roleta e Progresso', () => {
    seed({});
    render(<App />);
    const seen: string[] = [];
    for (let i = 0; i < 7; i++) {
      fireEvent.keyDown(window, { key: ']' });
      const roulette = screen.getByRole('button', { name: /Roleta/ });
      const progress = screen.getByRole('button', { name: /Progresso/ });
      if (roulette.getAttribute('aria-pressed') === 'true') seen.push('Roleta');
      if (progress.getAttribute('aria-pressed') === 'true') seen.push('Progresso');
      expect(document.querySelector('.side-column .panel')).toBeTruthy();
    }
    expect(seen).toContain('Roleta');
    expect(seen).toContain('Progresso');
  });
});
