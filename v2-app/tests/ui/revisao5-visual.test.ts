import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Revisão 5 — notch do canto do databox (o ")" do print ampliado) e
// topo colado pela terceira vez: canto fechado via espelho da borda
// esquerda no vendor + respiro bem maior no CSS final.
const css = readFileSync(new URL('../../src/styles/app.css', import.meta.url), 'utf8');
const revisao5 = css.slice(css.indexOf('Revisão 5'));
const vendor = readFileSync(new URL('../../scripts/vendor_ui_sprites.py', import.meta.url), 'utf8');

describe('revisão 5 — databox sem notch e topo descolado', () => {
  it('borda direita do databox espelhada da esquerda limpa', () => {
    expect(vendor).toContain('POST_MIRROR_RIGHT_EDGE = {"databox-foe.png", "databox-partner.png"}');
  });

  it('respiro superior bem maior desktop e mobile', () => {
    expect(revisao5).toContain('.game-shell { margin-top: 72px; padding: 48px 24px 24px; gap: 32px; }');
    expect(revisao5).toContain('.enemy-plate { top: 72px; left: 32px; }');
    expect(revisao5).toContain('.stage-route-card { top: 72px; right: 32px; }');
    expect(revisao5).toContain('.enemy-plate { top: 56px; left: 18px; }');
  });
});

// --- Revisão 5 (cont.): rail TIME e floater +₽ ---
// 2) "Charmander" cortava na borda do card do rail; 3) o floater de
// recompensa nascia sobre os números de HP do databox no mobile.
import { inflateSync } from 'node:zlib';

const app = readFileSync(new URL('../../src/App.tsx', import.meta.url), 'utf8');
import { SPRITE_DATA } from '../../src/data/spriteData';

/** Decodificador PNG mínimo (RGBA 8-bit, sem interlace) p/ pixels reais. */
function readPngPixels(dataUri: string): { width: number; height: number; pixel: (x: number, y: number) => number[] } {
  const buf = Buffer.from(dataUri.split(',')[1], 'base64');
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  for (let off = 8; off < buf.length;) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString();
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data[8]).toBe(8);
      expect(data[9]).toBe(6);
      expect(data[12]).toBe(0);
    } else if (type === 'IDAT') idat.push(Buffer.from(data));
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const left = i >= 4 ? out[y * stride + i - 4] : 0;
      const up = y > 0 ? out[(y - 1) * stride + i] : 0;
      const upLeft = y > 0 && i >= 4 ? out[(y - 1) * stride + i - 4] : 0;
      let v = row[i];
      if (filter === 1) v += left;
      else if (filter === 2) v += up;
      else if (filter === 3) v += (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        v += pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      out[y * stride + i] = v & 0xff;
    }
  }
  return { width, height, pixel: (x, y) => [...out.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)] };
}

describe('revisão 5 — pixels do databox, rail e floater', () => {
  it.each(['databox-foe.png', 'databox-partner.png'])('%s: sem pixel verde solto no interior direito', (file) => {
    const png = readPngPixels(SPRITE_DATA[`sprites/ui/${file}`]);
    expect(png.width).toBe(92);
    // Ponta da cunha que lia como ")" em miniatura: agora é o creme.
    for (const [x, y] of [[87, 16], [88, 17], [88, 18], [87, 19]] as const) {
      expect(png.pixel(x, y)).toEqual([255, 255, 222, 255]);
    }
    for (let y = 3; y < png.height - 3; y++) {
      for (let x = 84; x <= 88; x++) {
        expect(png.pixel(x, y), `${file} (${x},${y})`).not.toEqual([57, 82, 65, 255]);
      }
    }
  });

  it('nome longo inteiro: rail saiu na reformulação, nome vive no dock e no card', () => {
    // Reformulação 19/12: o trilho TIME foi removido (time 3x); a
    // garantia original — nome de 10 letras inteiro, sem cortar —
    // vale agora no dock rápido e no card da Equipe.
    const camada = css.slice(css.indexOf('Reformulação Unslop'));
    expect(camada).toContain('.layout { grid-template-columns: minmax(0, 1fr) 392px; }');
    expect(camada).toMatch(/\.member-name \{[^}]*white-space: nowrap;/s);
    expect(camada).toContain('.member-name-text { overflow: visible; }');
    expect(app).not.toContain('team-column');
  });

  it('floater +₽ nasce sobre o inimigo, longe das placas de HP', () => {
    expect(app).toContain("x: 74, y: 44, kind: 'money'");
    expect(app).not.toContain("x: 66, y: 20, kind: 'money'");
  });
});
