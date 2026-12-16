/**
 * Controlador do hold-to-attack (Marco 2.5).
 *
 * Bug corrigido: segurar o ataque e disparar a captura deixava o
 * setInterval órfão (o overlay de captura cobre o palco e o pointerup
 * nunca chega ao botão do inimigo), virando um auto-clicker travado.
 * Aqui o estado tem dono único e limpeza determinística: quem chama
 * `stop()` — captura, pointerup/cancel/leave, blur, modal — mata o
 * timer na hora, e `start()` repetido nunca empilha um segundo timer.
 */
export interface HoldScheduler {
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (handle: unknown) => void;
}

const defaultScheduler: HoldScheduler = {
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

export class HoldAttackController {
  private timer: unknown = null;
  private readonly attack: () => void;
  private readonly intervalMs: number;
  private readonly scheduler: HoldScheduler;

  constructor(attack: () => void, intervalMs: number, scheduler: HoldScheduler = defaultScheduler) {
    this.attack = attack;
    this.intervalMs = intervalMs;
    this.scheduler = scheduler;
  }

  get holding(): boolean {
    return this.timer !== null;
  }

  /** Primeiro golpe imediato; repetições na cadência configurada. */
  start(): void {
    if (this.timer !== null) return;
    this.attack();
    this.timer = this.scheduler.setInterval(this.attack, this.intervalMs);
  }

  /** Idempotente: pode ser chamado por qualquer caminho de limpeza. */
  stop(): void {
    if (this.timer === null) return;
    this.scheduler.clearInterval(this.timer);
    this.timer = null;
  }
}
