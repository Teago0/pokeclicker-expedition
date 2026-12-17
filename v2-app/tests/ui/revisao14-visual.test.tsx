// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { HpPlate } from '../../src/ui/components';
import { MenuPanel } from '../../src/ui/panels';
import { useGameStore } from '../../src/store/gameStore';

/**
 * Revisão 14 (prints do Thiago, 2026-12-16):
 * 1) botões do Menu desalinhados; 2) título/favicon da aba;
 * 3) placa do parceiro horrível + HP duplicado + selo 9px.
 */
const css = readFileSync('src/styles/app.css', 'utf8');
const rev14 = css.slice(css.indexOf('Revisão 14'));
const html = readFileSync('index.html', 'utf8');

afterEach(cleanup);

describe('revisão 14 — Menu, título e placa do parceiro', () => {
  it('título da página é só "PokéClicker" e favicon é a Pokébola embutida', () => {
    expect(html).toContain('<title>PokéClicker</title>');
    expect(html).toMatch(/rel="icon"[^>]*href="data:image\/png;base64,/);
  });

  it('ações do Menu têm a mesma classe de largura total', () => {
    const state = useGameStore.getState().state;
    render(<MenuPanel state={state} />);
    for (const label of ['Rever tutorial', 'Copiar save', 'Apagar save e recomeçar…']) {
      expect(screen.getByRole('button', { name: label }).className).toContain('menu-action');
    }
    expect(rev14).toMatch(/\.menu-action \{[^}]*width: 100%;/s);
  });

  it('placa do parceiro: selo HP único em texto, EXP com trilho, sem duplicar', () => {
    const { container } = render(
      <HpPlate name="Charizard" level={100} hp={1548} maxHp={1548} side="partner" expFraction={0.4} />,
    );
    const labels = container.querySelectorAll('.plate-hp-label');
    expect(labels).toHaveLength(1);
    expect(labels[0].textContent).toBe('HP');
    // Nenhum selo sobreposto via ::after (era o HP duplicado de 9px).
    expect(css).not.toContain(".plate-hp-bar::after");
    expect(css).not.toMatch(/font-size:\s*9px/);
    expect(rev14).toMatch(/\.plate-hp-label \{[^}]*font-size: 12px;/s);
    // Selo do sprite recortado por deslocamento da imagem da barra.
    expect(rev14).toContain('left: -22.23cqw');
    // EXP em linha própria com trilho (visível mesmo zerada).
    expect(container.querySelector('.plate-exp-row .plate-exp-bar')).not.toBeNull();
    expect(container.querySelector('.plate-exp-label')?.textContent).toBe('EXP');
    // Parceiro com a mesma largura do inimigo (284px), sem notch/bolinha.
    expect(rev14).toContain('.hp-plate.databox.is-partner { width: 284px; }');
    expect(css).not.toContain('.plate-hp-clip::after');
  });

  it('placa do inimigo também usa o selo único (padrão aprovado)', () => {
    const { container } = render(
      <HpPlate name="Rattata" level={5} hp={4} maxHp={15} side="foe" />,
    );
    expect(container.querySelectorAll('.plate-hp-label')).toHaveLength(1);
    expect(container.querySelector('.plate-exp-row')).toBeNull();
    fireEvent.click(container.querySelector('.hp-plate')!);
  });
});

describe('revisão 14 — grounded x levitadores', () => {
  it('lista documentada: fantasmas/ímãs/psíquicos levitam, o resto assenta', async () => {
    const { isLevitating } = await import('../../src/data/levitation');
    for (const id of [92, 93, 94, 109, 110, 81, 82, 151, 150, 63, 64, 65, 137, 10037, 10044]) {
      expect(isLevitating(id), String(id)).toBe(true);
    }
    for (const id of [4, 6, 25, 16, 76, 10038, 10043]) {
      expect(isLevitating(id), String(id)).toBe(false);
    }
    // Idle genérico desligado nos dois lados; levitação só com a classe.
    expect(rev14).toMatch(/\.partner-back,\s*\.enemy-sprite \.pokemon-sprite,[^}]*animation: none;/s);
    expect(rev14).toContain('@keyframes levitate-bob');
    expect(rev14).toContain('prefers-reduced-motion: reduce');
  });
});

describe('revisão 14 — Mega na Pokédex (só visualização)', () => {
  async function renderDex(overrides: Record<string, unknown>, speciesId: number) {
    const { DexDetailScreen } = await import('../../src/ui/panels');
    const base = useGameStore.getState().state;
    const state = {
      ...base,
      dexSeen: [speciesId],
      dexCaught: [speciesId],
      ...overrides,
    } as typeof base;
    const snapshot = JSON.stringify(state);
    const utils = render(
      <DexDetailScreen state={state} speciesId={speciesId} onClose={() => {}} onNavigate={() => {}} />,
    );
    return { ...utils, state, snapshot };
  }

  it('com a pedra: Mega Evoluir roda a cinemática e mostra o Mega; desativar volta', async () => {
    const { container, state, snapshot } = await renderDex(
      { megaStones: ['charizardite-y'], selectedMegaStone: 'charizardite-y' },
      6,
    );
    fireEvent.click(screen.getByRole('button', { name: /Mega Evoluir \(Charizardite Y\)/ }));
    // Cinemática top reaproveitada: bola preta + pulável.
    expect(container.querySelector('.mega-cinematic .mega-black-ball')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Pular animação' }));
    expect(screen.getByRole('heading', { name: /Mega Charizard Y/ })).toBeTruthy();
    const sprite = container.querySelector('.dex-detail-sprite .pokemon-sprite');
    expect(sprite?.getAttribute('src')).toMatch(/^data:image\/(png;base64,|gif)/);
    expect(sprite?.className).toContain('mega-contour-glow');
    fireEvent.click(screen.getByRole('button', { name: 'Desativar Mega' }));
    expect(screen.getByRole('heading', { name: /^Charizard/ })).toBeTruthy();
    expect(container.querySelector('.dex-detail-sprite .pokemon-sprite')?.getAttribute('src')).toMatch(/^data:image\/(png;base64,|gif)/);
    // Nada consumido/alterado: estado idêntico ao de entrada.
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('Charizard X/Y: padrão é a escolha existente; trocar a prévia não grava', async () => {
    const { state, snapshot } = await renderDex(
      {
        megaStones: ['charizardite-x', 'charizardite-y'],
        selectedMegaStone: 'charizardite-x',
      },
      6,
    );
    expect(screen.getByRole('button', { name: /Mega Evoluir \(Charizardite X\)/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Charizardite Y' }));
    expect(screen.getByRole('button', { name: /Mega Evoluir \(Charizardite Y\)/ })).toBeTruthy();
    expect(state.selectedMegaStone).toBe('charizardite-x');
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('sem a pedra daquele Pokémon, não há botão Mega', async () => {
    await renderDex({ megaStones: ['venusaurite'] }, 6);
    expect(screen.queryByRole('button', { name: /Mega Evoluir/ })).toBeNull();
  });
});

describe('revisão 14 — wheel da árvore de talentos', () => {
  it('wheel sobre o mapa dá zoom e preventDefault (sem scrollar a página)', async () => {
    const { ProgressPanel } = await import('../../src/ui/progression');
    const state = useGameStore.getState().state;
    const { container } = render(
      <ProgressPanel state={state} onRebirthRequest={() => {}} />,
    );
    const map = container.querySelector('.talent-map')!;
    const inner = container.querySelector('.talent-map-inner') as HTMLElement;
    expect(inner.style.transform).toContain('scale(1)');
    const zoomIn = new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true });
    fireEvent(map, zoomIn);
    expect(zoomIn.defaultPrevented).toBe(true);
    expect(inner.style.transform).toContain('scale(1.1)');
    const zoomOut = new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true });
    fireEvent(map, zoomOut);
    expect(zoomOut.defaultPrevented).toBe(true);
    expect(inner.style.transform).toContain('scale(1)');
    // Botões e Centralizar continuam funcionando.
    fireEvent.click(screen.getByRole('button', { name: 'Zoom +' }));
    expect(inner.style.transform).toContain('scale(1.2)');
    fireEvent.click(screen.getByRole('button', { name: 'Centralizar na Fogueira' }));
    expect(inner.style.transform).toContain('scale(1)');
  });
});
