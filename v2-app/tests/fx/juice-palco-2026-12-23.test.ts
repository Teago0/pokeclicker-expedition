import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Protótipo fase 1 (23/12/2026): bloco de juice depois do palco do
// ledrão no app.css. Garante entrada do inimigo, dano na cor do tipo,
// HP baixo pulsante e desligamento em reduced-motion, sem apagar o
// bloco do palco que vem antes.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../../src/App.tsx', import.meta.url), 'utf8');

describe('juice do palco (fase 1)', () => {
  it('bloco de juice vem depois do bloco do palco Kanto Vivo', () => {
    const palco = css.indexOf('Protótipo fase 1 — palco Kanto Vivo');
    const juice = css.indexOf('Protótipo fase 1 — juice/apresentação');
    expect(palco).toBeGreaterThan(-1);
    expect(juice).toBeGreaterThan(palco);
  });

  it('inimigo entra deslizando e dano usa a cor do tipo', () => {
    expect(css).toContain('@keyframes enemy-enter-juice');
    expect(css).toContain('color: var(--floater-color, #fff7ae)');
    expect(app).toContain('enemy-shake enemy-enter');
    expect(app).toContain('TYPE_COLORS[speciesById(partnerNow.speciesId).types[0]]');
  });

  it('placa de rota mobile quebra o título em vez de vazar do palco', () => {
    const fix = css.slice(css.indexOf('placa de madeira cortada no mobile'));
    expect(fix).toContain('width: min(56%, 224px)');
    expect(fix).toContain('.stage-route-card .stage-route');
    expect(fix).toContain('white-space: normal');
  });

  it('reduced-motion desliga as animações novas', () => {
    const juice = css.slice(css.indexOf('Protótipo fase 1 — juice/apresentação'));
    expect(juice).toContain('@media (prefers-reduced-motion: reduce)');
    expect(juice).toContain('.enemy-enter,');
    expect(juice).toContain('animation: none !important');
  });
});
