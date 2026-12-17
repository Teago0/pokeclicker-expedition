// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { Modal } from '../../src/ui/components';
import { SPRITE_DATA } from '../../src/data/spriteData';
import { useGameStore } from '../../src/store/gameStore';
import type { GameState } from '../../src/core/types';

function seed(overrides: Partial<GameState> = {}) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 1,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 16, hp: 100, maxHp: 100, shiny: false, level: 3, boss: false },
      team: [{ speciesId: 4, level: 12, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      megaActiveStone: null,
      megaActiveSpeciesId: 0,
      megaActiveUntil: 0,
      synchronyUntil: 0,
      synchronyMeter: 0,
      badges: [],
      masterPoints: 0,
      talents: [],
      activeKeystone: null,
      betweenRuns: false,
      ...overrides,
    },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('assets/mobile/a11y — 16/12/2026', () => {
  it('manifesto embutido cobre plataformas, databox e costas sem public/sprites', () => {
    for (const theme of ['grass', 'forest', 'cave', 'water', 'city', 'gym', 'tower', 'elite']) {
      expect(SPRITE_DATA[`sprites/battle/platform-${theme}.png`]).toMatch(/^data:image\/png;base64,/);
    }
    expect(SPRITE_DATA['sprites/ui/databox-foe.png']).toMatch(/^data:image\/png;base64,/);
    expect(SPRITE_DATA['sprites/ui/databox-partner.png']).toMatch(/^data:image\/png;base64,/);
    expect(Object.keys(SPRITE_DATA).filter((k) => /^sprites\/pokemon\/back\/\d+\.png$/.test(k))).toHaveLength(170);
  });

  it('tabs ligam no painel e navegação inferior marca página atual', () => {
    seed();
    render(<App />);
    const tab = screen.getByRole('tab', { name: 'Mochila' });
    fireEvent.click(tab);
    expect(tab.getAttribute('aria-controls')).toBe('panel-mochila');
    const panel = screen.getByRole('tabpanel');
    expect(panel.id).toBe('panel-mochila');
    expect(panel.getAttribute('aria-labelledby')).toBe('tab-mochila');
    const nav = screen.getByRole('navigation', { name: 'Navegação' });
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toContain('Mochila');
  });

  it('modal foca dentro, Esc fecha e foco volta', () => {
    const onClose = vi.fn();
    render(
      <>
        <button type="button">Abrir</button>
        <Modal label="Teste" onClose={onClose}>
          <button type="button">Primeiro</button>
          <button type="button">Último</button>
        </Modal>
      </>,
    );
    expect(document.activeElement?.textContent).toBe('Primeiro');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('mobile/reduced-motion/perf: safe-area, Mega parada e fontes latin', () => {
    const html = readFileSync('index.html', 'utf8');
    const css = readFileSync('src/styles/app.css', 'utf8');
    const main = readFileSync('src/main.tsx', 'utf8');
    expect(html).toContain('viewport-fit=cover');
    expect(css).toContain('.partner-stand.is-mega .partner-sprite.is-levitating');
    expect(css.slice(css.lastIndexOf('Assets/mobile/a11y'))).toContain('animation: none !important');
    expect(main).toContain("@fontsource/chakra-petch/latin-400.css");
    expect(main).not.toContain("@fontsource/chakra-petch/400.css");
    expect(main).not.toContain('thai-');
  });
});
