import { useSyncExternalStore } from 'react';

/** Relógio de 1s compartilhado (cooldowns/buffs) sem setState em efeito. */
let currentSecond = Math.floor(Date.now() / 1000);
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!timer) {
    timer = setInterval(() => {
      currentSecond = Math.floor(Date.now() / 1000);
      for (const l of listeners) l();
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function useNowMs(): number {
  return useSyncExternalStore(subscribe, () => currentSecond * 1000, () => 0);
}
