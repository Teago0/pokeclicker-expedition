import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  WHEEL_REWARDS,
  formatWheelChance,
  getWheelSlices,
  pickWheelReward,
  type WheelReward,
} from '../data/wheelRewards';
import type { GameState } from '../types/game';
import { formatNumber } from '../utils/gameMath';
import { useNow } from '../hooks/useNow';

export type { WheelReward };

interface LuckyWheelModalProps {
  state: GameState;
  freeSpinReadyAt: number;
  onSpinResult: (reward: WheelReward, usedQp: boolean) => void;
  onClose: () => void;
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  state,
  freeSpinReadyAt,
  onSpinResult,
  onClose,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<WheelReward | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const now = useNow();
  const isFreeReady = now >= freeSpinReadyAt;
  const cdSecs = Math.max(0, Math.ceil((freeSpinReadyAt - now) / 1000));
  const slices = getWheelSlices();
  const hasShinyRayquaza = (state.shinySpecies[384] || 0) > 0;
  const spinMs = state.settings.reducedMotion ? 500 : 3200;

  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    },
    []
  );

  const spin = (useQp: boolean) => {
    if (spinning) return;
    if (!useQp && !isFreeReady) return;
    if (useQp && state.questPoints < 20) return;
    const reward = pickWheelReward();
    const slice = slices.find((s) => s.reward.id === reward.id) || slices[0];
    const desired = (360 - slice.midDeg) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = 1440 + ((desired - currentMod + 360) % 360);
    setSpinning(true);
    setResult(null);
    setRotation(rotation + delta);
    timeoutRef.current = window.setTimeout(() => {
      setSpinning(false);
      setResult(reward);
      onSpinResult(reward, useQp);
    }, spinMs + 60);
  };

  const handleClose = () => {
    if (!spinning) onClose();
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="nb-card modal-box modal-sm wheel-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-top-bar">
          <h2 className="font-display modal-title">🎡 Poké-Roleta da Sorte</h2>
          <button className="nb-btn btn-icon-sm" onClick={handleClose} disabled={spinning} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>
        <p className="modal-subtitle-sm" style={{ marginBottom: 10 }}>
          Giro grátis a cada 2 min ou <strong>20 QP</strong> (Saldo:{' '}
          <span className="font-pixel">{formatNumber(state.questPoints)} QP</span>).
          Probabilidades reais ao lado de cada prêmio:
        </p>
        <div className="wheel-jackpot-banner font-display">
          🐉✨ Jackpot: <strong>RAYQUAZA SHINY</strong> — {formatWheelChance(0.5)} por giro
          {hasShinyRayquaza ? ' (repetido vira +150 QP, +3 Rare Candies e +1 Master Ball)' : ''}
        </div>
        <div className={`wheel-stage ${spinning ? 'is-spinning' : ''}`}>
          <div className="wheel-pointer" aria-hidden="true">▼</div>
          <div
            className="wheel-disc"
            style={{ transform: `rotate(${rotation}deg)`, transitionDuration: `${spinMs}ms` }}
          >
            <svg viewBox="0 0 240 240" className="wheel-svg" aria-label="Poké-Roleta da Sorte">
              <defs>
                <radialGradient id="wheelRimGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="80%" stopColor="#1E293B" />
                  <stop offset="93%" stopColor="#B45309" />
                  <stop offset="100%" stopColor="#0F172A" />
                </radialGradient>
                <linearGradient id="wheelJackpotGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FDE047" />
                  <stop offset="55%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#065F46" />
                </linearGradient>
              </defs>
              <circle cx="120" cy="120" r="118" fill="url(#wheelRimGrad)" stroke="#FACC15" strokeWidth="2.5" />
              {slices.map(({ reward, startDeg, endDeg, midDeg }) => {
                const r = 104;
                const a1 = ((startDeg - 90) * Math.PI) / 180;
                const a2 = ((endDeg - 90) * Math.PI) / 180;
                const x1 = 120 + r * Math.cos(a1);
                const y1 = 120 + r * Math.sin(a1);
                const x2 = 120 + r * Math.cos(a2);
                const y2 = 120 + r * Math.sin(a2);
                const largeArc = endDeg - startDeg > 180 ? 1 : 0;
                const labelRadius = reward.jackpot ? 88 : 68;
                const am = ((midDeg - 90) * Math.PI) / 180;
                const lx = 120 + labelRadius * Math.cos(am);
                const ly = 120 + labelRadius * Math.sin(am);
                const textRotate = midDeg > 90 && midDeg < 270 ? midDeg - 180 : midDeg;
                return (
                  <g key={reward.id} className={result?.id === reward.id ? 'wheel-slice-winner' : ''}>
                    <path
                      d={`M 120 120 L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`}
                      fill={reward.jackpot ? 'url(#wheelJackpotGrad)' : reward.color}
                      stroke={reward.jackpot ? '#FDE047' : '#0F172A'}
                      strokeWidth={reward.jackpot ? 2.5 : 2}
                    />
                    <text
                      x={lx.toFixed(2)}
                      y={ly.toFixed(2)}
                      fill="#FFFFFF"
                      fontSize={reward.jackpot ? 16 : 12.5}
                      fontWeight="800"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${textRotate}, ${lx.toFixed(2)}, ${ly.toFixed(2)})`}
                      style={{ paintOrder: 'stroke', stroke: '#0F172A', strokeWidth: '3px' }}
                    >
                      {reward.shortLabel}
                    </text>
                  </g>
                );
              })}
              {Array.from({ length: 24 }).map((_, i) => {
                const angle = ((i * 15 - 90) * Math.PI) / 180;
                return (
                  <circle
                    key={i}
                    cx={(120 + 110 * Math.cos(angle)).toFixed(2)}
                    cy={(120 + 110 * Math.sin(angle)).toFixed(2)}
                    r={i % 2 === 0 ? 3.4 : 2.2}
                    fill={i % 2 === 0 ? '#FDE047' : '#F8FAFC'}
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                );
              })}
            </svg>
            <div className="wheel-center-cap" aria-hidden="true">
              <svg viewBox="0 0 36 36" width="40" height="40">
                <circle cx="18" cy="18" r="16" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                <path d="M 2 18 A 16 16 0 0 1 34 18 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
                <rect x="2" y="16" width="32" height="4" fill="#0F172A" />
                <circle cx="18" cy="18" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                <circle cx="18" cy="18" r="2.5" fill="#FACC15" />
              </svg>
            </div>
          </div>
        </div>
        <div className="wheel-legend-grid">
          {WHEEL_REWARDS.map((reward) => (
            <div
              key={reward.id}
              className={`wheel-legend-item ${reward.jackpot ? 'is-jackpot' : ''} ${result?.id === reward.id ? 'is-winner' : ''}`}
            >
              <span className="wheel-legend-dot" style={{ backgroundColor: reward.color }} />
              <span className="wheel-legend-text">{reward.label}</span>
              <span className="wheel-legend-chance font-pixel">{formatWheelChance(reward.weight)}</span>
            </div>
          ))}
        </div>
        {result && (
          <div className={`wheel-result-banner font-display ${result.jackpot ? 'is-jackpot' : ''}`}>
            <Sparkles className="icon-xs" /> Você ganhou: {result.label} ({formatWheelChance(result.weight)})!
          </div>
        )}
        <div className="wheel-actions">
          <button className="nb-btn nb-btn-primary" disabled={spinning || !isFreeReady} onClick={() => spin(false)}>
            {spinning ? 'Girando…' : isFreeReady ? '🎡 Giro Grátis!' : `Grátis em ${cdSecs}s`}
          </button>
          <button className="nb-btn" disabled={spinning || state.questPoints < 20} onClick={() => spin(true)}>
            Girar (20 QP)
          </button>
        </div>
      </div>
    </div>
  );
};
