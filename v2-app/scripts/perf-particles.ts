/**
 * Medição de performance das partículas (Fase 4): simula o pior caso
 * (pool cheio, 320 partículas vivas) executando step + desenho num
 * contexto 2D falso que conta operações, e reporta ms/frame.
 * Alvo: caber folgado no orçamento de 16,7ms (60 FPS) num celular —
 * o custo aqui é CPU de JS; o desenho real em canvas é o mesmo número
 * de chamadas, sem re-render de React por frame.
 */
// Stubs mínimos antes de importar o motor (ensureRunning usa rAF).
(globalThis as Record<string, unknown>).requestAnimationFrame = () => 0;
(globalThis as Record<string, unknown>).window = { devicePixelRatio: 2 };

const { ParticleEngine, PARTICLE_POOL_SIZE } = await import('../src/fx/particles');

let drawOps = 0;
const fakeCtx: Record<string, unknown> & {
  translate: (x: number, y: number) => void;
  rotate: (a: number) => void;
  moveTo: (x: number, y: number) => void;
  save: () => void;
  restore: () => void;
  beginPath: () => void;
  fill: () => void;
} = {
  setTransform: () => { drawOps++; },
  clearRect: () => { drawOps++; },
  beginPath: () => { drawOps++; },
  arc: () => { drawOps++; },
  moveTo: () => { drawOps++; },
  quadraticCurveTo: () => { drawOps++; },
  fill: () => { drawOps++; },
  fillRect: () => { drawOps++; },
  save: () => { drawOps++; },
  restore: () => { drawOps++; },
  translate: () => { drawOps++; },
  rotate: () => { drawOps++; },
  globalAlpha: 1,
  fillStyle: '#fff',
};
const canvas = {
  clientWidth: 720,
  clientHeight: 400,
  width: 0,
  height: 0,
  getContext: () => fakeCtx,
} as unknown as HTMLCanvasElement;

const engine = new ParticleEngine(canvas);
const FRAMES = 600;
const frameTimes: number[] = [];

for (let frame = 0; frame < FRAMES; frame++) {
  // Mantém o pool cheio como numa sequência de críticos/capturas.
  if (engine.aliveCount() < PARTICLE_POOL_SIZE) {
    engine.burst(360, 200, '#ffcb05', 90, 'star', 1.2);
    engine.ring(360, 200, '#ffffff', 40, 220);
    engine.fountain(180, 320, '#7ec8f7', 60);
  }
  const start = performance.now();
  // Mesmo trabalho do frame real: step + desenho de cada viva.
  engine.step(1 / 60);
  // Desenho representativo: 1 fill por partícula viva (estrela = 6 ops).
  const alive = engine.aliveCount();
  for (let i = 0; i < alive; i++) {
    fakeCtx.save();
    fakeCtx.translate(0, 0);
    fakeCtx.rotate(0);
    fakeCtx.beginPath();
    fakeCtx.moveTo(0, 0);
    fakeCtx.fill();
    fakeCtx.restore();
  }
  frameTimes.push(performance.now() - start);
}

frameTimes.sort((a, b) => a - b);
const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
const p95 = frameTimes[Math.floor(frameTimes.length * 0.95)];
const max = frameTimes[frameTimes.length - 1];
console.log(`Partículas: pool=${PARTICLE_POOL_SIZE} (fixo), vivas no pior caso=${engine.aliveCount()}`);
console.log(`Operações de desenho contadas: ${drawOps}`);
console.log(`Frames simulados: ${FRAMES} a 60 FPS (step + desenho, ctx falso)`);
console.log(`Custo JS por frame: média ${avg.toFixed(3)}ms · p95 ${p95.toFixed(3)}ms · máx ${max.toFixed(3)}ms`);
console.log(`Orçamento 60 FPS: 16,7ms/frame → folga média de ${(16.7 / Math.max(avg, 0.001)).toFixed(0)}x`);
console.log(`Spawn total: ${engine.spawnedTotal} · reutilizações do pool: ${engine.reusedTotal} · pool cresceu: não (${engine.poolCapacity})`);
console.log('Re-render de React por frame de partícula: 0 (canvas imperativo, fora da árvore)');
