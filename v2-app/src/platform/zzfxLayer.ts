/**
 * Camada ZzFX opcional (MIT), desligada por padrão.
 *
 * O pacote cria AudioContext ao importar, então ele só é carregado
 * depois que o jogador liga o toggle no Menu. Se falhar, o áudio
 * sintetizado próprio continua sendo o caminho principal.
 */
export type ZzfxCue = 'hit' | 'crit' | 'coin' | 'capture' | 'fail' | 'win' | 'roulette';

const CUES: Record<ZzfxCue, (number | undefined)[]> = {
  hit: [0.55, 0.04, 330, 0.005, 0.02, 0.08, 1, 1.4, -4],
  crit: [0.8, 0.03, 880, 0.005, 0.04, 0.16, 1, 1.8, -9, undefined, undefined, undefined, undefined, undefined, undefined, undefined, 0.08],
  coin: [0.7, 0.02, 1320, 0.005, 0.05, 0.14, 1, 1.7, 4, undefined, 660, 0.04],
  capture: [0.85, 0.02, 660, 0.01, 0.08, 0.24, 1, 1.6, 5, undefined, 440, 0.08],
  fail: [0.65, 0.03, 330, 0.01, 0.06, 0.2, 2, 1.2, -5],
  win: [0.9, 0.02, 784, 0.01, 0.12, 0.34, 1, 1.7, 4, undefined, 523, 0.1],
  roulette: [0.85, 0.02, 1047, 0.01, 0.1, 0.3, 1, 1.8, 6, undefined, 698, 0.09],
};

type ZzfxModule = typeof import('zzfx');

let modulePromise: Promise<ZzfxModule | null> | null = null;
let loaded: ZzfxModule | null = null;

export function preloadZzfx(volume: number): void {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return;
  if (!modulePromise) {
    modulePromise = import('zzfx')
      .then((mod) => {
        loaded = mod;
        mod.ZZFX.volume = Math.min(0.42, Math.max(0, volume * 0.42));
        if (mod.ZZFX.audioContext.state === 'suspended') void mod.ZZFX.audioContext.resume();
        return mod;
      })
      .catch(() => null);
  } else if (loaded) {
    loaded.ZZFX.volume = Math.min(0.42, Math.max(0, volume * 0.42));
    if (loaded.ZZFX.audioContext.state === 'suspended') void loaded.ZZFX.audioContext.resume();
  }
}

export function playZzfx(cue: ZzfxCue, volume: number): boolean {
  if (!loaded) {
    preloadZzfx(volume);
    return false;
  }
  try {
    loaded.ZZFX.volume = Math.min(0.42, Math.max(0, volume * 0.42));
    if (loaded.ZZFX.audioContext.state === 'suspended') void loaded.ZZFX.audioContext.resume();
    loaded.zzfx(...CUES[cue]);
    return true;
  } catch {
    return false;
  }
}
