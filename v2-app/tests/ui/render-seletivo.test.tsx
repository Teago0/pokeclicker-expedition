// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseStarter, newGame } from '../../src/core/engine';
import { seededRng } from '../../src/core/rng';
import type { GameState } from '../../src/core/types';
import { PokemonSprite } from '../../src/ui/components';
import { DexPanel, TeamPanel } from '../../src/ui/panels';
import { spriteUrl } from '../../src/config/spriteBase';
import { speciesById } from '../../src/data/pokemon';

// Contadores de trabalho real: se o painel re-renderizar, ele volta a
// resolver espécie/sprite de cada membro/célula; no bailout, não.
vi.mock('../../src/config/spriteBase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/config/spriteBase')>();
  return { ...actual, spriteUrl: vi.fn(actual.spriteUrl) };
});
vi.mock('../../src/data/pokemon', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/data/pokemon')>();
  return { ...actual, speciesById: vi.fn(actual.speciesById) };
});

const spriteUrlMock = vi.mocked(spriteUrl);
const speciesByIdMock = vi.mocked(speciesById);

/**
 * Performance rev24: o tick de 100 ms troca o objeto `state` inteiro.
 * Equipe/Box e Pokédex são memoizados pelas fatias que realmente leem,
 * então HP do inimigo caindo não pode reconstruir Box/grade — mas uma
 * captura/membro novo tem que aparecer na hora.
 */
function baseState(overrides: Partial<GameState> = {}): GameState {
  const started = chooseStarter(newGame(0), 4, seededRng(42), 0);
  return {
    ...started,
    money: 0,
    team: [{ speciesId: 6, level: 50, xp: 0, shiny: false }],
    box: Array.from({ length: 60 }, (_, i) => ({
      speciesId: (i % 151) + 1,
      level: 10,
      xp: 0,
      shiny: false,
    })),
    slotsUnlocked: 1,
    partnerIndex: 0,
    totalCaptures: 61,
    dexSeen: [4, 6, 25],
    dexCaught: [4, 6],
    dexShiny: [],
    inventory: { ...started.inventory, 'poke-ball': 10, 'rare-candy': 0 },
    enemy: { speciesId: 16, hp: 100, maxHp: 100, shiny: false, level: 5, boss: false },
    ...overrides,
  };
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('render seletivo — painéis pesados fora do tick', () => {
  it('Equipe/Box não re-renderiza quando só HP, dinheiro irrelevante e Pokébolas mudam', () => {
    const state = baseState();
    const view = render(<TeamPanel state={state} />);
    expect(screen.getByText('Caixa (60)')).toBeTruthy();
    speciesByIdMock.mockClear();

    // Tick típico de DPS: mesmo time/Box (referências preservadas pelo
    // motor), HP menor, ₽ subindo sem cruzar o custo do slot e uma
    // Pokébola gasta — nada disso muda o que a Equipe mostra.
    const ticked: GameState = {
      ...state,
      money: state.money + 25,
      inventory: { ...state.inventory, 'poke-ball': 9 },
      enemy: { ...state.enemy, hp: 40 },
      lastSeenAt: state.lastSeenAt + 100,
    };
    view.rerender(<TeamPanel state={ticked} />);
    // Só o comparador consulta a evolução do time (1 membro); os 60 da
    // Box não são resolvidos de novo.
    expect(speciesByIdMock.mock.calls.length).toBeLessThanOrEqual(state.team.length);
    expect(screen.getByText('Caixa (60)')).toBeTruthy();

    // Mudança relevante (membro novo na Box) atualiza na hora.
    const captured: GameState = {
      ...ticked,
      box: [...ticked.box, { speciesId: 133, level: 12, xp: 0, shiny: true }],
      totalCaptures: ticked.totalCaptures + 1,
    };
    speciesByIdMock.mockClear();
    view.rerender(<TeamPanel state={captured} />);
    expect(speciesByIdMock.mock.calls.length).toBeGreaterThan(captured.box.length);
    expect(screen.getByText('Caixa (61)')).toBeTruthy();
  });

  it('Equipe re-renderiza quando Rare Candy aparece (ação visível nova)', () => {
    const state = baseState();
    const view = render(<TeamPanel state={state} />);
    expect(screen.queryByRole('button', { name: /Candy/ })).toBeNull();

    view.rerender(
      <TeamPanel
        state={{ ...state, inventory: { ...state.inventory, 'rare-candy': 2 } }}
      />,
    );
    // Nome acessível muda com o PR #30 ("Usar Rare Candy em X (restam 2)");
    // aceitar os dois mantém o teste verde sozinho e na fila combinada.
    expect(
      screen.getByRole('button', { name: /Candy ×2|Rare Candy.*restam 2/ }),
    ).toBeTruthy();
  });

  it('Pokédex não re-renderiza no tick, mas registra captura nova', () => {
    const state = baseState();
    const onSelect = vi.fn();
    const view = render(<DexPanel state={state} onSelect={onSelect} />);
    expect(screen.getByText(/Capturados: 2\/151/)).toBeTruthy();
    spriteUrlMock.mockClear();

    view.rerender(
      <DexPanel
        state={{ ...state, enemy: { ...state.enemy, hp: 10 }, money: 999 }}
        onSelect={onSelect}
      />,
    );
    expect(spriteUrlMock).not.toHaveBeenCalled();

    view.rerender(
      <DexPanel
        state={{ ...state, dexCaught: [...state.dexCaught, 25] }}
        onSelect={onSelect}
      />,
    );
    expect(spriteUrlMock).toHaveBeenCalled();
    expect(screen.getByText(/Capturados: 3\/151/)).toBeTruthy();

    // Seleção continua funcionando depois dos bailouts.
    const pikachu = [...view.container.querySelectorAll('.dex-cell')].find((cell) =>
      cell.textContent?.includes('Pikachu'),
    );
    fireEvent.click(pikachu as Element);
    expect(onSelect).toHaveBeenCalledWith(25);
  });

  it('PokemonSprite memoizado não re-renderiza com as mesmas props', () => {
    const view = render(<PokemonSprite speciesId={25} size={48} alt="Pikachu" />);
    spriteUrlMock.mockClear();
    view.rerender(<PokemonSprite speciesId={25} size={48} alt="Pikachu" />);
    expect(spriteUrlMock).not.toHaveBeenCalled();

    view.rerender(<PokemonSprite speciesId={26} size={48} alt="Raichu" />);
    expect(spriteUrlMock).toHaveBeenCalled();
    expect(screen.getByAltText('Raichu')).toBeTruthy();
  });

  it('Box fora da tela tem contenção de pintura sem sair do DOM', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    expect(css).toMatch(
      /\.box-member \{\s*content-visibility: auto;\s*contain-intrinsic-size: auto 96px;\s*\}/,
    );
  });
});
