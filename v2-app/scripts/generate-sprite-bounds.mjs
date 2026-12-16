/**
 * Gera src/data/spriteBounds.ts com o bounding box real (alpha) de cada
 * sprite 96x96 (frente e costas). Os PNGs têm muito transparente em volta
 * — sem isso o Pokémon "flutua" acima da plataforma da arena.
 * Decoder PNG mínimo (paleta 4/8 bits + RGBA 8 bits, sem interlace),
 * só para ler o canal alpha; sem dependências novas.
 * Uso: node scripts/generate-sprite-bounds.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function alphaBounds(buf) {
  let off = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  let trns = null;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      if (data[12] !== 0) throw new Error('PNG interlaçado não suportado');
    } else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const channels = colorType === 6 ? 4 : colorType === 4 ? 2 : 1;
  const bitsPerPixel = channels * bitDepth;
  const rowBytes = Math.ceil((width * bitsPerPixel) / 8);
  const bpp = Math.max(1, Math.floor(bitsPerPixel / 8));
  const rows = [];
  let pos = 0;
  let prev = Buffer.alloc(rowBytes);
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const row = Buffer.from(raw.subarray(pos, pos + rowBytes));
    pos += rowBytes;
    for (let i = 0; i < rowBytes; i++) {
      const a = i >= bpp ? row[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (filter === 1) v = (v + a) & 0xff;
      else if (filter === 2) v = (v + b) & 0xff;
      else if (filter === 3) v = (v + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
      row[i] = v;
    }
    rows.push(row);
    prev = row;
  }
  const alphaAt = (x, y) => {
    const row = rows[y];
    if (colorType === 6) return row[x * 4 + 3];
    if (colorType === 3) {
      let idx;
      if (bitDepth === 8) idx = row[x];
      else if (bitDepth === 4) idx = x % 2 === 0 ? row[x >> 1] >> 4 : row[x >> 1] & 0x0f;
      else if (bitDepth === 2) idx = (row[x >> 2] >> (6 - 2 * (x % 4))) & 0x03;
      else idx = (row[x >> 3] >> (7 - (x % 8))) & 0x01;
      return trns && idx < trns.length ? trns[idx] : 255;
    }
    return 255;
  };
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alphaAt(x, y) > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  // [esquerda, topo, direita(exclusiva), base(exclusiva)] em px do PNG 96x96.
  return [minX, minY, maxX + 1, maxY + 1];
}

function collect(dir) {
  const out = {};
  for (const file of readdirSync(dir)) {
    const m = /^(\d+)\.png$/.exec(file);
    if (!m) continue;
    out[Number(m[1])] = alphaBounds(readFileSync(join(dir, file)));
  }
  return out;
}

const front = collect(join(root, 'public/sprites/pokemon'));
const back = collect(join(root, 'public/sprites/pokemon/back'));

const fmt = (obj) =>
  Object.entries(obj)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([id, b]) => `  ${id}: [${b.join(', ')}],`)
    .join('\n');

const ts = `/**
 * Bounding box real (alpha > 8) de cada sprite 96x96:
 * [esquerda, topo, direita exclusiva, base exclusiva].
 * GERADO por scripts/generate-sprite-bounds.mjs — não editar à mão.
 * Usado para ancorar os pés do Pokémon no centro da plataforma da arena
 * (os PNGs têm muito transparente em volta; sem isso eles flutuam).
 */
export type SpriteBounds = readonly [number, number, number, number];

export const SPRITE_BOUNDS_FRONT: Readonly<Record<number, SpriteBounds>> = {
${fmt(front)}
};

export const SPRITE_BOUNDS_BACK: Readonly<Record<number, SpriteBounds>> = {
${fmt(back)}
};

/**
 * Deslocamento (em % do tamanho exibido) para o conteúdo do sprite ficar
 * centrado horizontalmente e com a base ("pés") na borda inferior da caixa.
 */
export function spriteAnchorOffset(
  speciesId: number,
  back: boolean,
): { dxPercent: number; dyPercent: number } {
  const bounds = (back ? SPRITE_BOUNDS_BACK : SPRITE_BOUNDS_FRONT)[speciesId];
  if (!bounds) return { dxPercent: 0, dyPercent: 0 };
  const [left, , right, bottom] = bounds;
  const centerX = (left + right) / 2;
  return {
    dxPercent: ((48 - centerX) / 96) * 100,
    dyPercent: ((96 - bottom) / 96) * 100,
  };
}
`;

writeFileSync(join(root, 'src/data/spriteBounds.ts'), ts);
console.log(`front=${Object.keys(front).length} back=${Object.keys(back).length}`);
console.log('25 front', front[25], '74 front', front[74], '4 back', back[4]);
