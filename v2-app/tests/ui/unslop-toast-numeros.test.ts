import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatDecimal, formatMoney } from '../../src/ui/format';

// Unslop (18/12/2026): números em formato misto (₽ 2.746.357 com ponto de
// milhar vs DPS 120.8 com ponto decimal) e toast sobre o botão Mega.
describe('unslop — toast e números (18/12/2026)', () => {
  it('decimal pt-BR com vírgula, no mesmo padrão do dinheiro', () => {
    expect(formatDecimal(120.8)).toBe('120,8');
    expect(formatDecimal(5)).toBe('5,0');
    expect(formatDecimal(1234.56)).toBe('1.234,6');
    expect(formatMoney(2746357)).toBe('2.746.357');
  });

  it('nenhum toFixed(1) visível sobra em App/panels', () => {
    for (const file of ['../../src/App.tsx', '../../src/ui/panels.tsx']) {
      const source = readFileSync(new URL(file, import.meta.url), 'utf8');
      expect(source).not.toContain('.toFixed(1)');
      expect(source).toContain('formatDecimal');
    }
  });

  it('toast sobe para fora da grade de comandos, após o bottom da rev24', () => {
    const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
    const rev24 = css.lastIndexOf('bottom: 76px');
    const fix = css.lastIndexOf('.stage-notices, .stage.is-boss .stage-notices {\n  bottom: 220px;');
    expect(rev24).toBeGreaterThan(-1);
    expect(fix).toBeGreaterThan(rev24);
  });

  it('multiplicadores da Sincronia e chips de buff com vírgula (QA rev28)', () => {
    expect(formatDecimal(2.5)).toBe('2,5');
    expect(formatDecimal(1.8)).toBe('1,8');
    const app = readFileSync(new URL('../../src/App.tsx', import.meta.url), 'utf8');
    expect(app).not.toContain('${BALANCE.synchrony.damageMultiplier}×');
    expect(app).not.toContain('${BALANCE.synchrony.moneyMultiplier}×');
    expect(app).toContain('formatDecimal(BALANCE.synchrony.damageMultiplier)');
    expect(app).toContain('formatDecimal(mult)');
  });
});
