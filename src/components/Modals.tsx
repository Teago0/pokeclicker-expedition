import React from 'react';
import { REGIONAL_STARTERS, STARTERS } from '../data/kantoPokedex';
import type { RegionId, StarterId } from '../types/game';
import { type OfflineReport, formatNumber } from '../utils/gameMath';
import { PokemonSprite } from './PokemonSprite';

interface StarterModalProps {
  onSelectStarter: (starter: StarterId) => void;
}

export const StarterModal: React.FC<StarterModalProps> = ({ onSelectStarter }) => {
  const starterKeys: StarterId[] = ['bulbasaur', 'charmander', 'squirtle'];

  return (
    <div className="modal-backdrop">
      <div className="nb-card modal-box modal-starter">
        <div className="modal-header-banner">
          <span className="prof-badge">🧪 Prof. Carvalho</span>
          <h2 className="font-display modal-title">
            Bem-vindo a Kanto!
          </h2>
          <p className="modal-subtitle">
            Escolha seu primeiro Pokémon para explorar Kanto, Johto e Hoenn, vencer os
            Ginásios e completar os 386 da Pokédex!
          </p>
        </div>

        <div className="starter-grid">
          {starterKeys.map((key) => {
            const info = STARTERS[key];
            const stage1Id = info.stages[0];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectStarter(key)}
                className="nb-card-sm starter-choice-card"
              >
                <div
                  className="starter-choice-bg"
                  style={{ backgroundColor: `${info.color}20` }}
                >
                  <PokemonSprite
                    pokemonId={stage1Id}
                    name={info.label}
                    size={96}
                    className="animate-poke-idle"
                  />
                </div>
                <strong className="font-display starter-choice-name">
                  {info.label}
                </strong>
                <span
                  className="type-pill"
                  style={{ backgroundColor: info.color, color: '#fff' }}
                >
                  {info.typeLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface OfflineModalProps {
  report: OfflineReport;
  onClose: () => void;
}

export const OfflineModal: React.FC<OfflineModalProps> = ({ report, onClose }) => {
  const mins = Math.floor(report.secondsAway / 60);
  const timeLabel =
    mins >= 60
      ? `${Math.floor(mins / 60)}h ${mins % 60}m`
      : mins >= 1
      ? `${mins} min`
      : `${report.secondsAway}s`;

  return (
    <div className="modal-backdrop">
      <div className="nb-card modal-box modal-sm">
        <span className="prof-badge">🧪 Prof. Carvalho</span>
        <div className="offline-icon">🏥</div>
        <h2 className="font-display modal-title">Bem-vindo de volta!</h2>
        <p className="modal-subtitle">
          Enquanto você descansava no Centro Pokémon (<strong>{timeLabel}</strong>), seu
          time derrotou <strong className="font-pixel">{formatNumber(report.kills)}</strong>{' '}
          Pokémon, juntou <strong className="font-pixel">₽ {formatNumber(report.moneyEarned)}</strong> e
          ganhou <strong className="font-pixel">+{formatNumber(report.xpEarned)} XP</strong>!
        </p>
        <button className="nb-btn nb-btn-primary modal-cta" onClick={onClose}>
          Coletar Recompensas!
        </button>
      </div>
    </div>
  );
};

interface RegionStarterModalProps {
  region: Exclude<RegionId, 'kanto'>;
  onSelectRegionStarter: (pokemonId: number) => void;
}

export const RegionStarterModal: React.FC<RegionStarterModalProps> = ({
  region,
  onSelectRegionStarter,
}) => {
  const options = REGIONAL_STARTERS[region];
  const isJohto = region === 'johto';
  const profLabel = isJohto ? '🧪 Prof. Elm' : '🧪 Prof. Birch';
  const regionTitle = isJohto ? 'Bem-vindo a Johto!' : 'Bem-vindo a Hoenn!';
  const subtitle = isJohto
    ? 'Você desbloqueou a região de Johto! Escolha um inicial de Johto para se juntar à sua Pokédex e fortalecer seu time.'
    : 'Você desbloqueou a região de Hoenn! Escolha um inicial de Hoenn para se juntar à sua Pokédex e fortalecer seu time.';

  return (
    <div className="modal-backdrop">
      <div className="nb-card modal-box modal-starter">
        <div className="modal-header-banner">
          <span className="prof-badge">{profLabel}</span>
          <h2 className="font-display modal-title">{regionTitle}</h2>
          <p className="modal-subtitle">{subtitle}</p>
        </div>

        <div className="starter-grid">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectRegionStarter(opt.id)}
              className="nb-card-sm starter-choice-card"
            >
              <div
                className="starter-choice-bg"
                style={{ backgroundColor: `${opt.color}20` }}
              >
                <PokemonSprite
                  pokemonId={opt.id}
                  name={opt.name}
                  size={96}
                  className="animate-poke-idle"
                />
              </div>
              <strong className="font-display starter-choice-name">
                {opt.name}
              </strong>
              <span
                className="type-pill"
                style={{ backgroundColor: opt.color, color: '#fff' }}
              >
                {opt.typeLabel}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
