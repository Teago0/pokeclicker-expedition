import React, { useState } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';

interface TourOverlayProps {
  onFinish: () => void;
}

interface TourStep {
  title: string;
  targetLabel: string;
  positionClass: string;
  text: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: '1/4 • Arena de Batalha',
    targetLabel: 'Centro da Tela',
    positionClass: 'tour-pos-center',
    text: 'Aqui você clica nos Pokémon selvagens (ou aperta Espaço/Enter) para causar dano, ganhar ₽, XP e capturar novas espécies!',
  },
  {
    title: '2/4 • Meu Parceiro & Slots',
    targetLabel: 'Coluna Esquerda',
    positionClass: 'tour-pos-left',
    text: 'Aqui fica seu Parceiro ativo e o Time de Elite. Você começa com 2 slots e pode comprar novos slots com Pokédollars!',
  },
  {
    title: '3/4 • PokéMart & Auto-Ataque',
    targetLabel: 'Coluna Direita',
    positionClass: 'tour-pos-right',
    text: 'Treine seu clique, compre Pokébolas especiais e desbloqueie o Auto-Ataque do Time para seus Pokémon atacarem sozinhos!',
  },
  {
    title: '4/4 • Rotas, Roleta & Talentos',
    targetLabel: 'Topo & Minimapa',
    positionClass: 'tour-pos-top',
    text: 'Vença os abates da rota para desafiar Ginásios, gire a Roleta da Sorte e faça Rebirths em Talentos para liberar Ovos e Lab!',
  },
];

export const TourOverlay: React.FC<TourOverlayProps> = ({ onFinish }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const step = TOUR_STEPS[stepIdx];
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  return (
    <div className="tour-backdrop" onClick={onFinish}>
      <div
        className={`nb-card tour-card ${step.positionClass}`}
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
        <h3 className="font-display tour-title">{step.title}</h3>
        <p className="tour-text">{step.text}</p>
        <div className="tour-actions">
          <button type="button" className="nb-btn btn-mini" onClick={onFinish}>
            Pular Tour
          </button>
          <button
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
