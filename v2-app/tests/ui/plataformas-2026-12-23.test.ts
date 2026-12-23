import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Plataformas menores (23/12/2026, print do Thiago): a elipse estava
// ~1,9× a caixa do sprite no desktop (308/296px para caixa 168/156px)
// e encostando uma na outra no mobile (196/190px num palco de 352px).
// A correção é o bloco final do CSS; ele precisa continuar sendo a
// última palavra sobre largura/altura das plataformas para vencer a
// cascata das rodadas anteriores.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const fixStart = css.lastIndexOf('Plataformas menores e centradas');
const fix = css.slice(fixStart);

describe('plataformas menores e centradas', () => {
  it('bloco de correção existe e é posterior às elipses grandes', () => {
    expect(fixStart).toBeGreaterThan(css.lastIndexOf('width: 308px'));
    expect(fixStart).toBeGreaterThan(css.lastIndexOf('width: 296px'));
  });

  it('desktop: elipse ~1,4× a caixa do sprite, não 1,9×', () => {
    expect(fix).toContain('.enemy-platform { width: 232px; height: 58px; }');
    expect(fix).toContain('.partner-platform { width: 220px; height: 55px; }');
  });

  it('chefe/ginásio acompanha, sem voltar ao tamanho antigo', () => {
    expect(fix).toContain('.stage.is-boss .enemy-platform { width: 224px; height: 56px; }');
    expect(fix).toContain('.stage.is-boss .partner-platform { width: 216px; height: 54px; }');
  });

  it('mobile: plataformas cabem no palco sem se cruzar', () => {
    expect(fix).toContain('.enemy-platform { width: 164px; height: 42px; }');
    expect(fix).toContain('.partner-platform { width: 158px; height: 40px; }');
    // 164 + 158 = 322px < palco mobile de ~352px: sobra respiro entre elas.
    expect(164 + 158).toBeLessThan(352);
  });

  it('nenhuma regra posterior reengorda a plataforma', () => {
    expect(fix).not.toMatch(/width: (2[5-9]\d|3\d\d)px/);
  });
});
