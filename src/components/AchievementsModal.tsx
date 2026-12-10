import React, { useState } from 'react';
import { Award, Clock, MousePointerClick, Sparkles, Target, X } from 'lucide-react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import { KANTO_POKEDEX, getPokemonById } from '../data/kantoPokedex';
import { ACHIEVEMENTS } from '../data/shopAndSkills';
import type { AchievementTier, GameState, RegionId } from '../types/game';
import { getNextGoal } from '../utils/nextGoal';
import { formatNumber, getTrainerRank } from '../utils/gameMath';
import { KantoBadgeIcon } from './KantoBadgeIcon';
import { PokemonSprite } from './PokemonSprite';

interface AchievementsModalProps {
  state: GameState;
  onClose: () => void;
}

const TIER_META: Record<AchievementTier, { label: string; color: string }> = {
  bronze: { label: 'Bronze', color: '#CD7F32' },
  silver: { label: 'Prata', color: '#E2E8F0' },
  gold: { label: 'Ouro', color: '#FACC15' },
  master: { label: 'Mestre', color: '#C084FC' },
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  state,
  onClose,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | AchievementTier>('all');
  const [badgeRegion, setBadgeRegion] = useState<RegionId>('kanto');
  const [badgeShineMap, setBadgeShineMap] = useState<Record<string, number>>({});
  const unlockedCount = state.achievements.length;
  const rank = getTrainerRank(unlockedCount);

  const uniqueCaught = KANTO_POKEDEX.filter(
    (p) => (state.capturedSpecies[p.id] || 0) > 0
  ).length;
  const dexPct = Math.round((uniqueCaught / 386) * 100);
  const favId = state.activePartnerId || 25;
  const favPoke = getPokemonById(favId);
  const gymRoutes = KANTO_ROUTES.filter(
    (r) => r.isGym && !r.isEliteFour && r.badgeName && (r.region || 'kanto') === badgeRegion
  ).slice(0, 8);
  const nextGoal = getNextGoal(state);

  const mins = Math.floor((state.stats.totalPlaySeconds || 0) / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  const playTimeLabel = hrs > 0 ? `${hrs}h ${remMins}m` : `${remMins}m`;

  const visibleAchs = ACHIEVEMENTS.filter(
    (a) => tierFilter === 'all' || a.tier === tierFilter
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-lg switch-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Award className="icon-md" style={{ color: '#FACC15' }} />
            <div>
              <h2 className="font-display modal-title">
                Cartão de Treinador &amp; Conquistas
              </h2>
              <p className="modal-subtitle-sm">
                {unlockedCount}/{ACHIEVEMENTS.length} medalhas desbloqueadas • Bônus Global{' '}
                <strong>{rank.multiplier.toFixed(2)}x</strong>
              </p>
            </div>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        {/* Nintendo DS Trainer Card */}
        <div className="ds-trainer-card">
          <div className="ds-tc-left">
            <div className="ds-tc-avatar">
              <PokemonSprite pokemonId={favPoke.id} name={favPoke.name} animated={true} size={68} />
            </div>
            <div>
              <span className="font-mono ds-tc-rank" style={{ color: rank.color }}>
                {rank.name.toUpperCase()}
              </span>
              <strong className="font-display ds-tc-name">Treinador de Pallet</strong>
              <span className="font-mono ds-tc-fav">
                Parceiro: {favPoke.name} (Nv.{state.starterLevel})
              </span>
            </div>
          </div>

          <div className="ds-tc-stats font-mono">
            <div className="ds-tc-stat">
              <Clock className="icon-xs" style={{ color: '#38BDF8' }} />
              <span>Tempo: <strong>{playTimeLabel}</strong></span>
            </div>
            <div className="ds-tc-stat">
              <MousePointerClick className="icon-xs" style={{ color: '#EF4444' }} />
              <span>Cliques: <strong>{formatNumber(state.stats.totalClicks)}</strong></span>
            </div>
            <div className="ds-tc-stat">
              <Sparkles className="icon-xs" style={{ color: '#FACC15' }} />
              <span>Maior Crítico: <strong>{formatNumber(state.stats.highestCrit || 0)}</strong></span>
            </div>
            <div className="ds-tc-stat">
              <span>Pokédex: <strong>{uniqueCaught}/386 ({dexPct}%)</strong></span>
            </div>
          </div>

          <div className="next-goal-box" role="status">
            <span className="next-goal-label font-mono">
              <Target className="icon-xs" /> Próxima Meta
            </span>
            <strong className="font-display next-goal-title">{nextGoal.title}</strong>
            <span className="next-goal-detail">{nextGoal.detail}</span>
            {nextGoal.target !== undefined && nextGoal.target > 0 && (
              <span className="next-goal-track" aria-hidden="true">
                <span
                  className="next-goal-fill"
                  style={{ width: `${Math.min(100, ((nextGoal.progress || 0) / nextGoal.target) * 100)}%` }}
                />
              </span>
            )}
          </div>

          <div className="ds-tc-badge-regions" role="tablist" aria-label="Insígnias por região">
            {(['kanto', 'johto', 'hoenn'] as RegionId[]).map((region) => (
              <button
                key={region}
                type="button"
                role="tab"
                aria-selected={badgeRegion === region}
                className={`ds-tc-region-btn ${badgeRegion === region ? 'active' : ''}`}
                onClick={() => setBadgeRegion(region)}
              >
                {region === 'kanto' ? 'Kanto' : region === 'johto' ? 'Johto' : 'Hoenn'}
              </button>
            ))}
          </div>

          {/* 8 Polishable Gym Badges */}
          <div className="ds-tc-badges">
            {gymRoutes.map((g) => {
              const earned = state.badges.includes(g.id);
              const shineLvl = badgeShineMap[g.id] || 0;
              return (
                <button
                  key={g.id}
                  type="button"
                  className={`ds-tc-badge-slot ${earned ? 'earned' : 'locked'} ${
                    shineLvl > 0 ? 'polished' : ''
                  }`}
                  title={
                    earned
                      ? `${g.badgeName} (${g.gymLeader}) — Clique para polir!`
                      : `Vença ${g.gymLeader}`
                  }
                  onMouseEnter={() =>
                    earned &&
                    setBadgeShineMap((prev) => ({
                      ...prev,
                      [g.id]: ((prev[g.id] || 0) + 1) % 3,
                    }))
                  }
                  onClick={() =>
                    earned &&
                    setBadgeShineMap((prev) => ({
                      ...prev,
                      [g.id]: (prev[g.id] || 0) + 1,
                    }))
                  }
                >
                  <KantoBadgeIcon gymId={g.id} earned={earned} size={22} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Tiered Achievements Filter */}
        <div className="switch-seg-tabs" style={{ margin: '12px 0 10px' }}>
          {(['all', 'bronze', 'silver', 'gold', 'master'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`switch-seg-btn ${tierFilter === t ? 'active' : ''}`}
              onClick={() => setTierFilter(t)}
            >
              <span>{t === 'all' ? 'Todas' : TIER_META[t].label}</span>
            </button>
          ))}
        </div>

        <div className="achievements-grid">
          {visibleAchs.map((ach) => {
            const unlocked = state.achievements.includes(ach.id);
            const tMeta = TIER_META[ach.tier];
            return (
              <div
                key={ach.id}
                className={`nb-card-sm achievement-card ${unlocked ? 'unlocked' : 'locked'}`}
                style={{ borderLeft: `4px solid ${tMeta.color}` }}
              >
                <div className="achievement-icon">{ach.icon}</div>
                <div className="achievement-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong>{ach.name}</strong>
                    <span className="font-mono" style={{ fontSize: '0.62rem', color: tMeta.color }}>
                      {tMeta.label}
                    </span>
                  </div>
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
