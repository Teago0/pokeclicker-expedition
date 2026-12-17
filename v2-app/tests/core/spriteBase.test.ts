import { describe, expect, it } from 'vitest';
import { spriteBaseFrom } from '../../src/config/spriteBase';

describe('spriteBaseFrom', () => {
  it('remove o sufixo v2/ da base publicada (sprites vivem na raiz)', () => {
    expect(spriteBaseFrom('/pokeclicker-expedition/v2/')).toBe('/pokeclicker-expedition/');
  });
  it('mantém base local/standalone', () => {
    expect(spriteBaseFrom('/')).toBe('/');
    expect(spriteBaseFrom(undefined)).toBe('/');
  });
});

import { spriteUrl } from '../../src/config/spriteBase';

describe('spriteUrl (revisão 23 — subconjuntos ausentes na raiz)', () => {
  it('costas, ícones de aba e databox vêm embutidos (sem 404 em /v2/)', () => {
    for (const path of [
      'pokemon/back/4.png',
      'pokemon/back/shiny/4.png',
      'ui/party-ball.png',
      'ui/bag.png',
      'ui/databox-foe.png',
      'ui/databox-partner.png',
      'ui-items/town-map.png',
      'ui-items/vs-seeker.png',
      'icons/16.png',
      'badges/1.png',
      'types/10.png',
    ]) {
      expect(spriteUrl(path), path).toMatch(/^data:image\/png;base64,/);
    }
  });
  it('frente também vem embutida (standalone sem depender da raiz)', () => {
    expect(spriteUrl('pokemon/4.png')).toMatch(/^data:image\/png;base64,/);
  });
});
