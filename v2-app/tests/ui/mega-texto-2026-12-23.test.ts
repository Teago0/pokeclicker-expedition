import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Texto do botão Mega (23/12/2026, print do Thiago): is-ready herdou
// texto creme (#fffbe6) da rodada de fundo roxo; com o fundo creme da
// rodada Gen III, virou creme sobre creme (contraste ~1,0). A correção
// final do CSS põe violeta escuro (#4c1d95, contraste ~10,7 sobre o
// creme) e precisa continuar depois das regras antigas.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const fixStart = css.lastIndexOf('Texto do botão Mega legível');
const fix = css.slice(fixStart);

describe('texto do botão Mega Evoluir legível', () => {
  it('correção vem depois do texto creme antigo', () => {
    // Autobola usa o mesmo creme depois; o que importa é a correção vir
    // depois das regras antigas do Mega (creme sobre creme).
    expect(fixStart).toBeGreaterThan(css.indexOf('.command-mega.is-ready'));
    expect(fix).toContain('.command-grid .command-mega.is-active:disabled');
  });

  it('pronto em violeta escuro sobre creme, sub legível', () => {
    expect(fix).toContain('.command-grid .command-mega.is-ready');
    expect(fix).toContain('color: #4c1d95;');
    expect(fix).toContain('color: #5b21b6;');
  });

  it('ativo em creme claro sobre o fundo roxo escuro (não violeta escuro)', () => {
    // Cross-review ledrão na integração rev31: is-active tem fundo
    // roxo escuro próprio; texto #4c1d95 sumiria nele.
    expect(fix).toContain('.command-grid .command-mega.is-active');
    expect(fix).toContain('color: #fff7d6;');
    expect(fix).toContain('color: #ede9fe;');
  });

  it('desabilitado não cai no cinza lavado', () => {
    expect(fix).toContain('.command-grid .command-mega:disabled');
    expect(fix).toContain('color: #6d28d9;');
  });
});
