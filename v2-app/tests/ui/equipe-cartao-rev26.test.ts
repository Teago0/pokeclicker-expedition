import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Regressão QA rev26 (18/12/2026): o cartão da Equipe renderizava com o
// texto vertical, um caractere por linha. O grid final do .member-card
// (46px + 1fr) assumia filhos diretos ícone+info, mas o filho real é o
// botão .member-select, que caía na coluna de 46px. A correção precisa
// vir DEPOIS desse override no CSS para vencer a cascata.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');

describe('cartão da Equipe (QA rev26)', () => {
  it('botão de seleção ocupa a largura toda do cartão, após o override de grid', () => {
    const gridOverride = css.lastIndexOf('.member-card { display: grid;');
    const fix = css.lastIndexOf('.member-card > .member-select');
    expect(gridOverride).toBeGreaterThan(-1);
    expect(fix).toBeGreaterThan(gridOverride);
    const rule = css.slice(fix, css.indexOf('}', fix));
    expect(rule).toContain('grid-column: 1 / -1');
    expect(rule).toContain('width: 100%');
  });
});
