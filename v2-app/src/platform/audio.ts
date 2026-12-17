/**
 * Áudio sintetizado (WebAudio próprio, sem assets): SFX chiptune com
 * mute/volume persistidos pela store de settings. Desbloqueio no primeiro
 * gesto do jogador. Nenhum arquivo de áudio de terceiros.
 */
import { playZzfx, preloadZzfx, type ZzfxCue } from './zzfxLayer';

const MAX_VOICES = 14;
const THROTTLE_MS: Record<string, number> = {
  hit: 45, crit: 90, ui: 40, tick: 55, purchase: 70, shake: 90,
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private activeVoices = 0;
  private lastPlayed = new Map<string, number>();
  /** Contadores p/ teste: vozes criadas e descartadas por throttle/teto. */
  voicesStarted = 0;
  voicesDropped = 0;
  muted = false;
  volume = 0.7;
  /** ZzFX é camada retrô opcional: nasce desligada e só carrega no toggle. */
  zzfxEnabled = false;

  get voicesActive(): number {
    return this.activeVoices;
  }

  /** Throttle por família de som: clique rápido/multi-spin nunca estoura. */
  private gate(kind: string): boolean {
    const now = performance.now();
    const minGap = THROTTLE_MS[kind] ?? 0;
    const last = this.lastPlayed.get(kind) ?? -Infinity;
    if (now - last < minGap) {
      this.voicesDropped++;
      return false;
    }
    this.lastPlayed.set(kind, now);
    return true;
  }

  unlock(): void {
    if (typeof AudioContext === 'undefined') return;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return; // WebAudio indisponível/bloqueado: jogo segue sem som.
      }
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : this.volume;
      // Compressor como teto: muitas vozes juntas não clipam.
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -18;
        compressor.ratio.value = 8;
        this.sfxGain.connect(compressor).connect(this.ctx.destination);
      } else {
        this.sfxGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGain();
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    this.applyGain();
    if (this.zzfxEnabled && !this.muted) preloadZzfx(this.volume);
  }

  setZzfxEnabled(enabled: boolean): void {
    this.zzfxEnabled = enabled;
    if (enabled && !this.muted) preloadZzfx(this.volume);
  }

  private zzfx(cue: ZzfxCue): boolean {
    return this.zzfxEnabled && !this.muted && playZzfx(cue, this.volume);
  }

  private applyGain(): void {
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  private blip(freq: number, ms: number, type: OscillatorType = 'square', delayMs = 0, vol = 0.15): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    if (this.activeVoices >= MAX_VOICES) {
      this.voicesDropped++;
      return;
    }
    this.activeVoices++;
    this.voicesStarted++;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const start = this.ctx.currentTime + delayMs / 1000;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + ms / 1000);
    osc.connect(gain).connect(this.sfxGain);
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
    osc.start(start);
    osc.stop(start + ms / 1000 + 0.02);
  }

  /** Varredura de frequência (carga Mega, arremesso, amanhecer). */
  private sweep(from: number, to: number, ms: number, type: OscillatorType = 'sine', delayMs = 0, vol = 0.14): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    if (this.activeVoices >= MAX_VOICES) {
      this.voicesDropped++;
      return;
    }
    this.activeVoices++;
    this.voicesStarted++;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const start = this.ctx.currentTime + delayMs / 1000;
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + ms / 1000);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + Math.min(0.12, ms / 3000));
    gain.gain.exponentialRampToValueAtTime(0.001, start + ms / 1000);
    osc.connect(gain).connect(this.sfxGain);
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
    osc.start(start);
    osc.stop(start + ms / 1000 + 0.02);
  }

  private arpeggio(notes: number[], stepMs = 90, type: OscillatorType = 'square'): void {
    notes.forEach((freq, i) => this.blip(freq, stepMs + 40, type, i * stepMs));
  }

  hit(crit = false): void {
    if (!this.gate(crit ? 'crit' : 'hit')) return;
    if (this.zzfx(crit ? 'crit' : 'hit')) return;
    this.blip(crit ? 880 : 420 + Math.random() * 80, crit ? 150 : 70);
    if (crit) {
      this.blip(1320, 120, 'square', 40);
      this.sweep(1500, 500, 160, 'sawtooth', 10, 0.05);
    }
  }

  ko(): void {
    if (this.zzfx('coin')) return;
    this.blip(300, 90, 'triangle');
    this.blip(180, 140, 'triangle', 70);
  }

  throwBall(): void {
    this.blip(500, 80, 'sine');
    this.blip(750, 90, 'sine', 70);
  }

  ballShake(): void {
    if (!this.gate('shake')) return;
    this.blip(220, 60, 'square', 0, 0.08);
  }

  captureSuccess(): void {
    if (this.zzfx('capture')) return;
    this.arpeggio([660, 880, 990, 1320], 110);
  }

  captureFail(): void {
    if (this.zzfx('fail')) return;
    this.blip(400, 100, 'triangle');
    this.blip(260, 160, 'triangle', 90);
  }

  levelUp(): void {
    this.arpeggio([523, 659, 784], 80);
  }

  evolution(): void {
    this.arpeggio([392, 523, 659, 784, 1047], 130, 'triangle');
  }

  badge(): void {
    if (this.zzfx('win')) return;
    this.arpeggio([523, 659, 784, 1047, 784, 1047], 120);
  }

  hatch(): void {
    this.arpeggio([784, 988, 1175], 100, 'sine');
  }

  rouletteTick(): void {
    if (!this.gate('tick')) return;
    this.blip(900 + Math.random() * 200, 40, 'square', 0, 0.06);
  }

  rouletteWin(): void {
    if (this.zzfx('roulette')) return;
    this.arpeggio([659, 784, 988, 1319], 90);
  }

  bossLose(): void {
    this.arpeggio([392, 330, 262], 140, 'triangle');
  }

  heal(): void {
    this.arpeggio([659, 880], 90, 'sine');
  }

  uiClick(): void {
    if (!this.gate('ui')) return;
    this.blip(700, 45, 'square', 0, 0.07);
  }

  /** Compra na loja/árvore: caixa registradora chiptune curta. */
  purchase(): void {
    if (!this.gate('purchase')) return;
    this.blip(988, 70, 'square', 0, 0.1);
    this.blip(1319, 110, 'square', 60, 0.1);
  }

  talentUnlock(): void {
    this.arpeggio([659, 880, 1109, 1319], 95, 'triangle');
    this.sweep(500, 1400, 420, 'sine', 40, 0.07);
  }

  /** Mega: carga crescente → quebra da bola preta → revelação. */
  megaEvolution(): void {
    this.sweep(160, 1250, 950, 'sawtooth', 0, 0.07);
    this.sweep(320, 1900, 950, 'sine', 120, 0.06);
    this.blip(90, 320, 'triangle', 980, 0.22);
    this.sweep(2200, 300, 260, 'square', 1000, 0.05);
    this.arpeggio([523, 659, 784, 1047, 1319], 105, 'square');
    // Revelação alinhada ao flash (~1,9s da cinemática).
    this.arpeggio([784, 988, 1175, 1568], 120, 'triangle');
  }

  /** Rebirth: escurecer grave → amanhecer ascendente. */
  rebirth(): void {
    this.sweep(420, 90, 1100, 'triangle', 0, 0.13);
    this.sweep(196, 784, 1500, 'sine', 1150, 0.11);
    this.arpeggio([392, 523, 659, 784], 150, 'sine');
  }

  gymWin(): void {
    if (this.zzfx('win')) return;
    this.arpeggio([523, 659, 784, 1047, 784, 1047, 1319], 115);
  }

  synchrony(): void {
    this.sweep(600, 1500, 380, 'sine', 0, 0.09);
    this.blip(1568, 140, 'square', 300, 0.07);
  }
}

export const audio = new AudioEngine();
