// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';
import type { GameState } from '../../src/core/types';

/**
 * Reformulação Unslop (19/12/2026): o entorno para de falar como app.
 * Identidade Gen III intocada; o que sai é emoji-ícone, tutorial de
 * onboarding, trilho de dashboard, pill, grito e copy permanente.
 */
const css = readFileSync('src/styles/app.css', 'utf8');
const camada = css.slice(css.indexOf('Reformulação Unslop'));

function seed(overrides: Partial<GameState> = {}, tutorialSeen = true) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    adm: false,
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    tutorialOpen: false,
    settings: { ...useGameStore.getState().settings, tutorialSeen, muted: true },
    state: {
      ...base,
      started: true,
      starterId: 4,
      stage: 1,
      maxStageUnlocked: 1,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 16, hp: 14, maxHp: 14, shiny: false, level: 5, boss: false },
      team: [{ speciesId: 5, level: 16, xp: 0, shiny: false }],
      dexSeen: [5, 16],
      dexCaught: [5],
      ...overrides,
    },
  });
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
});

afterEach(() => cleanup());

describe('reformulação Unslop — entorno fangame', () => {
  it('HUD sem emoji: Roleta/Progresso usam sprite do jogo e som é ícone em linha', () => {
    seed();
    const { container } = render(<App />);
    expect(container.querySelector('.hud')?.textContent).not.toMatch(/🎡|🔊|🔇/);
    const icons = container.querySelectorAll('.hud-feature-icon');
    expect(icons).toHaveLength(2);
    expect(icons[0].tagName).toBe('IMG');
    expect(container.querySelector('.hud-icon-button .sound-icon')).toBeTruthy();
  });

  it('tutorial é caixa de diálogo: sem bolinhas, sem emoji, com cursor e passo', () => {
    seed({}, false);
    const { container } = render(<App />);
    expect(screen.getByRole('dialog', { name: 'Tutorial' })).toBeTruthy();
    expect(container.querySelector('.tutorial-dots')).toBeNull();
    expect(container.querySelector('.tutorial-icon')).toBeNull();
    expect(container.querySelector('.tutorial-card .dialogue-box')).toBeTruthy();
    expect(container.querySelector('.tutorial-sprite')).toBeTruthy();
    expect(screen.getByText('1/7')).toBeTruthy();
    expect(screen.getByText('Clique para atacar')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Próximo/ }));
    expect(screen.getByText('2/7')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pular tutorial' }));
    expect(screen.queryByRole('dialog', { name: 'Tutorial' })).toBeNull();
  });

  it('time aparece no dock e no painel, sem trilho lateral nem rodapé duplicado', () => {
    seed();
    const { container } = render(<App />);
    expect(container.querySelector('.team-column')).toBeNull();
    expect(container.querySelector('.dps-line')).toBeNull();
    const dock = screen.getByRole('button', { name: 'Parceiro: Charmeleon' });
    expect(dock.textContent).toContain('Charmeleon');
    expect(dock.textContent).toContain('Nv 16');
  });

  it('Próxima Meta mostra só o objetivo, sem instrução permanente', () => {
    seed();
    const { container } = render(<App />);
    const goal = container.querySelector('.goal-strip .dialogue-box');
    expect(goal?.textContent).toContain('Próxima Meta:');
    expect(goal?.textContent).not.toMatch(/Clique ou segure|Espaço também/);
    expect(container.querySelector('.meter-hint')).toBeNull();
  });

  it('Equipe: HP consistente, parceiro em texto quieto, nome sem tag gritada', () => {
    seed();
    const { container } = render(<App />);
    expect(container.querySelector('.party-hp-label')?.textContent).toBe('HP');
    expect(container.querySelector('.partner-tag')).toBeNull();
    expect(screen.getByText(/Nv 16 · parceiro/)).toBeTruthy();
    expect(container.querySelector('.member-name-text')?.textContent).toBe('Charmeleon');
    expect(camada).toMatch(/\.member-name \{[^}]*white-space: nowrap;/s);
  });

  it('Pokédex: contadores em texto quieto, sem pill nem sparkle', () => {
    seed();
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Pokédex/ }));
    const counters = screen.getByLabelText('Contadores da Pokédex');
    expect(counters.textContent).toMatch(/Vistos 2 · Capturados 1\/151 · Shiny 0/);
    expect(counters.querySelector('span')).toBeNull();
    expect(counters.textContent).not.toContain('✦');
  });

  it('Menu: seções em Chakra Petch e controles desenhados (CSS da camada)', () => {
    seed();
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: /Menu/ }));
    const som = screen.getByRole('heading', { name: 'Som' });
    expect(som.className).not.toContain('title-font');
    expect(screen.getByLabelText(/Efeitos retrô \(opcional\)/)).toBeTruthy();
    expect(container.textContent).not.toContain('ZzFX');
    expect(camada).toMatch(/\.toggle-row input\[type='checkbox'\] \{[^}]*appearance: none;/s);
    expect(camada).toMatch(/\.toggle-row input\[type='range'\]::-webkit-slider-thumb/);
  });

  it('escala tipográfica consolidada e comandos sem glifo decorativo', () => {
    const sizes = [...css.matchAll(/font-size:\s*([0-9.]+)px/g)].map((m) => Number(m[1]));
    expect([...new Set(sizes)].sort((a, b) => a - b)).toEqual([12, 13, 15, 17, 20, 24, 32]);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
    expect(camada).toContain(":not(.command-mega)::after");
    expect(camada).toContain("{ content: none; }");
    expect(camada).toMatch(/\.hud-feature\.is-roulette \{ border-left: 8px solid #9333ea; \}/);
    expect(camada).not.toMatch(/linear-gradient\(135deg, #d946ef/);
  });
});
