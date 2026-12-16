// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import { useGameStore } from '../../src/store/gameStore';

const css = readFileSync('src/styles/app.css', 'utf8');
const revisao10 = css.slice(css.indexOf('Revisão 10'));

function seedStarted(tutorialSeen: boolean) {
  const base = useGameStore.getState().state;
  useGameStore.setState({
    events: [],
    offlineReport: null,
    legacyOffer: null,
    toast: null,
    tutorialOpen: false,
    settings: { ...useGameStore.getState().settings, tutorialSeen },
    state: {
      ...base,
      started: true,
      stage: 1,
      maxStageUnlocked: 1,
      team: [{ speciesId: 4, level: 5, xp: 0, shiny: false }],
      partnerIndex: 0,
      enemy: { speciesId: 16, hp: 14, maxHp: 14, shiny: false, level: 5, boss: false },
      boss: null,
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

describe('tutorial animado + contraste do Menu (revisão 10)', () => {
  it('aparece na primeira abertura e pular fecha marcando como visto', () => {
    seedStarted(false);
    render(<App />);
    expect(screen.getByRole('dialog', { name: 'Tutorial' })).toBeTruthy();
    expect(screen.getByText('Clique para atacar')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(screen.getByText('Capture manualmente')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pular tutorial' }));
    expect(screen.queryByRole('dialog', { name: 'Tutorial' })).toBeNull();
    expect(useGameStore.getState().settings.tutorialSeen).toBe(true);
  });

  it('não repete depois de visto; botão Rever tutorial no Menu reabre', () => {
    seedStarted(true);
    render(<App />);
    expect(screen.queryByRole('dialog', { name: 'Tutorial' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Menu/ }));
    expect(screen.queryByText(/Clique \(ou segure\) no Pokémon selvagem para atacar; Espaço também ataca\./)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Rever tutorial' }));
    expect(screen.getByRole('dialog', { name: 'Tutorial' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pular tutorial' }));
    expect(screen.queryByRole('dialog', { name: 'Tutorial' })).toBeNull();
  });

  it('contraste do Menu: texto escuro sobre creme', () => {
    expect(revisao10).toContain('.panel .menu-section, .panel .menu-section label, .panel .toggle-row,');
    expect(revisao10).toContain('color: #2b2b3a;');
  });
});
