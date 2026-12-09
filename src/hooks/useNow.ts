import { useSyncExternalStore } from 'react';

type Listener = () => void;

const listeners = new Set<Listener>();
let currentNow = Date.now();
let intervalId: number | null = null;

function startClock() {
  if (intervalId !== null || typeof window === 'undefined') return;
  currentNow = Date.now();
  intervalId = window.setInterval(() => {
    currentNow = Date.now();
    for (const l of listeners) l();
  }, 1000);
}

function stopClockIfIdle() {
  if (listeners.size === 0 && intervalId !== null && typeof window !== 'undefined') {
    window.clearInterval(intervalId);
    intervalId = null;
  }
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  startClock();
  return () => {
    listeners.delete(listener);
    stopClockIfIdle();
  };
}

function getSnapshot() {
  return currentNow;
}

export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
