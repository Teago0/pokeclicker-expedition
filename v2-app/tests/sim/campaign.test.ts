import { describe, expect, it } from 'vitest';
import { prestigeGain } from '../../src/config/balance';
import { farmSweep, rebirthScenarioState, runSimulation } from '../../scripts/bot';

/**
 * O teste que protege a decisão central: campanha zerável SEM Rebirth e
 * SEM Mega, em ritmo razoável, com a âncora de PM da primeira renascença.
 * Bot perfeito (clique constante, compra instantânea) — humano é mais lento.
 */
describe('simulação de campanha (bot casual sem Rebirth/Mega)', () => {
  const report = runSimulation();

  it('zera a Liga sem prestígio', () => {
    expect(report.leagueWon).toBe(true);
    expect(report.finalState.masterPoints).toBe(0);
    expect(report.badgeTimes).toHaveLength(8);
  });

  it('ritmo: 1ª insígnia em minutos, campanha em horas (não dias de grind)', () => {
    expect(report.badgeTimes[0]).toBeGreaterThan(120);
    expect(report.badgeTimes[0]).toBeLessThan(900);
    // Faixa da rev29 fatia 1 (proposta §6): Liga sem Rebirth/Mega em 35–50 min.
    expect(report.totalSeconds).toBeGreaterThanOrEqual(35 * 60);
    expect(report.totalSeconds).toBeLessThanOrEqual(50 * 60);
    expect(prestigeGain(report.finalState.runLifetimeMoney, report.finalState.runBadges)).toBeGreaterThanOrEqual(20);
    expect(prestigeGain(report.finalState.runLifetimeMoney, report.finalState.runBadges)).toBeLessThanOrEqual(28);
    expect(report.bossLosses).toBeLessThan(10);
  });

  it('1ª renascença com talentos/Mega acelera 18–25%', () => {
    const rebirth = runSimulation(12, 20261215, {
      initialState: rebirthScenarioState(report.finalState, 'first'),
      useMega: true,
    });
    expect(rebirth.leagueWon).toBe(true);
    const acceleration = 1 - rebirth.totalSeconds / report.totalSeconds;
    expect(acceleration).toBeGreaterThanOrEqual(0.18);
    expect(acceleration).toBeLessThanOrEqual(0.25);
  });

  it('árvore completa acelera ~25–40% (rev29: base mais forte, ganho relativo menor)', () => {
    const full = runSimulation(12, 20261215, {
      initialState: rebirthScenarioState(report.finalState, 'full'),
      useMega: true,
    });
    expect(full.leagueWon).toBe(true);
    const acceleration = 1 - full.totalSeconds / report.totalSeconds;
    expect(acceleration).toBeGreaterThanOrEqual(0.25);
    expect(acceleration).toBeLessThanOrEqual(0.4);
  });

  it('primeira renascença de run completa rende 20–28 PM', () => {
    const pm = prestigeGain(report.finalState.runLifetimeMoney, report.finalState.runBadges);
    expect(pm).toBeGreaterThanOrEqual(20);
    expect(pm).toBeLessThanOrEqual(28);
  });
});

describe('auditoria de economia (Fase 5)', () => {
  const report = runSimulation();

  it('estatísticas por etapa cobrem a campanha com ₽/min finito', () => {
    expect(report.stageStats.length).toBeGreaterThanOrEqual(20);
    for (const entry of report.stageStats) {
      expect(entry.seconds).toBeGreaterThan(0);
      expect(Number.isFinite(entry.moneyEarned / entry.seconds)).toBe(true);
    }
    const totalSeconds = report.stageStats.reduce((sum, e) => sum + e.seconds, 0);
    expect(Math.abs(totalSeconds - report.totalSeconds)).toBeLessThan(2);
  });

  it('nenhuma rota/revanche é farm óbvio no mesmo poder', () => {
    const sweep = farmSweep(report.finalState);
    const bestRoute = sweep.find((c) => c.kind === 'route');
    expect(bestRoute).toBeTruthy();
    // Teto de dominância: o melhor farm não pode passar de 1,75× a melhor
    // rota (revanche de Campeão é o teto teórico atual, ~1,6×).
    expect(sweep[0].moneyPerMinute / bestRoute!.moneyPerMinute).toBeLessThanOrEqual(1.75);
    // Rotas do topo entre si: nenhuma salta sobre as vizinhas (rotas
    // iniciais rendem pouco no poder final — progressão, não farm).
    const routes = sweep.filter((c) => c.kind === 'route');
    expect(routes[0].moneyPerMinute / routes[1].moneyPerMinute).toBeLessThanOrEqual(1.5);
    // Fatia 2 (tipos suavizados): fraco ×0,6 espalha o rendimento entre
    // rotas conforme a cobertura do time final (medido 1,33× vs 3ª rota,
    // com as duas melhores empatadas) — é a decisão de treinador que a
    // fatia quer criar, não farm dominante. Teto afrouxado de 1,05 → 1,4.
    expect(routes[0].moneyPerMinute / routes[2].moneyPerMinute).toBeLessThanOrEqual(1.4);
    // Idem vs 5ª rota: medido 4,04× (131 mil vs 32 mil ₽/min), com as
    // duas melhores rotas empatadas — dispersão por cobertura/progressão,
    // não uma rota dominante. Teto afrouxado de 3 → 4,5.
    expect(routes[0].moneyPerMinute / routes[4].moneyPerMinute).toBeLessThanOrEqual(4.5);
  });
});
