import { describe, expect, it } from 'vitest';
import { spriteBaseFrom, spriteUrl } from '../../src/config/spriteBase';
import { EMBEDDED_SPRITES } from '../../src/data/embeddedSprites';
import { SPRITE_DATA } from '../../src/data/spriteData';

describe('spriteBaseFrom', () => {
  it('remove o sufixo v2/ da base publicada (sprites vivem na raiz)', () => {
    expect(spriteBaseFrom('/pokeclicker-expedition/v2/')).toBe('/pokeclicker-expedition/');
  });
  it('mantém base local/standalone', () => {
    expect(spriteBaseFrom('/')).toBe('/');
    expect(spriteBaseFrom(undefined)).toBe('/');
  });
});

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

  it('runtime de costas/shiny: 170 + 170, IDs 1–151, bytes iguais ao SPRITE_DATA', () => {
    // fase5 valida o SPRITE_DATA, mas quem serve o runtime é o
    // EMBEDDED_SPRITES via spriteUrl — travar cobertura e bytes aqui.
    const keys = Object.keys(EMBEDDED_SPRITES);
    const back = keys.filter((k) => /^pokemon\/back\/\d+\.png$/.test(k));
    const shinyBack = keys.filter((k) => /^pokemon\/back\/shiny\/\d+\.png$/.test(k));
    expect(back).toHaveLength(170);
    expect(shinyBack).toHaveLength(170);
    for (let id = 1; id <= 151; id++) {
      expect(back).toContain(`pokemon/back/${id}.png`);
      expect(shinyBack).toContain(`pokemon/back/shiny/${id}.png`);
    }
    for (const path of [...back, ...shinyBack]) {
      expect(spriteUrl(path), path).toBe(EMBEDDED_SPRITES[path]);
      expect(EMBEDDED_SPRITES[path], path).toBe(SPRITE_DATA[`sprites/${path}`]);
    }
  });
});
