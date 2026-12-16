import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Revisão 4 — o ")" restante era a cunha de sombra do sprite do
// databox; topo colado. Trava a correção no CSS final e no vendor.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const revisao4 = css.slice(css.indexOf('Revisão 4'));
const vendor = readFileSync(new URL('../../scripts/vendor_ui_sprites.py', import.meta.url), 'utf8');

describe('revisão 4 — databox sem cunha e respiro no topo', () => {
  it('databox recortado no corpo da placa, sombra abraçando sem deslocamento lateral', () => {
    expect(vendor).toContain('"databox-foe.png": (0, 0, 92, 24)');
    expect(vendor).toContain('"databox-partner.png": (8, 0, 100, 32)');
    expect(revisao4).toContain('aspect-ratio: 92 / 24');
    expect(revisao4).toContain('aspect-ratio: 92 / 32');
    expect(revisao4).toContain('drop-shadow(0 4px 0');
    expect(revisao4).not.toContain('drop-shadow(5px');
  });

  it('respiro superior generoso desktop e mobile', () => {
    expect(revisao4).toContain('.game-shell { margin-top: 40px; padding: 34px 22px 20px; gap: 24px; }');
    expect(revisao4).toContain('.enemy-plate { top: 40px; left: 28px; }');
    expect(revisao4).toContain('.stage-route-card { top: 40px; right: 28px; }');
    expect(revisao4).toContain('.enemy-plate { top: 32px; left: 16px; }');
  });
});
