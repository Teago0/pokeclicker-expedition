import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Revisão 17 — print do Thiago: cabeçalho "EQUIPE 5/5 slots" flutuando
// sobre o primeiro card ao rolar o painel (selo PARCEIRO cortado).
// Causa: .panel-head sticky dentro do .panel rolável.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const revisao17 = css.slice(css.indexOf('Revisão 17'));

describe('revisão 17 — cabeçalho de painel não cobre cards', () => {
  it('panel-head e subtítulo do Menu não são mais sticky', () => {
    expect(revisao17).toContain('.panel-head { position: static; }');
    expect(revisao17).toContain('.menu-section > .panel-subtitle { position: static; }');
    expect(revisao17).not.toContain('position: sticky');
  });

  it('bloco da revisão 17 é o último do app.css (vence o sticky antigo)', () => {
    expect(revisao17).toContain('.panel-wrap::after');
    expect(revisao17).toContain('::-webkit-scrollbar-thumb');
    expect(revisao17).toContain('scrollbar-color: #c9a227 #f1e5c6;');
  });
});
