// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Regressão rev32: a cinemática de Mega ignorava o shiny do parceiro
 * (buscava anim/6.txt e anim/10034.txt mesmo com Charizard shiny),
 * embora o sprite de costas permanente usasse o shiny certo.
 * O evento megaActivated não carrega shiny; a UI lê do parceiro.
 */
const GIF_B64 = 'R0lGODlhAQABAAAAADs=';

// Espécies distintas por caso: o cache de GIFs do loader persiste
// entre testes do arquivo e mascararia o fetch do segundo caso.
function seedPartner(shiny: boolean, speciesId: number, stoneId: string) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 1,
      maxStageUnlocked: 1,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 16, hp: 100000, maxHp: 100000, shiny: false, level: 3, boss: false },
      badges: ['a', 'b', 'c', 'd'],
      keyStone: true,
      fujiClaimed: true,
      megaStones: [stoneId],
      selectedMegaStone: stoneId,
      megaMeter: 100,
      megaActiveUntil: 0,
      megaActiveStone: null,
      megaActiveSpeciesId: 0,
      battleId: 10,
      megaUsedBattleId: -1,
      seenMegaAnimation: true,
      team: [{ speciesId, level: 40, xp: 0, shiny }],
    },
  });
}

async function activateMegaAndCollectUrls(shiny: boolean, speciesId: number, stoneId: string): Promise<string[]> {
  seedPartner(shiny, speciesId, stoneId);
  render(<App />);
  const fetchMock = vi.mocked(fetch);
  fetchMock.mockClear();
  fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir/ }));
  expect(screen.getByRole('dialog', { name: /Mega Evolução/ })).toBeTruthy();
  // Deixa os fetches dos GIFs (charge + reveal) dispararem/resolverem.
  await act(async () => {});
  return fetchMock.mock.calls.map(([url]) => String(url));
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
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({ ok: true, text: async () => GIF_B64, url })),
  );
  URL.createObjectURL = vi.fn(() => 'blob:anim-gif');
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('cinemática Mega respeita o shiny do parceiro', () => {
  it('parceiro shiny: charge e reveal pedem os GIFs shiny de frente', async () => {
    const urls = await activateMegaAndCollectUrls(true, 6, 'charizardite-x');
    expect(urls.some((u) => u.endsWith('anim/shiny/6.txt'))).toBe(true);
    expect(urls.some((u) => u.endsWith('anim/shiny/10034.txt'))).toBe(true);
    // Nada de frente não-shiny na cinemática (costas shiny é o permanente).
    expect(urls.some((u) => u.endsWith('anim/6.txt'))).toBe(false);
    expect(urls.some((u) => u.endsWith('anim/10034.txt'))).toBe(false);
  });

  it('parceiro não-shiny: comportamento atual (frente normal)', async () => {
    const urls = await activateMegaAndCollectUrls(false, 3, 'venusaurite');
    expect(urls.some((u) => u.endsWith('anim/3.txt'))).toBe(true);
    expect(urls.some((u) => u.endsWith('anim/10033.txt'))).toBe(true);
    expect(urls.some((u) => u.includes('shiny/'))).toBe(false);
  });
});
