import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Revisão 3 — palco escurecido (feedback do Thiago, 2026-12-16).
// O véu do cenário e a sombra interna escura lavavam/escureciam o
// fundo. Este teste trava a correção no CSS final (última regra vence).
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const revisao3 = css.slice(css.indexOf('Revisão 3'));

describe('revisão 3 — palco claro, sem véu escurecendo', () => {
  it('véu do cenário desligado', () => {
    expect(revisao3).toContain('.stage-scenery::before');
    expect(revisao3).toContain('.stage-scenery::after { display: none; }');
  });

  it('palco sem sombra interna escura nem luz branca lavando', () => {
    const stageRule = revisao3.match(/\.stage \{\n  box-shadow:([^}]+)\}/)?.[1] ?? '';
    expect(stageRule).not.toContain('inset 0 -');
    expect(stageRule).not.toContain('rgb(10 30 18');
    expect(stageRule).not.toContain('rgb(255 255 255 / 0.14)');
  });

  it('fundo da grama é turquesa vivo das referências', () => {
    expect(revisao3).toContain('#3fd2c0');
    expect(revisao3).toContain('#7cc95e');
  });
});
