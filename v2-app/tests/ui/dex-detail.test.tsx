// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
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
    tutorialOpen: false,
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 2,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 16, hp: 100, maxHp: 100, shiny: false, level: 5, boss: false },
      team: [{ speciesId: 4, level: 12, xp: 0, shiny: false }],
      dexSeen: [1, 4, 16, 25],
      dexCaught: [4, 25],
      dexShiny: [25],
    },
  });
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('tela de detalhe da Pokédex na área principal', () => {
  it('clicar na lista abre detalhe grande animado no palco, com infos e navegação', () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Pokédex/ }));
    // Pikachu está na lista; detalhe NÃO aparece no topo do painel.
    expect(container.querySelector('.dex-detail-screen')).toBeNull();
    const cells = [...container.querySelectorAll('.dex-cell')];
    const pikachu = cells.find((c) => c.textContent?.includes('Pikachu'));
    expect(pikachu).toBeTruthy();
    fireEvent.click(pikachu as Element);

    const screenEl = container.querySelector('.dex-detail-screen');
    expect(screenEl).not.toBeNull();
    // Ocupa a área principal: palco de batalha sai, lista continua montada.
    expect(container.querySelector('.stage')).toBeNull();
    expect(container.querySelector('.dex-grid')).not.toBeNull();
    expect(screenEl?.textContent).toContain('Pikachu');
    expect(screenEl?.textContent).toContain('#025');
    expect(screenEl?.textContent).toContain('Capturado!');
    expect(screenEl?.textContent).toContain('Chance base de captura');
    expect(screenEl?.textContent).toContain('Onde aparece');
    const img = screenEl?.querySelector('.dex-detail-sprite img');
    expect(img?.getAttribute('src')).toMatch(/^data:image\/(png;base64,|gif)/);

    // Shiny registrado: alterna para o GIF shiny.
    fireEvent.click(screen.getByRole('button', { name: /Ver shiny/ }));
    expect(container.querySelector('.dex-detail-sprite img')?.getAttribute('src')).toMatch(
      /^data:image\/(png;base64,|gif)/,
    );

    // Anterior/próximo navega sem fechar a tela.
    fireEvent.click(screen.getByRole('button', { name: /Próximo Pokémon/ }));
    expect(container.querySelector('.dex-detail-screen')?.textContent).toContain('#026');
    fireEvent.click(screen.getByRole('button', { name: /Pokémon anterior/ }));
    expect(container.querySelector('.dex-detail-screen')?.textContent).toContain('#025');

    // Voltar retoma a batalha.
    fireEvent.click(screen.getByRole('button', { name: /Voltar à batalha/ }));
    expect(container.querySelector('.dex-detail-screen')).toBeNull();
    expect(container.querySelector('.stage')).not.toBeNull();
  });

  it('não visto aparece como ??? com silhueta', () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Pokédex/ }));
    for (let i = 0; i < 4; i++) {
      fireEvent.click(screen.getByRole('button', { name: /PG SEG/ }));
    }
    const cells = [...container.querySelectorAll('.dex-cell')];
    const unknown = cells.find((c) => c.textContent?.includes('#150'));
    fireEvent.click(unknown as Element);
    const screenEl = container.querySelector('.dex-detail-screen');
    expect(screenEl?.textContent).toContain('???');
    expect(screenEl?.textContent).toContain('Ainda não encontrado');
    expect(screenEl?.querySelector('img')?.className).toContain('is-silhouette');
  });
});
