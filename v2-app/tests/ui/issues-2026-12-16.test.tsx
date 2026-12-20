// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { BALANCE } from '../../src/config/balance';
import type { GameState } from '../../src/core/types';
import { exportSave } from '../../src/platform/savefile';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Regressões do teste manual de 16/12/2026 (issues 1–8): loja aberta na
 * Rota 1, bola zerada não selecionável, pausa de leitura, Sincronia/DPS
 * explicados, roleta/logo/Pidgey e save com copiar+backup+confirmação.
 */
function seed(overrides: Partial<GameState> = {}, tutorialSeen = true) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    tutorialOpen: false,
    uiPaused: false,
    settings: { ...useGameStore.getState().settings, tutorialSeen, muted: true },
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 1,
      maxStageUnlocked: 1,
      clearedStages: [],
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 5, boss: false },
      team: [{ speciesId: 4, level: 5, xp: 0, shiny: false }],
      inventory: { 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      money: 195,
      totalKos: 0,
      totalCaptures: 0,
      dexSeen: [4, 16],
      dexCaught: [4],
      dexShiny: [],
      badges: [],
      megaStones: [],
      keyStone: false,
      masterPoints: 0,
      talents: [],
      synchronyMeter: 0,
      synchronyUntil: 0,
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
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('issues do teste de 16/12/2026', () => {
  it('issue 1: PokéMart aberta na Rota 1 compra bola antes de limpar a rota', () => {
    seed();
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Mochila/ }));
    expect(screen.getByRole('heading', { name: 'PokéMart' })).toBeTruthy();
    expect(screen.queryByText(/loja abre/i)).toBeNull();
    const buyButtons = screen.getAllByRole('button', { name: `₽ ${BALANCE.balls['poke-ball'].price}` });
    fireEvent.click(buyButtons[0]);
    expect(useGameStore.getState().state.inventory['poke-ball']).toBe(16);
    expect(useGameStore.getState().state.money).toBe(195 - BALANCE.balls['poke-ball'].price);
  });

  it('issue 2: bola zerada não seleciona e mantém a anterior', () => {
    seed({ inventory: { 'poke-ball': 15, 'great-ball': 0 } });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Mochila/ }));
    const great = screen.getByRole('radio', { name: /Great Ball/ }) as HTMLButtonElement;
    expect(great.disabled).toBe(true);
    fireEvent.click(great);
    expect(useGameStore.getState().state.selectedBall).toBe('poke-ball');
    // Guarda também na store, não só no botão desabilitado.
    act(() => useGameStore.getState().setBall('great-ball'));
    expect(useGameStore.getState().state.selectedBall).toBe('poke-ball');
    expect(useGameStore.getState().toast).toMatch(/Sem estoque/);
  });

  it('issue 3: tutorial pausa DPS e consumo; fechar retoma', () => {
    seed(
      {
        totalCaptures: 1,
        enemy: { speciesId: 16, hp: 50, maxHp: 50, shiny: false, level: 5, boss: false },
        team: [{ speciesId: 6, level: 80, xp: 0, shiny: false }],
      },
      false,
    );
    render(<App />);
    expect(screen.getByRole('dialog', { name: 'Tutorial' })).toBeTruthy();
    act(() => vi.advanceTimersByTime(10_000));
    expect(useGameStore.getState().state.enemy.hp).toBe(50);
    expect(useGameStore.getState().state.totalKos).toBe(0);
    expect(useGameStore.getState().state.inventory['poke-ball']).toBe(15);
    fireEvent.click(screen.getByRole('button', { name: 'Pular tutorial' }));
    act(() => vi.advanceTimersByTime(3_000));
    expect(useGameStore.getState().state.enemy.hp).toBeLessThan(50);
  });

  it('issue 5: Sincronia explicada no medidor (sem parágrafo permanente) e DPS no card da Equipe', () => {
    seed({
      totalCaptures: 1,
      // Charmander (Fogo) contra Pidgey (Normal/Voador) é neutro; Bulbasaur
      // parceiro não entra — time com Squirtle contra Charmander selvagem
      // seria super, então usa inimigo de Fogo e membro de Água.
      enemy: { speciesId: 4, hp: 100000, maxHp: 100000, shiny: false, level: 5, boss: false },
      team: [{ speciesId: 7, level: 20, xp: 0, shiny: false }],
    });
    const { container } = render(<App />);
    // Reformulação 19/12: a explicação não mora mais na tela; fica no
    // title do medidor e no tutorial. O DPS do membro vive no card.
    const meter = container.querySelector('.meter-row');
    expect(meter?.getAttribute('title')).toMatch(/Clique para encher/);
    expect(meter?.getAttribute('title')).toContain(`dano ${BALANCE.synchrony.damageMultiplier}×`);
    expect(container.querySelector('.meter-hint')).toBeNull();
    expect(container.querySelector('.dps-line')).toBeNull();
    expect(screen.getByText(/Nv 20 · parceiro · DPS [\d.,]+/)).toBeTruthy();
  });

  it('issue 7: roleta travada diz onde abre e logo da Pokébola reage', () => {
    seed();
    render(<App />);
    expect(screen.getByText(/Mt\. Moon abre/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Roleta/ }));
    expect(useGameStore.getState().toast).toMatch(/Rota 3 & Mt\. Moon/);
    const ball = screen.getByRole('button', { name: 'Pokébola' });
    fireEvent.click(ball);
    expect(ball.className).toContain('is-wiggling');
    expect(useGameStore.getState().adm).toBe(false);
  });

  it('issue 7: Pidgey aparece selvagem na Rota 1 e no entorno de Pewter', () => {
    seed();
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Pokédex/ }));
    fireEvent.change(screen.getByLabelText('Buscar espécie'), { target: { value: 'pidgey' } });
    fireEvent.click(screen.getByTitle('Pidgey'));
    expect(screen.getByText('Onde aparece selvagem')).toBeTruthy();
    expect(screen.getByText(/Rota 1 · entorno de Ginásio de Pewter/)).toBeTruthy();
    expect(useGameStore.getState().uiPaused).toBe(true);
  });

  it('issue 8: copiar save e importar só com backup + confirmação', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    seed({ money: 777 });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Menu/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar save' }));
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(String(writeText.mock.calls[0][0]).length).toBeGreaterThan(20);

    const other = { ...useGameStore.getState().state, money: 4242 };
    const code = exportSave(other, other.lastSeenAt);
    const importBox = screen.getByPlaceholderText('Cole o código do save…');
    fireEvent.change(importBox, { target: { value: code } });
    // Colar não substitui nada: primeiro revisa, com backup do atual.
    expect(useGameStore.getState().state.money).toBe(777);
    fireEvent.click(screen.getByRole('button', { name: /Revisar substituição/ }));
    expect(screen.getByText(/Backup do save atual/)).toBeTruthy();
    expect(useGameStore.getState().state.money).toBe(777);
    fireEvent.click(screen.getByRole('button', { name: /Confirmar: substituir save atual/ }));
    expect(useGameStore.getState().state.money).toBe(4242);
  });

  it('issue 4/6: CSS final trava a página e corrige painéis', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const bloco = css.slice(css.indexOf('Issues do teste de 16/12/2026'));
    expect(bloco).toContain('height: calc(100dvh - 20px)');
    expect(bloco).toContain('overflow: hidden');
    expect(bloco).toContain('.team-mini .pokemon-sprite');
    expect(bloco).toContain('.ball-choice.is-empty');
    expect(bloco).toContain('prefers-reduced-motion');
  });
});
