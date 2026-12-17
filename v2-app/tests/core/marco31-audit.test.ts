import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stoneAction } from '../../src/core/progression';
import { newGame } from '../../src/core/engine';
import { MEGA_STONES } from '../../src/data/mega';

/**
 * Marco 3.1 — auditoria: as 17 fontes de Mega Stone são acionáveis
 * (sem beco sem saída) e as invariantes visuais/de balanceamento
 * continuam de pé no código.
 */
describe('Marco 3.1 auditoria — Mega Stones e invariantes', () => {
  it('todas as 17 pedras têm fonte acionável com pista clara', () => {
    expect(MEGA_STONES).toHaveLength(17);
    const base = newGame(0);
    const ready = {
      ...base,
      started: true,
      starterId: 4,
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      money: 10_000_000,
      dexCaught: Array.from({ length: 151 }, (_, i) => i + 1),
      dexSeen: Array.from({ length: 151 }, (_, i) => i + 1),
      clearedStages: Array.from({ length: 27 }, (_, i) => i + 1),
      maxStageUnlocked: 27,
      blueRematchWon: true,
      leagueWins: 1,
      runLeagueWon: true,
    };
    for (const stone of MEGA_STONES) {
      expect(stone.hint.length, stone.id).toBeGreaterThan(10);
      expect(stone.sourceLabel.length, stone.id).toBeGreaterThan(5);
      const action = stoneAction(ready, stone.id);
      // Fontes de captura/Liga são acionáveis jogando (grant no motor);
      // as demais precisam oferecer ação direta quando os requisitos
      // estão cumpridos — nunca um beco sem saída silencioso.
      if (stone.source === 'capture' || stone.source === 'league-partner') {
        expect(action.label.length, stone.id).toBeGreaterThan(5);
        expect(action.detail, stone.id).toBe(stone.sourceLabel);
      } else {
        expect(action.kind, stone.id).not.toBe('locked');
      }
    }
  });

  it('nenhum rótulo abaixo de 12px e só Silkscreen/Chakra Petch', () => {
    const css = ['src/styles/tokens.css', 'src/styles/app.css']
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    const sizes = [...css.matchAll(/font-size:\s*([0-9.]+)px/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
    expect(css).toContain("--font-title: 'Silkscreen'");
    expect(css).toContain("--font-body: 'Chakra Petch'");
    const families = [...css.matchAll(/font-family:\s*([^;]+);/g)].map((m) => m[1].trim());
    for (const family of families) {
      expect(['var(--font-body)', 'var(--font-title)', 'inherit']).toContain(family);
    }
  });

  it('números de balanceamento da Mega/talentos vivem em config/balance.ts', () => {
    const balance = readFileSync('src/config/balance.ts', 'utf8');
    for (const key of ['celadonStonePrice', 'kangaskhanPityEncounters', 'shinyPityCapDefeats', 'lendaSpeciesPerCandy']) {
      expect(balance).toContain(key);
    }
    // UI não define preço/multiplicador próprio: só lê BALANCE/core.
    const ui = ['src/App.tsx', 'src/ui/panels.tsx', 'src/ui/progression.tsx']
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    expect(ui).not.toMatch(/celadonStonePrice\s*[:=]\s*[0-9]/);
    expect(ui).not.toMatch(/shinyPityCapDefeats\s*[:=]\s*[0-9]/);
  });

  it('nenhum número de balanceamento definido fora de config/balance.ts (Fase 5)', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
      );
    const files = walk('src').filter(
      (f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('src/config/balance.ts'),
    );
    expect(files.length).toBeGreaterThan(10);
    const definition =
      /(?<![\w.])(moneyPerHp|rematchPrizeFraction|gymPrizeMultiplier|elitePrizeMultiplier|championPrizeMultiplier|critChance|critMultiplier|superEffectiveMultiplier|celadonStonePrice|shinyPityCapDefeats|kangaskhanPityEncounters|lendaSpeciesPerCandy|upgradeBaseCost|upgradeCostGrowth)\s*[:=]\s*[0-9]/;
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(definition);
    }
  });
});
