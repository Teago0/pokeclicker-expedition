/**
 * Simulador de balanceamento (Fase 0 §6): bot casual sem Rebirth/Mega joga a
 * campanha inteira no core real. Relatório: TTK por etapa, ritmo
 * 5min/1h/1dia (tempo ativo), tempo até cada insígnia e a Liga, PM da
 * primeira renascença. Uso: npm run sim
 */
import { BALANCE, prestigeGain } from '../src/config/balance';
import { offlineProgress } from '../src/core/offline';
import { farmSweep, rebirthScenarioState, runSimulation } from './bot';

function fmt(seconds: number): string {
  if (seconds < 90) return `${seconds.toFixed(0)}s`;
  if (seconds < 5400) return `${(seconds / 60).toFixed(1)}min`;
  return `${(seconds / 3600).toFixed(2)}h`;
}

const startedAt = Date.now();
const report = runSimulation();
const state = report.finalState;

console.log('=== PokéClicker v2 — simulação bot casual (2,5 cliques/s, SEM Rebirth/Mega) ===\n');
console.log(`Liga vencida: ${report.leagueWon ? 'SIM' : 'NÃO'} em ${fmt(report.totalSeconds)} de jogo ativo`);
console.log(`Derrotas em chefe: ${report.bossLosses} · maior gap sem compra: ${fmt(report.maxPurchaseGapSeconds)}`);
console.log(
  `Final: etapa ${state.stage}, Pokédex ${state.dexCaught.length}/151, parceiro Nv ${state.team[state.partnerIndex]?.level}, ` +
    `₽ vitalício da run ${Math.floor(state.runLifetimeMoney).toLocaleString('pt-BR')}`,
);
console.log(
  `PM da 1ª renascença (run completa): ${prestigeGain(state.runLifetimeMoney, state.runBadges)} (âncora 20–28)`,
);

console.log('\n-- Ritmo (tempo ativo) --');
for (const snap of report.snapshots) {
  console.log(
    `${fmt(snap.atSeconds).padStart(6)}: etapa ${snap.stage}, ${snap.badges} insígnias, Pokédex ${snap.dex}, ` +
      `parceiro Nv ${snap.partnerLevel}, ₽ ${snap.money.toLocaleString('pt-BR')}`,
  );
}
console.log(
  `Projeção de sessões: a 30min/dia de jogo ativo, a campanha fecha em ~${Math.max(1, Math.ceil(report.totalSeconds / 1800))} dias ` +
    `(offline acelera entre sessões).`,
);
// Teto offline como referência de retorno.
const offline = offlineProgress({ ...state, lastSeenAt: 0 }, BALANCE.offline.capHours * 3600 * 1000);
console.log(
  `Offline (teto ${BALANCE.offline.capHours}h na etapa final): ${offline.kills.toLocaleString('pt-BR')} KOs, ` +
    `₽ ${offline.money.toLocaleString('pt-BR')}, ${offline.xp.toLocaleString('pt-BR')} XP`,
);

console.log('\n-- Insígnias --');
report.badgeTimes.forEach((t, i) => console.log(`Insígnia ${i + 1}: ${fmt(t)}`));

console.log('\n-- TTK ao entrar na etapa (alvo 2,5–4s) --');
for (const entry of report.ttkOnEntry) {
  const flag = entry.ttk < BALANCE.targets.ttkOnRouteEntry[0] ? 'rápido' : entry.ttk > BALANCE.targets.ttkOnRouteEntry[1] ? 'LENTO' : 'ok';
  console.log(
    `Etapa ${String(entry.stage).padStart(2)} ${entry.name.padEnd(38)} TTK ${entry.ttk.toFixed(1)}s (${flag})`,
  );
}

console.log('\n-- Economia observada por etapa (bot, ₽/min na etapa) --');
for (const entry of report.stageStats) {
  if (entry.seconds < 5) continue;
  const perMinute = entry.moneyEarned / (entry.seconds / 60);
  console.log(
    `Etapa ${String(entry.stage).padStart(2)} ${entry.name.padEnd(38)} ${fmt(entry.seconds).padStart(7)} · ` +
      `₽/min ${Math.round(perMinute).toLocaleString('pt-BR').padStart(8)} · KOs ${entry.kos} · ` +
      `capturas ${entry.captures} · gasto ₽ ${Math.round(entry.moneySpent).toLocaleString('pt-BR')}`,
  );
}

console.log('\n-- Varredura de farm (mesmo poder, estado final da run) --');
const sweep = farmSweep(state);
const bestRoute = sweep.find((c) => c.kind === 'route');
for (const candidate of sweep.slice(0, 8)) {
  const ratio = bestRoute ? candidate.moneyPerMinute / bestRoute.moneyPerMinute : 1;
  console.log(
    `${candidate.kind === 'rematch' ? 'REVANCHE' : 'rota    '} ${candidate.label.padEnd(42)} ` +
      `₽/min ${Math.round(candidate.moneyPerMinute).toLocaleString('pt-BR').padStart(9)} (${ratio.toFixed(2)}× melhor rota)`,
  );
}

console.log('\n-- Aceleração do Rebirth (Fase 3) --');
const firstRebirth = runSimulation(12, 20261215, {
  initialState: rebirthScenarioState(state, 'first'),
  useMega: true,
});
const fullTree = runSimulation(12, 20261215, {
  initialState: rebirthScenarioState(state, 'full'),
  useMega: true,
});
const accel = (seconds: number) => ((1 - seconds / report.totalSeconds) * 100).toFixed(1);
console.log(
  `1ª renascença (talentos + Mega): Liga em ${fmt(firstRebirth.totalSeconds)} — ${accel(firstRebirth.totalSeconds)}% mais rápido (alvo 18–25%)`,
);
console.log(
  `2ª run com árvore completa (60 PM + Mega): Liga em ${fmt(fullTree.totalSeconds)} — ${accel(fullTree.totalSeconds)}% mais rápido (alvo 30–40%)`,
);

console.log(`\n(simulação rodou em ${((Date.now() - startedAt) / 1000).toFixed(1)}s reais)`);
if (!firstRebirth.leagueWon || !fullTree.leagueWon) {
  console.error('\nFALHA: bot de renascença não zerou a Liga.');
  process.exit(1);
}
if (!report.leagueWon) {
  console.error('\nFALHA: bot sem Rebirth NÃO zerou a Liga — balanceamento errado.');
  process.exit(1);
}
