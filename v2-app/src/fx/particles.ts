/**
 * Partículas em Canvas 2D próprio com object pooling (Fase 4):
 * pool fixo pré-alocado, zero alocação por frame (o loop só lê/escreve
 * campos dos objetos existentes), DPR ≤ 1,5 e nenhum re-render de
 * React por frame — o canvas é imperativo, fora da árvore do React.
 * Formas: quadrado pixel, círculo e estrela de 4 pontas (brilho).
 */
export type ParticleShape = 'pixel' | 'circle' | 'star';

interface Particle {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: ParticleShape;
  gravity: number;
  drag: number;
  spin: number;
  angle: number;
}

export const PARTICLE_POOL_SIZE = 320;

export class ParticleEngine {
  private pool: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2,
    color: '#fff', shape: 'pixel' as ParticleShape, gravity: 320, drag: 0,
    spin: 0, angle: 0,
  }));
  private raf = 0;
  private cursor = 0;
  /** Contadores para teste de pooling/performance (sem alocação). */
  spawnedTotal = 0;
  reusedTotal = 0;
  framesRendered = 0;
  reducedMotion = false;
  quality: 'alta' | 'media' | 'baixa' = 'alta';

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  get poolCapacity(): number {
    return this.pool.length;
  }

  aliveCount(): number {
    let n = 0;
    for (const p of this.pool) if (p.alive) n++;
    return n;
  }

  private scaleCount(count: number): number {
    if (this.reducedMotion) count = Math.min(count, 4);
    else if (this.quality === 'baixa') count = Math.ceil(count / 3);
    else if (this.quality === 'media') count = Math.ceil(count * 0.65);
    return count;
  }

  /** Aloca do pool (reutiliza mortos; se cheio, recicla o mais antigo
   *  a partir do cursor — o pool NUNCA cresce). */
  private acquire(): Particle {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[(this.cursor + i) % this.pool.length];
      if (!p.alive) {
        this.cursor = (this.cursor + i + 1) % this.pool.length;
        if (this.spawnedTotal >= this.pool.length) this.reusedTotal++;
        return p;
      }
    }
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % this.pool.length;
    this.reusedTotal++;
    return p;
  }

  burst(
    x: number,
    y: number,
    color: string,
    count = 14,
    shape: ParticleShape = 'pixel',
    power = 1,
  ): void {
    const total = this.scaleCount(count);
    for (let i = 0; i < total; i++) {
      const p = this.acquire();
      const angle = Math.random() * Math.PI * 2;
      const speed = (40 + Math.random() * 140) * power;
      p.alive = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 60 * power;
      p.life = 0;
      p.maxLife = 0.45 + Math.random() * 0.4;
      p.size = shape === 'star' ? 5 + Math.random() * 6 : 2 + Math.random() * 3;
      p.color = color;
      p.shape = shape;
      p.gravity = shape === 'star' ? 90 : 320;
      p.drag = shape === 'star' ? 1.6 : 0.4;
      p.spin = (Math.random() - 0.5) * 9;
      p.angle = Math.random() * Math.PI;
      this.spawnedTotal++;
    }
    this.ensureRunning();
  }

  /** Anel de impacto (clique/crítico): partículas em círculo uniforme. */
  ring(x: number, y: number, color: string, count = 16, speed = 170): void {
    const total = this.scaleCount(count);
    for (let i = 0; i < total; i++) {
      const p = this.acquire();
      const angle = (i / Math.max(1, total)) * Math.PI * 2;
      p.alive = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed * 0.72;
      p.life = 0;
      p.maxLife = 0.34 + Math.random() * 0.12;
      p.size = 3;
      p.color = color;
      p.shape = 'pixel';
      p.gravity = 0;
      p.drag = 3.2;
      p.spin = 0;
      p.angle = angle;
      this.spawnedTotal++;
    }
    this.ensureRunning();
  }

  /** Fonte ascendente (Sincronia/evolução): sobe e cintila. */
  fountain(x: number, y: number, color: string, count = 26): void {
    const total = this.scaleCount(count);
    for (let i = 0; i < total; i++) {
      const p = this.acquire();
      p.alive = true;
      p.x = x + (Math.random() - 0.5) * 90;
      p.y = y + (Math.random() - 0.5) * 16;
      p.vx = (Math.random() - 0.5) * 36;
      p.vy = -(90 + Math.random() * 150);
      p.life = 0;
      p.maxLife = 0.7 + Math.random() * 0.6;
      p.size = 5 + Math.random() * 6;
      p.color = color;
      p.shape = 'star';
      p.gravity = -30;
      p.drag = 0.7;
      p.spin = (Math.random() - 0.5) * 6;
      p.angle = Math.random() * Math.PI;
      this.spawnedTotal++;
    }
    this.ensureRunning();
  }

  /** Avança a simulação (separado do desenho p/ teste sem canvas). */
  step(dt: number): boolean {
    let anyAlive = false;
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.alive = false; continue; }
      anyAlive = true;
      const dragFactor = Math.max(0, 1 - p.drag * dt);
      p.vx *= dragFactor;
      p.vy = p.vy * dragFactor + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
    return anyAlive;
  }

  private ensureRunning(): void {
    if (this.raf) return;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const ctx = this.canvas.getContext('2d');
      if (!ctx) { this.raf = 0; return; }
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const { clientWidth: w, clientHeight: h } = this.canvas;
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const anyAlive = this.step(dt);
      for (const p of this.pool) {
        if (!p.alive) continue;
        const fade = 1 - p.life / p.maxLife;
        ctx.globalAlpha = fade < 0 ? 0 : fade;
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'star') {
          const s = p.size * (0.55 + 0.45 * fade);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(0, 0, s, 0);
          ctx.quadraticCurveTo(0, 0, 0, s);
          ctx.quadraticCurveTo(0, 0, -s, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;
      this.framesRendered++;
      this.raf = anyAlive ? requestAnimationFrame(frame) : 0;
      if (!anyAlive) ctx.clearRect(0, 0, w, h);
    };
    this.raf = requestAnimationFrame(frame);
  }
}
