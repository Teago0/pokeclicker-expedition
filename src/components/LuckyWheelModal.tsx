import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  MAX_WHEEL_BATCH_SPINS,
  WHEEL_BATCH_PRESETS,
  WHEEL_QP_COST,
  WHEEL_REWARDS,
  clampWheelBatchCount,
  formatWheelChance,
  getWheelSlices,
  maxAffordableWheelSpins,
  pickWheelReward,
  summarizeWheelRewards,
  wheelBatchCost,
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
  /** Cobra o lote inteiro no início; retorna false se o saldo não paga. */
  onBatchSpinStart: (count: number) => boolean;
  /** Aplica todos os prêmios do lote ao final da animação rápida. */
  onBatchSpinResult: (rewards: WheelReward[]) => void;
  /** Base em ₽ dos prêmios de dinheiro, para o total no resumo do lote. */
  wheelMoneyBase: number;
  onClose: () => void;
}

interface BatchSummary {
  spins: number;
  costQp: number;
  entries: { reward: WheelReward; count: number; detail: string }[];
}

function formatBuffDuration(totalSeconds: number): string {
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds === 0 ? `${minutes}min` : `${minutes}min ${seconds}s`;
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  state,
  freeSpinReadyAt,
  onSpinResult,
  onBatchSpinStart,
  onBatchSpinResult,
  wheelMoneyBase,
  onClose,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<WheelReward | null>(null);
  const [batchCount, setBatchCount] = useState(10);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number; reward: WheelReward } | null>(null);
  const [batchSummary, setBatchSummary] = useState<BatchSummary | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const now = useNow();
  const isFreeReady = now >= freeSpinReadyAt;
  const cdSecs = Math.max(0, Math.ceil((freeSpinReadyAt - now) / 1000));
  const slices = getWheelSlices();
  const hasShinyRayquaza = (state.shinySpecies[384] || 0) > 0;
  const spinMs = state.settings.reducedMotion ? 500 : 3200;
  const [discMs, setDiscMs] = useState(spinMs);
  const maxAffordable = maxAffordableWheelSpins(state.questPoints);
  const effectiveCount = Math.max(1, clampWheelBatchCount(batchCount, state.questPoints));
  const batchCost = wheelBatchCost(effectiveCount);
  const canBatch = !spinning && maxAffordable >= 1 && effectiveCount <= maxAffordable;
  const wonIds = new Set(batchSummary?.entries.map((e) => e.reward.id) ?? []);

  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    },
    []
  );

  const spin = (useQp: boolean) => {
    if (spinning) return;
    if (!useQp && !isFreeReady) return;
    if (useQp && state.questPoints < WHEEL_QP_COST) return;
    const reward = pickWheelReward();
    const slice = slices.find((s) => s.reward.id === reward.id) || slices[0];
    const desired = (360 - slice.midDeg) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = 1440 + ((desired - currentMod + 360) % 360);
    setSpinning(true);
    setResult(null);
    setBatchSummary(null);
    setBatchProgress(null);
    setDiscMs(spinMs);
    setRotation(rotation + delta);
    timeoutRef.current = window.setTimeout(() => {
      setSpinning(false);
      setResult(reward);
      onSpinResult(reward, useQp);
    }, spinMs + 60);
  };

  const buildBatchSummary = (rewards: WheelReward[], costQp: number): BatchSummary => {
    const freeEggSlots = Math.max(0, state.eggSlots - state.incubatingEggs.length);
    const entries = summarizeWheelRewards(rewards).map(({ reward, count }) => {
      let detail = '';
      switch (reward.type) {
        case 'money':
          detail = `total +₽ ${formatNumber(wheelMoneyBase * count)}`;
          break;
        case 'money_jackpot':
          detail = `total +₽ ${formatNumber(wheelMoneyBase * 3 * count)}`;
          break;
        case 'qp':
          detail = `total +${25 * count} QP`;
          break;
        case 'egg': {
          const eggs = Math.min(count, freeEggSlots);
          const converted = count - eggs;
          detail = [
            eggs > 0 ? `${eggs} ovo(s) raro(s) na incubadora` : '',
            converted > 0 ? `${converted} convertido(s) em +${30 * converted} QP (incubadora cheia)` : '',
          ].filter(Boolean).join(' · ');
          break;
        }
        case 'frenzy':
          detail = `dano 3x por ${formatBuffDuration(30 * count)} (durações somadas)`;
          break;
        case 'shiny_boost':
          detail = `sorte shiny 8x por ${formatBuffDuration(60 * count)} (durações somadas)`;
          break;
        case 'rare_candy':
          detail = `total +${2 * count} Rare Candies`;
          break;
        case 'shards':
          detail = `total +${5 * count} fragmentos elementais`;
          break;
        case 'master_ball':
          detail = `total +${count} Master Ball(s)`;
          break;
        case 'heal':
          detail = 'parceiro totalmente curado';
          break;
        case 'rayquaza_shiny':
          detail = hasShinyRayquaza || count > 1
            ? 'repetido(s) viram +150 QP, +3 Rare Candies e +1 Master Ball cada'
            : 'JACKPOT! Equipe-o no time/parceiro!';
          break;
      }
      return { reward, count, detail };
    });
    return { spins: rewards.length, costQp, entries };
  };

  const spinBatch = () => {
    if (!canBatch) return;
    const count = effectiveCount;
    if (count === 1) {
      spin(true);
      return;
    }
    // Cobra o lote inteiro antes de girar: QP ganhos no meio do lote não
    // financiam giros do próprio lote.
    if (!onBatchSpinStart(count)) return;
    const rewards = Array.from({ length: count }, () => pickWheelReward());
    const last = rewards[rewards.length - 1];
    const slice = slices.find((s) => s.reward.id === last.id) || slices[0];
    const desired = (360 - slice.midDeg) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    // Animação super rápida: o lote inteiro gira em poucos segundos, com o
    // contador "Giro X/N" varrendo os prêmios sorteados.
    const totalMs = state.settings.reducedMotion ? 700 : Math.min(4200, 1300 + count * 29);
    const turns = 5 + Math.min(10, Math.ceil(count / 10));
    const delta = turns * 360 + ((desired - currentMod + 360) % 360);
    const summary = buildBatchSummary(rewards, wheelBatchCost(count));
    setSpinning(true);
    setResult(null);
    setBatchSummary(null);
    setBatchProgress({ current: 1, total: count, reward: rewards[0] });
    setDiscMs(totalMs);
    setRotation(rotation + delta);
    const startedAt = Date.now();
    intervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const current = Math.min(count, Math.max(1, Math.ceil((elapsed / totalMs) * count)));
      setBatchProgress({ current, total: count, reward: rewards[current - 1] });
    }, 70);
    timeoutRef.current = window.setTimeout(() => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
      setSpinning(false);
      setBatchProgress(null);
      setResult(last);
      setBatchSummary(summary);
      onBatchSpinResult(rewards);
    }, totalMs + 60);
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
          Giro grátis a cada 2 min ou <strong>20 QP</strong> por giro — dá pra girar até{' '}
          <strong>100x de uma vez</strong> (Saldo:{' '}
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
            style={{ transform: `rotate(${rotation}deg)`, transitionDuration: `${discMs}ms` }}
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
                  <g key={reward.id} className={result?.id === reward.id || wonIds.has(reward.id) ? 'wheel-slice-winner' : ''}>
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
        {batchProgress ? (
          <div className="wheel-batch-progress" role="status" aria-live="polite">
            <div className="wheel-batch-progress-head font-display">
              <span>Giro {batchProgress.current}/{batchProgress.total}</span>
              <span className="wheel-batch-progress-prize">{batchProgress.reward.label}</span>
            </div>
            <div className="wheel-batch-progress-track" aria-hidden="true">
              <div
                className="wheel-batch-progress-fill"
                style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
              />
            </div>
          </div>
        ) : batchSummary ? (
          <div className="wheel-batch-summary">
            <div className="wheel-batch-summary-head font-display">
              <span>🏆 Resumo de {batchSummary.spins} giros</span>
              <span className="font-pixel">-{formatNumber(batchSummary.costQp)} QP</span>
            </div>
            <div className="wheel-batch-summary-list">
              {batchSummary.entries.map(({ reward, count, detail }) => (
                <div
                  key={reward.id}
                  className={`wheel-batch-summary-item ${reward.jackpot ? 'is-jackpot' : ''}`}
                >
                  <span className="wheel-legend-dot" style={{ backgroundColor: reward.color }} />
                  <span className="wheel-batch-summary-main">
                    <span className="wheel-batch-summary-label">
                      <strong className="font-pixel">{count}x</strong> {reward.label}
                    </span>
                    {detail && <span className="wheel-batch-summary-detail">{detail}</span>}
                  </span>
                </div>
              ))}
            </div>
            <button
              className="nb-btn wheel-batch-summary-back"
              disabled={spinning}
              onClick={() => setBatchSummary(null)}
            >
              ▶ Ver probabilidades
            </button>
          </div>
        ) : (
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
        )}
        {result && !batchSummary && (
          <div className={`wheel-result-banner font-display ${result.jackpot ? 'is-jackpot' : ''}`}>
            <Sparkles className="icon-xs" /> Você ganhou: {result.label} ({formatWheelChance(result.weight)})!
          </div>
        )}
        <div className="wheel-batch-box">
          <div className="wheel-batch-head">
            <span className="font-display">▶ Giros de uma vez</span>
            <span className="wheel-batch-limit">
              máx. {MAX_WHEEL_BATCH_SPINS} · saldo paga até {maxAffordable}
            </span>
          </div>
          <div className="wheel-batch-presets" role="group" aria-label="Quantidade de giros">
            {WHEEL_BATCH_PRESETS.map((preset) => (
              <button
                key={preset}
                className={`nb-btn wheel-batch-preset ${effectiveCount === preset ? 'is-selected' : ''}`}
                disabled={spinning || preset > maxAffordable}
                aria-pressed={effectiveCount === preset}
                onClick={() => setBatchCount(preset)}
              >
                {preset}x
              </button>
            ))}
          </div>
          <label className="wheel-batch-custom">
            <span>Quantidade</span>
            <input
              type="number"
              min={1}
              max={MAX_WHEEL_BATCH_SPINS}
              step={1}
              value={batchCount}
              disabled={spinning || maxAffordable < 1}
              onChange={(e) => {
                const next = Number(e.target.value);
                setBatchCount(Number.isFinite(next) && next >= 1 ? Math.min(MAX_WHEEL_BATCH_SPINS, Math.floor(next)) : 1);
              }}
              aria-label="Quantidade de giros (1 a 100)"
            />
            <span className="wheel-batch-cost font-pixel">
              = {formatNumber(batchCost)} QP
            </span>
          </label>
        </div>
        <div className="wheel-actions">
          <button className="nb-btn nb-btn-primary" disabled={spinning || !isFreeReady} onClick={() => spin(false)}>
            {spinning ? 'Girando…' : isFreeReady ? '🎡 Giro Grátis!' : `Grátis em ${cdSecs}s`}
          </button>
          <button className="nb-btn nb-btn-red" disabled={!canBatch} onClick={spinBatch}>
            {spinning
              ? batchProgress
                ? `Girando ${batchProgress.current}/${batchProgress.total}…`
                : 'Girando…'
              : effectiveCount === 1
                ? `Girar (${WHEEL_QP_COST} QP)`
                : `Girar ${effectiveCount}x (${formatNumber(batchCost)} QP)`}
          </button>
        </div>
      </div>
    </div>
  );
};
