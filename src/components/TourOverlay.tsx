import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';

interface TourOverlayProps {
  onFinish: () => void;
}

interface TourStep {
  title: string;
  targetLabel: string;
  target: string;
  text: string;
}

interface TourGeometry {
  cardX: number;
  cardY: number;
  highlight: { left: number; top: number; width: number; height: number } | null;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: '1/4 • Arena de Batalha',
    targetLabel: 'Centro da Tela',
    target: 'arena',
    text: 'Aqui você clica nos Pokémon selvagens (ou aperta Espaço/Enter) para causar dano, ganhar ₽, XP e capturar novas espécies!',
  },
  {
    title: '2/4 • Meu Parceiro & Slots',
    targetLabel: 'Coluna Esquerda',
    target: 'team',
    text: 'Aqui fica seu Parceiro ativo e o Time de Elite. Você começa com 2 slots e pode comprar novos slots com Pokédollars!',
  },
  {
    title: '3/4 • PokéMart & Auto-Ataque',
    targetLabel: 'Coluna Direita',
    target: 'mart',
    text: 'Treine seu clique, compre Pokébolas especiais e desbloqueie o Auto-Ataque do Time para seus Pokémon atacarem sozinhos!',
  },
  {
    title: '4/4 • Rotas, Roleta & Talentos',
    targetLabel: 'Topo & Minimapa',
    target: 'header',
    text: 'Vença os abates da rota para desafiar Ginásios, gire a Roleta da Sorte e faça Rebirths em Talentos para liberar Ovos e Lab!',
  },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function visibleTargetRect(target: string): DOMRect | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-tour-target="${target}"]`)
  );
  for (const candidate of candidates) {
    const rect = candidate.getBoundingClientRect();
    const style = window.getComputedStyle(candidate);
    if (rect.width > 24 && rect.height > 24 && style.display !== 'none' && style.visibility !== 'hidden') {
      return rect;
    }
  }
  return null;
}

export const TourOverlay: React.FC<TourOverlayProps> = ({ onFinish }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [geometry, setGeometry] = useState<TourGeometry | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement | null>(null);
  const step = TOUR_STEPS[stepIdx];
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const measure = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;

    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const cardW = Math.min(340, viewportW - 32);
    const cardH = card.offsetHeight || 196;
    const margin = 16;
    const rect = visibleTargetRect(step.target);
    const compact = viewportW <= 900;

    let cardX = (viewportW - cardW) / 2;
    let cardY = (viewportH - cardH) / 2;

    if (compact) {
      // No mobile o card vira uma caixa de diálogo acima da navegação inferior,
      // deslizando entre os passos em vez de sumir e reaparecer no centro.
      cardY = viewportH - cardH - 92;
    } else if (step.target === 'team') {
      cardX = margin + 8;
      cardY = viewportH * 0.42 - cardH / 2;
    } else if (step.target === 'mart') {
      cardX = viewportW - cardW - margin - 8;
      cardY = viewportH * 0.38 - cardH / 2;
    } else if (step.target === 'header') {
      cardY = Math.max(margin, (rect?.bottom ?? 64) + 18);
    } else if (rect) {
      cardX = rect.left + rect.width / 2 - cardW / 2;
      cardY = rect.top + rect.height / 2 - cardH / 2;
    }

    cardX = clamp(cardX, margin, Math.max(margin, viewportW - cardW - margin));
    cardY = clamp(cardY, margin, Math.max(margin, viewportH - cardH - margin));

    const highlight = rect
      ? {
          left: clamp(rect.left - 6, 4, viewportW - 12),
          top: clamp(rect.top - 6, 4, viewportH - 12),
          width: clamp(rect.width + 12, 32, viewportW - 8),
          height: clamp(rect.height + 12, 32, viewportH - 8),
        }
      : null;

    setGeometry((prev) => {
      if (
        prev &&
        Math.abs(prev.cardX - cardX) < 0.5 &&
        Math.abs(prev.cardY - cardY) < 0.5 &&
        JSON.stringify(prev.highlight) === JSON.stringify(highlight)
      ) {
        return prev;
      }
      return { cardX, cardY, highlight };
    });
  }, [step.target]);

  useLayoutEffect(() => {
    measure();
    const raf = window.requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  useEffect(() => {
    nextButtonRef.current?.focus({ preventScroll: true });
  }, [stepIdx]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFinish();
      if (event.key === 'ArrowRight') {
        if (isLast) onFinish();
        else setStepIdx((i) => i + 1);
      }
      if (event.key === 'ArrowLeft' && stepIdx > 0) {
        setStepIdx((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLast, onFinish, stepIdx]);

  return (
    <div className="tour-backdrop" onClick={onFinish}>
      {geometry?.highlight && (
        <div
          className="tour-highlight"
          aria-hidden="true"
          style={{
            left: geometry.highlight.left,
            top: geometry.highlight.top,
            width: geometry.highlight.width,
            height: geometry.highlight.height,
          }}
        />
      )}
      <div
        ref={cardRef}
        className="nb-card tour-card tour-card--floating"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        style={
          geometry
            ? { transform: `translate3d(${geometry.cardX}px, ${geometry.cardY}px, 0)` }
            : undefined
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tour-head">
          <span className="font-mono tour-badge">
            <Sparkles className="icon-xs" /> {step.targetLabel}
          </span>
          <button
            type="button"
            className="nb-btn btn-icon-sm"
            onClick={onFinish}
            aria-label="Pular tour"
          >
            <X className="icon-xs" />
          </button>
        </div>
        <div key={stepIdx} className="tour-step-copy">
          <h3 id="tour-title" className="font-display tour-title">{step.title}</h3>
          <p id="tour-text" className="tour-text">{step.text}</p>
        </div>
        <div className="tour-progress" aria-hidden="true">
          {TOUR_STEPS.map((tourStep, index) => (
            <span
              key={tourStep.title}
              className={`tour-progress-dot ${index === stepIdx ? 'active' : ''} ${index < stepIdx ? 'done' : ''}`}
            />
          ))}
        </div>
        <div className="tour-actions">
          <button type="button" className="nb-btn btn-mini" onClick={onFinish}>
            Pular Tour
          </button>
          <button
            ref={nextButtonRef}
            type="button"
            className="nb-btn nb-btn-primary btn-mini"
            onClick={() => (isLast ? onFinish() : setStepIdx((i) => i + 1))}
          >
            <span>{isLast ? 'Concluir!' : 'Próximo'}</span>
            {!isLast && <ArrowRight className="icon-xs" />}
          </button>
        </div>
      </div>
    </div>
  );
};
