import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { GameState } from '../types/game';
import { formatNumber } from '../utils/gameMath';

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

  const now = Date.now();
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
          <div className="wheel-pointer">▼</div>
          <div
            className="wheel-disc"
            style={{
              transform: `rotate(${rotation}deg)`,
              background: `conic-gradient(
                #EF4444 0deg 60deg,
                #FACC15 60deg 120deg,
                #3B82F6 120deg 180deg,
                #22C55E 180deg 240deg,
                #A855F7 240deg 300deg,
                #F97316 300deg 360deg
              )`,
            }}
          >
            <div className="wheel-center-cap">✨</div>
          </div>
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
