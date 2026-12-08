let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  baseVolume = 0.08,
  masterVolume = 0.7,
  delay = 0,
  freqEnd?: number
) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const vol = Math.max(0.001, baseVolume * masterVolume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Ignore autoplay errors
  }
}

export function playHitSound(enabled: boolean, volume: number, isCrit = false) {
  if (!enabled) return;
  if (isCrit) {
    playTone(480, 0.09, 'sawtooth', 0.09, volume, 0, 150);
    playTone(760, 0.08, 'square', 0.06, volume, 0.02, 260);
  } else {
    playTone(280, 0.07, 'triangle', 0.08, volume, 0, 110);
  }
}

export function playCoinSound(enabled: boolean, volume: number) {
  if (!enabled) return;
  playTone(987.77, 0.07, 'square', 0.045, volume, 0);
  playTone(1318.51, 0.14, 'square', 0.045, volume, 0.06);
}

export function playCatchSound(enabled: boolean, volume: number) {
  if (!enabled) return;
  playTone(523.25, 0.09, 'triangle', 0.08, volume, 0);
  playTone(659.25, 0.09, 'triangle', 0.08, volume, 0.08);
  playTone(783.99, 0.18, 'triangle', 0.09, volume, 0.16);
}

export function playBadgeFanfare(enabled: boolean, volume: number) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, idx === 3 ? 0.36 : 0.11, 'square', 0.055, volume, idx * 0.11);
  });
}

export function playEvolveSound(enabled: boolean, volume: number) {
  if (!enabled) return;
  const notes = [440, 554.37, 659.25, 880];
  notes.forEach((n, idx) => {
    playTone(n, 0.14, 'triangle', 0.08, volume, idx * 0.09);
  });
}

export function playEventSound(enabled: boolean, volume: number) {
  if (!enabled) return;
  playTone(660, 0.08, 'sine', 0.08, volume, 0);
  playTone(880, 0.08, 'sine', 0.08, volume, 0.07);
  playTone(1174.66, 0.2, 'sine', 0.09, volume, 0.14);
}
