import { useEffect, useRef } from 'react';

/**
 * Failsafe para overlays não-bloqueantes (captura, celebrações/eventos
 * de Mega Stone): garante expiração por deadline duro a partir da
 * montagem/chave e limpeza imediata com Esc, sem depender de timers
 * agendados em handlers de evento.
 */
export function useOverlayFailsafe(
  activeKey: string | number | null,
  hardDeadlineMs: number,
  onExpire: () => void,
) {
  const expireRef = useRef(onExpire);
  useEffect(() => { expireRef.current = onExpire; });
  useEffect(() => {
    if (activeKey === null) return;
    const timer = setTimeout(() => expireRef.current(), hardDeadlineMs);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expireRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [activeKey, hardDeadlineMs]);
}
