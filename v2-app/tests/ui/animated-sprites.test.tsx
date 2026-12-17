// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PokemonSprite } from '../../src/ui/components';
import {
  ANIMATED_DIMS_BACK,
  ANIMATED_DIMS_FRONT,
  hasAnimatedSprite,
} from '../../src/data/animatedSprites';

/**
 * Revisão 24: o GIF animado vem de `anim/*.txt` (base64 sob demanda →
 * blob URL), não de `sprites/pokemon/animated/*.gif` por caminho — essa
 * árvore não é publicada e dava 404 (revisões 22/23). Até o GIF chegar
 * (ou se ele falhar), o PNG estático embutido (SPRITE_DATA) assume.
 */
const GIF_B64 = 'R0lGODlhAQABAAAAACw='; // GIF89a mínimo (loader confere `GIF8`)

function mockReducedMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

function mockAnimFetch() {
  const fetchMock = vi.fn(async () => ({ ok: true, status: 200, text: async () => GIF_B64 }));
  vi.stubGlobal('fetch', fetchMock);
  URL.createObjectURL = vi.fn(() => 'blob:anim-gif');
  return fetchMock;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('sprites animados Gen V (anim/*.txt — revisão 24)', () => {
  it('cobertura completa: 170 frente + 170 costas (Kanto, Steelix/Scizor, Megas)', () => {
    expect(Object.keys(ANIMATED_DIMS_FRONT)).toHaveLength(170);
    expect(Object.keys(ANIMATED_DIMS_BACK)).toHaveLength(170);
    for (const id of [1, 151, 208, 212, 10033, 10034, 10090]) {
      expect(hasAnimatedSprite(id, false)).toBe(true);
      expect(hasAnimatedSprite(id, true)).toBe(true);
    }
    expect(hasAnimatedSprite(99999, false)).toBe(false);
  });

  it('inimigo busca anim/<id>.txt; parceiro anim/back/; shiny anim/shiny/', async () => {
    mockReducedMotion(false);
    const fetchMock = mockAnimFetch();
    const { container, rerender } = render(
      <PokemonSprite speciesId={25} size={168} alt="Pikachu" anchored animated />,
    );
    // Antes do GIF chegar: PNG estático embutido, nunca imagem quebrada.
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    await waitFor(() =>
      expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:anim-gif'),
    );
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('anim/25.txt'));
    expect(container.querySelector('img')?.className).toContain('is-animated');
    expect(container.querySelector('img')?.getAttribute('data-animated')).toBe('true');

    rerender(<PokemonSprite speciesId={6} back size={156} alt="Charizard" anchored animated />);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('anim/back/6.txt')),
    );

    rerender(<PokemonSprite speciesId={25} shiny size={168} alt="Pikachu" anchored animated />);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('anim/shiny/25.txt')),
    );
    await waitFor(() =>
      expect(container.querySelector('img')?.className).toContain('is-animated'),
    );
    // Shiny animado é a cor real: sem filtro hue-rotate do estático.
    expect(container.querySelector('img')?.className).not.toContain('is-shiny');

    rerender(<PokemonSprite speciesId={6} back shiny size={156} alt="Charizard" anchored animated />);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('anim/back/shiny/6.txt')),
    );
    expect(container.querySelector('img')?.getAttribute('src')).not.toContain(
      'sprites/pokemon/animated',
    );
  });

  it('sem a prop animated continua estático (painéis/Pokédex leves)', () => {
    mockReducedMotion(false);
    const fetchMock = mockAnimFetch();
    const { container } = render(<PokemonSprite speciesId={25} size={48} alt="Pikachu" />);
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('prefers-reduced-motion usa sprite estático e não busca GIF', () => {
    mockReducedMotion(true);
    const fetchMock = mockAnimFetch();
    const { container } = render(
      <PokemonSprite speciesId={25} size={168} alt="Pikachu" anchored animated />,
    );
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    expect(img?.className).not.toContain('is-animated');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('forma sem GIF não busca anim; GIF que falha cai para o estático', async () => {
    mockReducedMotion(false);
    const fetchMock = mockAnimFetch();
    const { container, rerender } = render(
      <PokemonSprite speciesId={99999} size={168} alt="?" anchored animated />,
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container.querySelector('img')?.className).not.toContain('is-animated');

    rerender(<PokemonSprite speciesId={25} size={168} alt="Pikachu" anchored animated />);
    await waitFor(() =>
      expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:anim-gif'),
    );
    fireEvent.error(container.querySelector('img') as HTMLImageElement);
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
  });

  it('anim/*.txt inválido (fallback SPA/HTML) mantém o PNG estático', async () => {
    mockReducedMotion(false);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, status: 200, text: async () => '<html>spa</html>' })),
    );
    URL.createObjectURL = vi.fn(() => 'blob:nunca');
    const { container } = render(
      <PokemonSprite speciesId={4} size={168} alt="Charmander" anchored animated />,
    );
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    expect(container.querySelector('img')?.className).not.toContain('is-animated');
  });
});
