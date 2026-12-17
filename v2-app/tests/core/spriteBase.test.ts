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
