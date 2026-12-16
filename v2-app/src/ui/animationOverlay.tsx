import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CommandButton } from './components';

/**
 * Marco 3.1 — blindagem global de overlays de animação.
 *
 * Causa raiz do soft-lock da Mega: o timer de término vivia num
 * useEffect dependente do callback `onDone`, que o App passava inline.
 * A cada render (relógio de 1s + ticks do jogo) o callback mudava de
 * identidade, o efeito limpava o timer e reagendava os 2,6s do zero —
 * o overlay nunca fechava. Nos testes o estado era estático (timers
 * falsos, sem loop), então o timer disparava e a quebra não aparecia.
 *
 * Este componente é o ÚNICO caminho para overlays de animação:
 * - callbacks guardados em ref: re-render NUNCA reinicia os timers;
 * - timer normal encerra em `expectedMs`;
 * - failsafe: se algo falhar, um deadline duro (`hardDeadlineMs`)
 *   encerra de qualquer jeito, e após o tempo esperado surgem botão
 *   de emergência + tecla Esc, mesmo com reduced-motion, blur,
 *   troca de aba ou modal aberto;
 * - `onDone`/`onMidpoint` disparam no máximo uma vez.
 */
export function AnimationOverlay({
  label,
  className,
  expectedMs,
  hardDeadlineMs,
  midpointMs,
  onMidpoint,
  onDone,
  skippable = false,
  skipLabel = 'Pular animação',
  children,
}: {
  label: string;
  className: string;
  expectedMs: number;
  hardDeadlineMs: number;
  midpointMs?: number;
  onMidpoint?: () => void;
  onDone: () => void;
  skippable?: boolean;
  skipLabel?: string;
  children: ReactNode;
}) {
  const callbacks = useRef({ onDone, onMidpoint });
  useEffect(() => {
    callbacks.current = { onDone, onMidpoint };
  });
  const finished = useRef(false);
  const midpointDone = useRef(false);
  const [overdue, setOverdue] = useState(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    try {
      if (!midpointDone.current && callbacks.current.onMidpoint) {
        midpointDone.current = true;
        callbacks.current.onMidpoint();
      }
      callbacks.current.onDone();
    } catch (error) {
      // Failsafe de verdade: se o término normal falhar, o overlay
      // continua fechável pelo botão de emergência/Esc/deadline duro.
      finished.current = false;
      console.error('AnimationOverlay: falha ao encerrar animação', error);
    }
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (midpointMs !== undefined) {
      timers.push(
        setTimeout(() => {
          if (!midpointDone.current && callbacks.current.onMidpoint) {
            midpointDone.current = true;
            callbacks.current.onMidpoint();
          }
        }, midpointMs),
      );
    }
    // Timer normal de término.
    timers.push(setTimeout(() => finishRef.current(), expectedMs));
    // Failsafe: após o tempo esperado, libera Esc/botão de emergência…
    timers.push(setTimeout(() => setOverdue(true), expectedMs + 400));
    // …e o deadline duro encerra mesmo se o timer normal falhar.
    timers.push(setTimeout(() => finishRef.current(), hardDeadlineMs));
    return () => timers.forEach(clearTimeout);
    // Montagem apenas: re-renders e callbacks novos não reiniciam nada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!overdue && !skippable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finishRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overdue, skippable]);

  return (
    <div className={className} role="dialog" aria-label={label}>
      {children}
      {skippable && !overdue && (
        <CommandButton onClick={() => finishRef.current()}>{skipLabel}</CommandButton>
      )}
      {overdue && (
        <CommandButton
          className="overlay-emergency"
          onClick={() => finishRef.current()}
          aria-label="Fechar animação (emergência)"
        >
          Fechar animação (Esc)
        </CommandButton>
      )}
    </div>
  );
}

