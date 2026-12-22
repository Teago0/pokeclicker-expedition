// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PokemonSprite } from '../../src/ui/components';
import {
  ANIMATED_DIMS_BACK,
  ANIMATED_DIMS_FRONT,
  hasAnimatedSprite,
} from '../../src/data/animatedSprites';

function mockReducedMotion(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

// GIF animado vem de anim/*.txt (base64) sob demanda, como antes da
// revisão 21: fetch mockado devolve um GIF mínimo e o blob URL carrega
// o caminho pedido para a asserção.
const GIF_B64 = 'R0lGODlhAQABAAAAADs=';
function mockAnimFetch() {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, text: async () => GIF_B64, url })));
  URL.createObjectURL = vi.fn(() => 'blob:anim-gif');
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('sprites animados Gen V', () => {
  it('cobertura completa: 170 frente + 170 costas (Kanto, Steelix/Scizor, Megas)', () => {
    expect(Object.keys(ANIMATED_DIMS_FRONT)).toHaveLength(170);
    expect(Object.keys(ANIMATED_DIMS_BACK)).toHaveLength(170);
    for (const id of [1, 151, 208, 212, 10033, 10034, 10090]) {
      expect(hasAnimatedSprite(id, false)).toBe(true);
      expect(hasAnimatedSprite(id, true)).toBe(true);
    }
    expect(hasAnimatedSprite(99999, false)).toBe(false);
  });

  it('inimigo usa GIF frontal; parceiro usa GIF de costas; shiny usa GIF shiny', async () => {
    mockReducedMotion(false);
    mockAnimFetch();
    const { container, rerender } = render(
      <PokemonSprite speciesId={25} size={168} alt="Pikachu" anchored animated />,
    );
    let img = container.querySelector('img');
    await waitFor(() => expect(img?.getAttribute('data-animated')).toBe('true'));
    expect(img?.getAttribute('src')).toContain('blob:');
    expect(img?.className).toContain('is-animated');
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('anim/25.txt'));

    rerender(<PokemonSprite speciesId={6} back size={156} alt="Charizard" anchored animated />);
    img = container.querySelector('img');
    await waitFor(() => expect(img?.getAttribute('data-animated')).toBe('true'));
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('anim/back/6.txt'));

    rerender(<PokemonSprite speciesId={25} shiny size={168} alt="Pikachu" anchored animated />);
    img = container.querySelector('img');
    await waitFor(() => expect(img?.getAttribute('data-animated')).toBe('true'));
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('anim/shiny/25.txt'));
    // Shiny animado é a cor real: sem filtro hue-rotate do estático.
    expect(img?.className).not.toContain('is-shiny');

    rerender(<PokemonSprite speciesId={6} back shiny size={156} alt="Charizard" anchored animated />);
    await waitFor(() =>
      expect(container.querySelector('img')?.getAttribute('data-animated')).toBe('true'),
    );
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('anim/back/shiny/6.txt'));
  });

  it('sem a prop animated continua estático (painéis/Pokédex leves)', () => {
    mockReducedMotion(false);
    const { container } = render(<PokemonSprite speciesId={25} size={48} alt="Pikachu" />);
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
  });

  it('prefers-reduced-motion usa sprite estático', () => {
    mockReducedMotion(true);
    const { container } = render(
      <PokemonSprite speciesId={25} size={168} alt="Pikachu" anchored animated />,
    );
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    expect(img?.className).not.toContain('is-animated');
  });

  it('forma sem GIF cai para o estático; GIF que falha também', async () => {
    mockReducedMotion(false);
    mockAnimFetch();
    const { container, rerender } = render(
      <PokemonSprite speciesId={99999} size={168} alt="?" anchored animated />,
    );
    expect(container.querySelector('img')?.getAttribute('src')).toContain(
      'sprites/pokemon/99999.png',
    );

    rerender(<PokemonSprite speciesId={25} size={168} alt="Pikachu" anchored animated />);
    const img = container.querySelector('img') as HTMLImageElement;
    await waitFor(() => expect(img.getAttribute('data-animated')).toBe('true'));
    fireEvent.error(img);
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
  });

  it('hotfix rev28: fetch do GIF falhando, PNG estático sem padding proporcional', async () => {
    mockReducedMotion(false);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 404, text: async () => '' })),
    );
    // Espécie pequena (Pidgey): com o bug, o padding do GIF encolhia o PNG.
    const { container } = render(
      <PokemonSprite speciesId={16} size={168} alt="Pidgey" anchored animated />,
    );
    const img = container.querySelector('img') as HTMLImageElement;
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(img.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    expect(img.getAttribute('data-animated')).toBeNull();
    expect(img.style.padding).toBe('');
  });
});
