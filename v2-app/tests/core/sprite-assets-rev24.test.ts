import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANIMATED_DIMS_BACK, ANIMATED_DIMS_FRONT } from '../../src/data/animatedSprites';
import { ITEMS } from '../../src/data/items';
import { MEGA_STONES } from '../../src/data/mega';
import { SPECIES } from '../../src/data/pokemon';
import { GYM_STAGES } from '../../src/data/routes';
import { SPRITE_DATA } from '../../src/data/spriteData';

/**
 * Revisão 24 — regressão das revisões 21/22: sprite por caminho de arquivo
 * (`sprites/...`) deu 404 porque a árvore publicada em public/sprites só
 * tem Pokémon de frente + itens. O loader é embutido (SPRITE_DATA) e os
 * GIFs vêm de anim/*.txt; este teste garante que TODA referência que a UI
 * pode gerar existe de verdade, sem depender de pasta servida.
 */
const FORM_IDS = [...SPECIES.map((s) => s.id), ...MEGA_STONES.map((m) => m.megaSpriteId)];

function expectEmbedded(keys: string[]) {
  const missing = keys.filter((k) => !SPRITE_DATA[k]?.startsWith('data:image/png;base64,'));
  expect(missing).toEqual([]);
}

describe('sprites embutidos — revisão 24', () => {
  it('frente, costas e costas shiny de todas as formas (151 + Steelix/Scizor + Mega)', () => {
    expect(FORM_IDS).toHaveLength(170);
    expectEmbedded(FORM_IDS.map((id) => `sprites/pokemon/${id}.png`));
    expectEmbedded(FORM_IDS.map((id) => `sprites/pokemon/back/${id}.png`));
    expectEmbedded(FORM_IDS.map((id) => `sprites/pokemon/back/shiny/${id}.png`));
  });

  it('ícones de menu de todas as espécies do time', () => {
    expectEmbedded(SPECIES.map((s) => `sprites/icons/${s.id}.png`));
  });

  it('itens, tipos, insígnias, UI, ui-items e plataformas de batalha', () => {
    expectEmbedded(
      ITEMS.filter((i) => i.sprite).map((i) => `sprites/items/${i.sprite}`),
    );
    // Ícones da roleta (panels.tsx) que não são itens da mochila.
    expectEmbedded(['sprites/items/amulet-coin.png']);
    expectEmbedded(Array.from({ length: 18 }, (_, i) => `sprites/types/${i + 1}.png`));
    expect(GYM_STAGES).toHaveLength(8);
    expectEmbedded(GYM_STAGES.map((_, i) => `sprites/badges/${i + 1}.png`));
    expectEmbedded(
      [
        'arrow-cursor', 'bag', 'caught-indicator', 'databox-foe', 'databox-partner',
        'dex-caught-ball', 'exp-bar', 'hp-bar', 'message-box', 'party-ball',
        'scroll-indicator', 'window-frame',
      ].map((n) => `sprites/ui/${n}.png`),
    );
    expectEmbedded(
      ['bicycle', 'town-map', 'vs-seeker'].map((n) => `sprites/ui-items/${n}.png`),
    );
    expectEmbedded(
      ['cave', 'city', 'elite', 'forest', 'grass', 'gym', 'pond', 'sand', 'sky', 'tower', 'water']
        .map((n) => `sprites/battle/platform-${n}.png`),
    );
  });

  it('GIF animado (anim/*.txt) existe para frente/costas/shiny de todas as formas', () => {
    const animDir = join(process.cwd(), '..', 'public', 'v2', 'anim');
    const missing: string[] = [];
    for (const id of Object.keys(ANIMATED_DIMS_FRONT)) {
      for (const rel of [`${id}.txt`, `shiny/${id}.txt`]) {
        if (!existsSync(join(animDir, rel))) missing.push(rel);
      }
    }
    for (const id of Object.keys(ANIMATED_DIMS_BACK)) {
      for (const rel of [`back/${id}.txt`, `back/shiny/${id}.txt`]) {
        if (!existsSync(join(animDir, rel))) missing.push(rel);
      }
    }
    expect(missing).toEqual([]);
    expect(Object.keys(ANIMATED_DIMS_FRONT)).toHaveLength(170);
    expect(Object.keys(ANIMATED_DIMS_BACK)).toHaveLength(170);
  });

  it('UI não referencia sprite por caminho de arquivo (404 da revisão 22)', () => {
    for (const file of ['src/ui/components/index.tsx', 'src/ui/panels.tsx', 'src/App.tsx']) {
      const source = readFileSync(join(process.cwd(), file), 'utf8');
      expect(source, file).not.toContain('SPRITE_BASE');
      expect(source, file).not.toContain('sprites/pokemon/animated');
      expect(source, file).toContain('SPRITE_DATA');
      expect(source, file).not.toContain('embeddedSprites');
    }
    // Plataformas/window-frame: CSS sem url de arquivo (../assets não
    // existe no clone limpo); vêm inline do SPRITE_DATA (data URI).
    const css = readFileSync(join(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(css).not.toContain('../assets/');
    expect(css).not.toMatch(/url\((?!data:|var\()/);
    const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
    expect(app).toContain('sprites/battle/platform-');
  });
});
