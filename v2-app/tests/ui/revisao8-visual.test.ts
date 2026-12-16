import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles/app.css', 'utf8');
const revisao8 = css.slice(css.indexOf('Revisão 8'));

describe('revisão 8 — layout sem scroll', () => {
  it('carcaça não força 100dvh + margem e palco usa altura fluida', () => {
    expect(revisao8).toContain('.game-shell {\n  min-height: 0;');
    expect(revisao8).toContain('margin: 10px auto;');
    expect(revisao8).toContain('height: clamp(306px, calc(100dvh - 462px), 540px);');
    expect(revisao8).toContain('height: clamp(252px, calc(100dvh - 612px), 360px);');
  });

  it('mantém respiro interno do databox sem voltar ao gap externo gigante', () => {
    expect(revisao8).toContain('.enemy-plate { top: 28px; left: 24px; }');
    expect(revisao8).toContain('.enemy-plate { top: 24px; left: 16px; }');
    expect(revisao8).not.toContain('margin-top: 88px');
    expect(revisao8).not.toContain('.plate-hp-clip::after');
  });
});
