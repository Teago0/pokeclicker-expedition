import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { GameState } from '../types/game';
import { formatNumber } from '../utils/gameMath';
import { useNow } from '../hooks/useNow';

export interface WheelReward {
  id: string;
  label: string;
  color: string;
  type: 'frenzy' | 'money' | 'qp' | 'egg' | 'shiny_boost';
}

const WHEEL_SLICES: WheelReward[] = [
  { id: 'w-frenzy', label: '🔥 Frenesi 3x (30s)', color: '#EF4444', type: 'frenzy' },
  { id: 'w-money', label: '💰 Chuva de ₽!', color: '#FACC15', type: 'money' },
  { id: 'w-qp', label: '📜 +20 Quest Points', color: '#3B82F6', type: 'qp' },
  { id: 'w-egg', label: '🥚 Ovo Raro Grátis', color: '#22C55E', type: 'egg' },
  { id: 'w-shiny', label: '✨ Sorte Shiny (45s)', color: '#A855F7', type: 'shiny_boost' },
  { id: 'w-mega', label: '💎 Super Bônus ₽!', color: '#F97316', type: 'money' },
];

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
  const [resultText, setResultText] = useState<string | null>(null);

  const now = useNow();
  const isFreeReady = now >= freeSpinReadyAt;
  const cdSecs = Math.max(0, Math.ceil((freeSpinReadyAt - now) / 1000));

  const spin = (useQp: boolean) => {
    if (spinning) return;
    if (!useQp && !isFreeReady) return;
    if (useQp && state.questPoints < 20) return;

    const pickedIdx = Math.floor(Math.random() * WHEEL_SLICES.length);
    const sliceAngle = 360 / WHEEL_SLICES.length;
    const targetDeg = rotation + 1080 + (360 - pickedIdx * sliceAngle - sliceAngle / 2);

    setSpinning(true);
    setResultText(null);
    setRotation(targetDeg);

    window.setTimeout(() => {
      const reward = WHEEL_SLICES[pickedIdx];
      setSpinning(false);
      setResultText(`Você ganhou: ${reward.label}!`);
      onSpinResult(reward, useQp);
    }, 2200);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <h2 className="font-display modal-title">🎡 Poké-Roleta da Sorte</h2>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>
        <p className="modal-subtitle-sm" style={{ marginBottom: 14 }}>
          Gire gratuitamente a cada 2 min ou use <strong>20 QP</strong> (Saldo:{' '}
          <span className="font-pixel">{formatNumber(state.questPoints)} QP</span>)
        </p>

        {/* Visual Wheel */}
        <div className="wheel-stage">
          <div className="wheel-pointer" aria-hidden="true">▼</div>
          <div
            className="wheel-disc"
            style={{
              transform: `rotate(${rotation}deg)`,
            }}
          >
            <svg viewBox="0 0 240 240" className="wheel-svg" aria-label="Poké-Roleta da Sorte">
              <defs>
                <radialGradient id="wheelRimGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="82%" stopColor="#1E293B" />
                  <stop offset="94%" stopColor="#475569" />
                  <stop offset="100%" stopColor="#0F172A" />
                </radialGradient>
              </defs>

              {/* Outer metallic rim */}
              <circle cx="120" cy="120" r="118" fill="url(#wheelRimGrad)" stroke="#FACC15" strokeWidth="2.5" />

              {/* 6 SVG Prize Wedges (each 60deg, starting from top -90deg) */}
              {WHEEL_SLICES.map((slice, idx) => {
                const shortLabels = ['3x Dano', 'Chuva ₽', '+20 QP', 'Ovo Raro', 'Shiny', 'Mega ₽'];
                const startDeg = idx * 60 - 90;
                const endDeg = startDeg + 60;
                const midDeg = startDeg + 30;
                const r = 104;
                const x1 = 120 + r * Math.cos((startDeg * Math.PI) / 180);
                const y1 = 120 + r * Math.sin((startDeg * Math.PI) / 180);
                const x2 = 120 + r * Math.cos((endDeg * Math.PI) / 180);
                const y2 = 120 + r * Math.sin((endDeg * Math.PI) / 180);
                const labelRadius = 68;
                const lx = 120 + labelRadius * Math.cos((midDeg * Math.PI) / 180);
                const ly = 120 + labelRadius * Math.sin((midDeg * Math.PI) / 180);
                const normDeg = ((midDeg % 360) + 360) % 360;
                const isBottomHalf = normDeg > 0 && normDeg < 180;
                const textRotate = isBottomHalf ? midDeg - 90 : midDeg + 90;

                return (
                  <g key={slice.id}>
                    <path
                      d={`M 120 120 L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`}
                      fill={slice.color}
                      stroke="#0F172A"
                      strokeWidth="2"
                    />
                    <text
                      x={lx.toFixed(2)}
                      y={ly.toFixed(2)}
                      fill="#FFFFFF"
                      fontSize="12"
                      fontWeight="800"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${textRotate}, ${lx.toFixed(2)}, ${ly.toFixed(2)})`}
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)', paintOrder: 'stroke', stroke: '#0F172A', strokeWidth: '2.5px' }}
                    >
                      {shortLabels[idx] ?? slice.label}
                    </text>
                  </g>
                );
              })}

              {/* 12 Golden Arcade Pegs */}
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * 30 - 90) * (Math.PI / 180);
                const px = 120 + 108 * Math.cos(angle);
                const py = 120 + 108 * Math.sin(angle);
                return (
                  <circle
                    key={i}
                    cx={px.toFixed(2)}
                    cy={py.toFixed(2)}
                    r="3.2"
                    fill="#FDE047"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                );
              })}
            </svg>

            {/* Center Pokéball Hub */}
            <div className="wheel-center-cap" aria-hidden="true">
              <svg viewBox="0 0 36 36" width="36" height="36">
                <circle cx="18" cy="18" r="16" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                <path d="M 2 18 A 16 16 0 0 1 34 18 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
                <rect x="2" y="16" width="32" height="4" fill="#0F172A" />
                <circle cx="18" cy="18" r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                <circle cx="18" cy="18" r="2.5" fill="#FACC15" />
              </svg>
            </div>
          </div>
        </div>

        {/* Compact 2x3 Prize Legend */}
        <div className="wheel-legend-grid">
          {WHEEL_SLICES.map((slice) => (
            <div key={slice.id} className="wheel-legend-item">
              <span className="wheel-legend-dot" style={{ backgroundColor: slice.color }} />
              <span className="wheel-legend-text">{slice.label}</span>
            </div>
          ))}
        </div>

        {resultText && (
          <div className="wheel-result-banner font-display">
            <Sparkles className="icon-xs" /> {resultText}
          </div>
        )}

        <div className="wheel-actions">
          <button
            className="nb-btn nb-btn-primary"
            disabled={spinning || !isFreeReady}
            onClick={() => spin(false)}
          >
            {isFreeReady ? '🎡 Giro Grátis!' : `Grátis em ${cdSecs}s`}
          </button>
          <button
            className="nb-btn"
            disabled={spinning || state.questPoints < 20}
            onClick={() => spin(true)}
          >
            Girar (20 QP)
          </button>
        </div>
      </div>
    </div>
  );
};
