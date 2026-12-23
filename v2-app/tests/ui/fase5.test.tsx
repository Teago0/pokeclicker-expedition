// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import type { GameState } from '../../src/core/types';
import { SPRITE_DATA } from '../../src/data/spriteData';
import { useGameStore } from '../../src/store/gameStore';

/** Fase 5 — QA final, legado e preparação da virada (sem publicar). */
export function seed(overrides: Partial<GameState>) {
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
      stage: 2,
      maxStageUnlocked: 27,
      partnerIndex: 0,
      boss: null,
      enemy: { speciesId: 15, hp: 100000, maxHp: 100000, shiny: false, level: 7, boss: false },
      team: [{ speciesId: 6, level: 80, xp: 0, shiny: false }],
      inventory: { ...base.inventory, 'poke-ball': 15 },
      selectedBall: 'poke-ball',
      megaActiveStone: null,
      megaActiveSpeciesId: 0,
      megaActiveUntil: 0,
      synchronyUntil: 0,
      synchronyMeter: 0,
      totalClicks: 0,
      badges: ['a', 'b', 'c', 'd'],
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

describe('Fase 5 — ajustes dos prints 4.5', () => {
  it('meta cumprida vira selo transitório no card Próxima Meta, sem banner no topo', () => {
    seed({});
    const { container } = render(<App />);
    act(() =>
      useGameStore.setState({
        events: [
          { seq: 9001, event: { type: 'goalCompleted', text: 'Vença Brock', reward: 300 } },
        ],
      }),
    );
    const seal = container.querySelector('.goal-strip .goal-seal');
    expect(seal?.textContent).toContain('Meta cumprida!');
    expect(seal?.textContent).toContain('+₽ 300 resgatado!');
    expect(seal?.getAttribute('aria-label')).toContain('Vença Brock');
    // Nenhum toast/banner com a meta — objetivo visível continua único.
    expect(container.querySelector('.toast')).toBeNull();
    expect(screen.getAllByText(/Próxima Meta:/)).toHaveLength(1);
    act(() => vi.advanceTimersByTime(3600));
    expect(container.querySelector('.goal-seal')).toBeNull();
  });

  it('toast é transitório compacto no canto inferior esquerdo (CSS)', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const fase5 = css.slice(css.indexOf('Fase 5 — ajustes'));
    expect(fase5).toMatch(/\.toast \{[^}]*position: fixed; left: 18px; bottom: 18px;/);
    expect(fase5).toMatch(/\.stage\.is-boss \.stage-route-card \{ top: 84px; right: 18px; \}/);
    // Floresta sem os X diagonais de andaime.
    expect(css).not.toContain('repeating-linear-gradient(63deg');
    expect(css).not.toContain('repeating-linear-gradient(117deg');
  });

  it('placa do ginásio não fica sob o timer e mantém margem direita', () => {
    seed({ stage: 3, boss: null });
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Desafiar Brock/ }));
    expect(container.querySelector('.stage.is-boss .stage-route-card')).toBeTruthy();
    expect(container.querySelector('.boss-timer')).toBeTruthy();
  });
});

describe('Fase 5 — QA: sem zonas mortas', () => {
  it('teclas [ ] pulam abas travadas e nunca deixam o painel vazio', () => {
    seed({
      badges: [],
      maxStageUnlocked: 1,
      megaStones: [],
      masterPoints: 0,
      talents: [],
      leagueWins: 0,
      stage: 1,
    });
    render(<App />);
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      fireEvent.keyDown(window, { key: ']' });
      const selected = screen
        .getAllByRole('tab')
        .find((t) => t.getAttribute('aria-selected') === 'true');
      seen.push(selected?.textContent ?? '(nenhuma)');
      // Painel lateral sempre com conteúdo.
      expect(document.querySelector('.side-column .panel')).toBeTruthy();
    }
    expect(seen).not.toContain('Roleta');
    expect(seen).not.toContain('Jornada');
    expect(seen).not.toContain('Progresso');
    expect(seen).toContain('Menu');
  });

  it('tecla M sem Mega disponível dá feedback em vez de silêncio', () => {
    seed({ keyStone: false, megaStones: [] });
    render(<App />);
    fireEvent.keyDown(window, { key: 'm' });
    expect(useGameStore.getState().toast).toMatch(/Key Stone/);
    expect(screen.getByText(/Sr\. Fuji entrega a Key Stone/)).toBeTruthy();
  });

  it('busca da Pokédex sem resultado mostra mensagem', () => {
    seed({});
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Pokédex' }));
    fireEvent.change(screen.getByLabelText('Buscar espécie'), {
      target: { value: 'zzzz-nada' },
    });
    expect(screen.getByText(/Nenhuma espécie encontrada/)).toBeTruthy();
  });

  it('troca com a caixa a partir do parceiro avisa em vez de silenciar', () => {
    seed({
      team: [
        { speciesId: 6, level: 80, xp: 0, shiny: false },
        { speciesId: 25, level: 50, xp: 0, shiny: false },
      ],
      box: [{ speciesId: 133, level: 20, xp: 0, shiny: false }],
      slotsUnlocked: 2,
      partnerIndex: 0,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Equipe' }));
    fireEvent.click(screen.getByRole('button', { name: /Trocar Eevee, nível 20, da Caixa com Charizard/ }));
    expect(useGameStore.getState().toast).toMatch(/Selecione um membro do time/);
    // Time intacto.
    expect(useGameStore.getState().state.team.map((m) => m.speciesId)).toEqual([6, 25]);
  });

  it('Equipar melhor time já ótimo avisa', () => {
    seed({
      team: [{ speciesId: 6, level: 80, xp: 0, shiny: false }],
      box: [],
      slotsUnlocked: 1,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Equipe' }));
    fireEvent.click(screen.getByRole('button', { name: 'Equipar melhor time' }));
    expect(useGameStore.getState().toast).toMatch(/já é o melhor/);
  });
});

describe('Fase 5 — fluxos críticos por cliques reais', () => {
  it('comprar no PokéMart: bolas ×10 e treino de clique debitam ₽', () => {
    seed({ money: 100_000, clickUpgradeLevel: 0 });
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Mochila' }));
    expect(screen.getByRole('heading', { name: 'PokéMart' })).toBeTruthy();

    const ballRow = [...container.querySelectorAll('.item-row')].find((row) =>
      row.textContent?.includes('Poké Ball'),
    ) as HTMLElement;
    const ballsBefore = useGameStore.getState().state.inventory['poke-ball'] ?? 0;
    fireEvent.click(within(ballRow).getByRole('button', { name: '×10' }));
    expect(useGameStore.getState().state.inventory['poke-ball']).toBe(ballsBefore + 10);

    const moneyBefore = useGameStore.getState().state.money;
    const upgradeRow = [...container.querySelectorAll('.item-row')].find((row) =>
      row.textContent?.includes('Treino de clique'),
    ) as HTMLElement;
    fireEvent.click(within(upgradeRow).getByRole('button', { name: /₽/ }));
    expect(useGameStore.getState().state.clickUpgradeLevel).toBe(1);
    expect(useGameStore.getState().state.money).toBeLessThan(moneyBefore);
  });

  it('vencer ginásio por cliques concede a insígnia', () => {
    seed({ stage: 3, badges: [], runBadges: 0 });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Desafiar Brock/ }));
    expect(useGameStore.getState().state.boss).toBeTruthy();
    const attack = screen.getByRole('button', { name: /Atacar.*de dano/ });
    for (let i = 0; i < 40 && useGameStore.getState().state.boss; i++) {
      fireEvent.click(attack);
    }
    expect(useGameStore.getState().state.boss).toBeNull();
    expect(useGameStore.getState().state.badges).toHaveLength(1);
    expect(screen.getByText(/Insígnia conquistada/)).toBeTruthy();
  });

  it('vencer a Liga por cliques desbloqueia o Rebirth', () => {
    seed({
      stage: 25,
      team: [{ speciesId: 6, level: 150, xp: 0, shiny: false }],
      clickUpgradeLevel: 100,
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      leagueWins: 0,
      runLeagueWon: false,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Desafiar Campeão Blue/ }));
    const attack = screen.getByRole('button', { name: /Atacar.*de dano/ });
    for (let i = 0; i < 80 && useGameStore.getState().state.boss; i++) {
      fireEvent.click(attack);
    }
    const after = useGameStore.getState().state;
    expect(after.boss).toBeNull();
    expect(after.leagueWins).toBe(1);
    expect(after.runLeagueWon).toBe(true);
    expect(screen.getByText(/CAMPEÃO DE KANTO/)).toBeTruthy();
  });

  it('trocar parceiro pelo botão da Equipe', () => {
    seed({
      team: [
        { speciesId: 6, level: 80, xp: 0, shiny: false },
        { speciesId: 25, level: 50, xp: 0, shiny: false },
      ],
      partnerIndex: 0,
      slotsUnlocked: 2,
    });
    render(<App />);
    fireEvent.click(screen.getByRole('tab', { name: 'Equipe' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tornar Pikachu o parceiro' }));
    expect(useGameStore.getState().state.partnerIndex).toBe(1);
  });

  it('cadeia completa: Progresso → Renascer → confirmar → cena → Roleta gira', () => {
    seed({
      stage: 25,
      maxStageUnlocked: 27,
      badges: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
      runBadges: 8,
      leagueWins: 1,
      runLeagueWon: true,
      runLifetimeMoney: 2_000_000,
      dexCaught: [4, 25, 6],
      megaStones: ['charizardite-x'],
      keyStone: true,
      seenRebirthAnimation: true,
      roulette: { freeReadyAt: 0, extrasToday: 0, extrasDay: '' },
    });
    render(<App />);
    // Botão do HUD (o CTA pós-Campeão também menciona Progresso).
    fireEvent.click(screen.getByRole('button', { name: /Progresso.*PM/ }));
    fireEvent.click(screen.getByRole('button', { name: /Renascer por \d+ PM/ }));
    expect(screen.getAllByText(/Reseta:/).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole('button', { name: 'Renascer' }));
    // Cena roda: midpoint aplica o prestígio, fim devolve o controle.
    act(() => vi.advanceTimersByTime(2100));
    expect(useGameStore.getState().state.stage).toBe(1);
    act(() => vi.advanceTimersByTime(2500));
    expect(document.querySelector('.rebirth-scene')).toBeNull();
    const reborn = useGameStore.getState().state;
    expect(reborn.dexCaught).toEqual([4, 25, 6]);
    expect(reborn.megaStones).toEqual(['charizardite-x']);
    expect(reborn.masterPoints).toBeGreaterThan(0);
    // Roleta destravada na Rota 1 pós-Rebirth, giro grátis funciona.
    fireEvent.click(screen.getByRole('button', { name: /Roleta/ }));
    const freeSpin = screen.getByRole('button', { name: 'Giro grátis!' });
    expect((freeSpin as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(freeSpin);
    expect(useGameStore.getState().state.roulette.freeReadyAt).toBeGreaterThan(Date.now());
  });
});

describe('Fase 5 — boot na batalha e parceiro de costas', () => {
  it('abre na Equipe (time), nunca no Menu de configuração', () => {
    seed({});
    render(<App />);
    const equipe = screen.getByRole('tab', { name: 'Equipe' });
    expect(equipe.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Equipe' })).toBeTruthy();
    expect(screen.queryByText(/Silenciar efeitos/)).toBeNull();
    expect(screen.queryByText(/Exportar \(copie e guarde\)/)).toBeNull();
    // Arena viva no boot, objetivo único.
    expect(screen.getByText(/Próxima Meta:/)).toBeTruthy();
  });

  it('parceiro usa sprite de costas local e avança ao atacar', () => {
    seed({});
    const { container } = render(<App />);
    const back = container.querySelector('.partner-back') as HTMLImageElement;
    expect(back).toBeTruthy();
    expect(back.getAttribute('src')).toMatch(/^data:image\/(png;base64,|gif)/);
    fireEvent.click(screen.getByRole('button', { name: /Atacar.*de dano/ }));
    expect(container.querySelector('.partner-lunge')).toBeTruthy();
    expect(container.querySelector('.enemy-shake')).toBeTruthy();
  });

  it('cobertura de sprites de costas: 151 + Steelix/Scizor + 17 Megas', () => {
    // Fonte versionada é o SPRITE_DATA embutido; public/sprites/ é artefato
    // local não versionado e não existe num clone limpo.
    const keys = Object.keys(SPRITE_DATA);
    const back = keys.filter((k) => /^sprites\/pokemon\/back\/\d+\.png$/.test(k));
    const shinyBack = keys.filter((k) => /^sprites\/pokemon\/back\/shiny\/\d+\.png$/.test(k));
    expect(back).toHaveLength(170);
    expect(shinyBack).toHaveLength(170);
    for (let id = 1; id <= 151; id++) {
      expect(back).toContain(`sprites/pokemon/back/${id}.png`);
      expect(shinyBack).toContain(`sprites/pokemon/back/shiny/${id}.png`);
    }
    for (const key of [...back, ...shinyBack]) {
      expect(SPRITE_DATA[key]).toMatch(/^data:image\/png;base64,/);
    }
  });
});
