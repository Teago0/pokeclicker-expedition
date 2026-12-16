import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/app.css', 'utf8');
const revisao9 = css.slice(css.indexOf('Revisão 9'));

describe('revisão 9 — faixa do topo e textos cortados', () => {
  it('remove a faixa colorida decorativa do topo da carcaça', () => {
    expect(revisao9).toContain(".game-shell::before { content: none; display: none; }");
  });

  it('nome do databox sem clip à esquerda e com folga interna', () => {
    expect(revisao9).toContain('.databox-content { padding-left: 30px; }');
    expect(revisao9).toContain('overflow: visible; text-overflow: clip;');
  });

  it('botões do HUD e abas sem texto cortado', () => {
    expect(revisao9).toContain('.hud-feature { flex: none; min-width: max-content; }');
    expect(revisao9).toContain('.hud-feature-text strong, .hud-feature-text small { white-space: nowrap; }');
    expect(revisao9).toContain('.angular-tab { overflow: visible; text-overflow: clip; white-space: nowrap; }');
  });
});
