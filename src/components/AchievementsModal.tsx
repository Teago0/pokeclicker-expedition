import React from 'react';
import { X } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/shopAndSkills';
import type { GameState } from '../types/game';
import { getTrainerRank } from '../utils/gameMath';

interface AchievementsModalProps {
  state: GameState;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  state,
  onClose,
}) => {
  const unlockedCount = state.achievements.length;
  const rank = getTrainerRank(unlockedCount);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div>
            <h2 className="font-display modal-title">
              🏆 Conquistas &amp; Rank de Treinador
            </h2>
            <p className="modal-subtitle-sm">
              {unlockedCount}/{ACHIEVEMENTS.length} medalhas • +2% por conquista
            </p>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        {/* Cookie Clicker "Milk" Trainer Rank Box */}
        <div className="nb-card-sm trainer-rank-box">
          <div className="rank-row-top">
            <div>
              <span className="rank-label">Rank Atual:</span>{' '}
              <strong className="font-display" style={{ color: rank.color }}>
                {rank.name}
              </strong>
            </div>
            <span className="font-pixel level-tag">
              {rank.multiplier.toFixed(2)}x Global
            </span>
          </div>
          {rank.nextThreshold ? (
            <p className="rank-next-hint font-mono">
              Próximo Rank em {rank.nextThreshold} conquistas ({unlockedCount}/
              {rank.nextThreshold})
            </p>
          ) : (
            <p className="rank-next-hint font-mono">Rank Máximo de Kanto alcançado!</p>
          )}
        </div>

        <div className="achievements-grid">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = state.achievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`nb-card-sm achievement-card ${
                  unlocked ? 'unlocked' : 'locked'
                }`}
              >
                <div className="achievement-icon">{ach.icon}</div>
                <div className="achievement-info">
                  <strong>{ach.name}</strong>
                  <p>{ach.description}</p>
                </div>
                <span className="font-pixel achievement-status">
                  {unlocked ? '+2%' : '🔒'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
