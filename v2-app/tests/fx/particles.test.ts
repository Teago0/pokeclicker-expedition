import { describe, expect, it, vi } from 'vitest';
import { PARTICLE_POOL_SIZE, ParticleEngine } from '../../src/fx/particles';

function fakeCanvas(): HTMLCanvasElement {
  return {
    clientWidth: 640,
    clientHeight: 400,
    width: 0,
    height: 0,
    getContext: () => null,
  } as unknown as HTMLCanvasElement;
}

describe('ParticleEngine — object pooling (Fase 4)', () => {
  it('pool fixo: reutiliza partículas mortas sem crescer', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const engine = new ParticleEngine(fakeCanvas());
    expect(engine.poolCapacity).toBe(PARTICLE_POOL_SIZE);
    for (let round = 0; round < 12; round++) {
      engine.burst(100, 100, '#fff', 120, 'star');
      engine.ring(100, 100, '#ffcb05', 40);
      engine.fountain(100, 200, '#7ec8f7', 60);
      expect(engine.aliveCount()).toBeLessThanOrEqual(PARTICLE_POOL_SIZE);
      // Envelhece tudo até morrer.
      for (let i = 0; i < 40; i++) engine.step(0.1);
      expect(engine.aliveCount()).toBe(0);
    }
    expect(engine.poolCapacity).toBe(PARTICLE_POOL_SIZE);
    expect(engine.spawnedTotal).toBeGreaterThan(PARTICLE_POOL_SIZE * 4);
    expect(engine.reusedTotal).toBeGreaterThan(0);
    vi.unstubAllGlobals();
  });

  it('pool cheio recicla em vez de crescer ou travar', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const engine = new ParticleEngine(fakeCanvas());
    engine.burst(0, 0, '#fff', PARTICLE_POOL_SIZE + 500);
    expect(engine.aliveCount()).toBe(PARTICLE_POOL_SIZE);
    engine.burst(0, 0, '#fff', 200);
    expect(engine.aliveCount()).toBe(PARTICLE_POOL_SIZE);
    expect(engine.poolCapacity).toBe(PARTICLE_POOL_SIZE);
    vi.unstubAllGlobals();
  });

  it('reduced-motion reduz a contagem drasticamente', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const engine = new ParticleEngine(fakeCanvas());
    engine.reducedMotion = true;
    engine.burst(0, 0, '#fff', 100, 'star');
    expect(engine.aliveCount()).toBeLessThanOrEqual(4);
    vi.unstubAllGlobals();
  });

  it('step sem partículas vivas retorna false (loop para, sem custo)', () => {
    const engine = new ParticleEngine(fakeCanvas());
    expect(engine.step(0.016)).toBe(false);
  });
});
