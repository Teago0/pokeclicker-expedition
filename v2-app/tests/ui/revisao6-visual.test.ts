import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Revisão 6 — Thiago aprovou o databox ampliado e pediu descolar
// ainda mais da parte de cima + arredondar o fim da barra de HP,
// que terminava reta no recorte por largura do sprite.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const revisao6 = css.slice(css.indexOf('Revisão 6'));

describe('revisão 6 — ponta arredondada da barra HP e respiro superior', () => {
  it('trilho e preenchimento terminam arredondados, sem corte reto', () => {
    expect(revisao6).toContain('.plate-hp-bar {');
    expect(revisao6).toContain('overflow: hidden;');
    expect(revisao6).toContain('border-radius: 3px 999px 999px 3px;');
    expect(revisao6).toContain('.plate-hp-clip {');
    expect(revisao6).toContain('border-radius: 0 999px 999px 0;');
    expect(revisao6).toContain('.plate-hp-fill-img {');
    // A tampa circular ::after da revisão 6 foi removida na revisão 7
    // (Thiago achou a bolinha estranha); ver revisao7-visual.test.ts.
    expect(css).not.toContain('.plate-hp-clip::after');
  });

  it('respiro superior adicional desktop e mobile', () => {
    expect(revisao6).toContain('.game-shell { margin-top: 88px; padding-top: 56px; }');
    expect(revisao6).toContain('.enemy-plate { top: 88px; }');
    expect(revisao6).toContain('.stage-route-card { top: 88px; }');
    expect(revisao6).toContain('.game-shell { margin-top: 56px; padding-top: 48px; }');
    expect(revisao6).toContain('.enemy-plate { top: 68px; }');
    expect(revisao6).toContain('.databox-content { padding-top: 10px; }');
  });

  it('não reintroduz véu escuro sobre o palco', () => {
    expect(revisao6).not.toContain('rgb(20 24 36 / 0.28)');
    expect(css).toContain('.capture-fx { background: transparent; }');
  });
});
