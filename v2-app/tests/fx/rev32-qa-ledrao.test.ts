import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../../src/App.tsx', import.meta.url), 'utf8');

describe('QA ledrão rev31 (revisão 32)', () => {
  it('alt do sprite inimigo é o nome da espécie', () => {
    expect(app).toContain('speciesId={enemy.id} shiny={state.enemy.shiny} size={168} alt={enemy.name}');
  });

  it('placa de rota não sobrepõe o databox em 761–960px', () => {
    const fix = css.slice(css.indexOf('QA ledrão rev31'));
    expect(fix).toContain('@media (min-width: 761px) and (max-width: 960px)');
    expect(fix).toContain('.stage-route-card { top: auto; bottom: 14px; right: 10px; width: min(56%, 224px); max-width: min(56%, 224px); }');
  });
});
