// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { RollingMoney } from '../../src/ui/rollingMoney';
import { useGameStore } from '../../src/store/gameStore';

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    settings: { muted: true, volume: 0, tutorialSeen: true, zzfxEnabled: false },
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 2,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      money: 12345,
      enemy: { speciesId: 15, hp: 100000, maxHp: 100000, shiny: false, level: 7, boss: false },
      team: [{ speciesId: 6, level: 45, xp: 0, shiny: false }],
    },
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('pacote de beleza — HUD e som opcional', () => {
  it('dinheiro rola por dígitos sem perder leitura acessível', () => {
    const { rerender } = render(<RollingMoney value={12345} />);
    expect(screen.getByLabelText('Dinheiro: ₽ 12.345')).toBeTruthy();
    expect(document.querySelectorAll('.rolling-digit')).toHaveLength(5);

    rerender(<RollingMoney value={12346} />);
    // Throttle visual ~10/s (rev35): valor novo entra após a janela.
    act(() => { vi.advanceTimersByTime(150); });
    expect(screen.getByLabelText('Dinheiro: ₽ 12.346')).toBeTruthy();
    const columns = document.querySelectorAll<HTMLElement>('.rolling-digit-column');
    expect(columns[columns.length - 1].style.transform).toBe('translateY(-6em)');
  });

  it('ZzFX nasce desligado e o toggle do Menu persiste a escolha', () => {
    expect(useGameStore.getState().settings.zzfxEnabled).toBe(false);
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Menu' }));
    const toggle = screen.getByLabelText(/Efeitos retrô ZzFX/);
    expect((toggle as HTMLInputElement).checked).toBe(false);
    fireEvent.click(toggle);
    expect(useGameStore.getState().settings.zzfxEnabled).toBe(true);
    expect(JSON.parse(localStorage.getItem('pokeclicker_v2_settings') ?? '{}').zzfxEnabled).toBe(true);
  });

  it('ataque cria floater em pool e flash de impacto sem duplicar databox', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Atacar.*de dano/ }));
    expect(document.querySelector('.floating-number')).toBeTruthy();
    expect(document.querySelector('.enemy-impact-flash')).toBeTruthy();
    expect(document.querySelectorAll('.enemy-plate .hp-plate')).toHaveLength(1);
  });
});
