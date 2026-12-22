import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Unslop item 1 (21/12/2026): nome quebrando no cartão da Equipe.
// A lista em 2 colunas dentro do painel lateral de ~392px deixava ~84px
// para o texto (ícone 56px + padding/gaps); "Charmeleon" a 16px precisa
// de ~105px e quebrava, com o cartão alto/estreito. A correção (1 coluna,
// como no mobile) precisa vir DEPOIS da regra de 2 colunas para vencer a
// cascata — mesmo padrão da correção da rev26.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');

describe('Equipe em uma coluna (Unslop item 1)', () => {
  it('última regra de colunas da lista é coluna única, após a de 2 colunas', () => {
    const twoColumns = css.lastIndexOf('grid-template-columns: repeat(2, minmax(0, 1fr))');
    const fix = css.lastIndexOf('.team-list {\n  grid-template-columns: minmax(0, 1fr);');
    expect(twoColumns).toBeGreaterThan(-1);
    expect(fix).toBeGreaterThan(twoColumns);
  });

  it('nenhuma regra posterior volta a lista para 2 colunas', () => {
    const fix = css.lastIndexOf('.team-list {\n  grid-template-columns: minmax(0, 1fr);');
    expect(css.slice(fix)).not.toContain('repeat(2');
  });
});
