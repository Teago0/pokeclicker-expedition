import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Revisão 7 — Thiago: "essa bolinha ficou estranha. De onde veio
// isso?" A tampa circular da revisão 6 sai; ponta arredondada só
// pela máscara, com preenchimento contínuo sob ela.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const revisao7 = css.slice(css.indexOf('Revisão 7'));

describe('revisão 7 — sem bolinha na ponta da barra HP', () => {
  it('nenhuma tampa circular ::after no clip do HP', () => {
    expect(css).not.toContain('.plate-hp-clip::after');
  });

  it('preenchimento contínuo translúcido sob a máscara, por faixa', () => {
    expect(revisao7).toContain('.plate-hp-clip::before {');
    expect(revisao7).toContain('left: 17cqw;');
    expect(revisao7).toContain('rgb(88 200 84 / 0.55)');
    expect(revisao7).toContain('.plate-hp-bar.is-mid .plate-hp-clip::before');
    expect(revisao7).toContain('.plate-hp-bar.is-low .plate-hp-clip::before');
  });

  it('máscara arredondada da revisão 6 permanece', () => {
    expect(css).toContain('border-radius: 3px 999px 999px 3px;');
    expect(css).toContain('border-radius: 0 999px 999px 0;');
  });
});
