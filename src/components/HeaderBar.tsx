import React from 'react';
import {
  Award,
  BookOpen,
  Crown,
  MousePointerClick,
  Settings,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { formatNumber } from '../utils/gameMath';
import { PokeballIcon } from './PokeballIcon';

interface HeaderBarProps {
  money: number;
  clickDamage: number;
  totalDps: number;
  badgesCount: number;
  pokedexCount: number;
  masterPoints: number;
  towerUnlocked: boolean;
  freeSpinReady: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenPokedex: () => void;
  onOpenWheel: () => void;
  onOpenTower: () => void;
  onOpenSkillTree: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  money,
  clickDamage,
  totalDps,
  badgesCount,
  pokedexCount,
  masterPoints,
  towerUnlocked,
  freeSpinReady,
  soundEnabled,
  onToggleSound,
  onOpenPokedex,
  onOpenWheel,
  onOpenTower,
  onOpenSkillTree,
  onOpenAchievements,
  onOpenSettings,
}) => {
  return (
    <header className="app-header">
      <div className="nb-card header-inner header-inner-v2">
        {/* Top Row: Brand + Game Modes / System Utilities */}
        <div className="header-top-row">
          <div className="header-brand">
            <div className="pokedex-lens-group">
              <div className="pokedex-blue-lens" />
              <div className="pokedex-leds">
                <span className="led-dot led-red" />
                <span className="led-dot led-yellow" />
                <span className="led-dot led-green" />
              </div>
            </div>
            <PokeballIcon variant="poke" size={28} />
            <div className="header-title-block">
              <div className="header-title-row">
                <h1 className="font-display header-title">PokéClicker</h1>
                <span className="kanto-edition-badge font-mono">KANTO EDITION</span>
              </div>
              <p className="header-subtitle">Expedição FireRed • 151 Pokémon</p>
            </div>
          </div>

          <div className="header-actions-bar">
            <div className="header-feature-group">
              <button
                onClick={onOpenWheel}
                className={`nb-btn header-action-btn ${freeSpinReady ? 'challenge-pulse' : ''}`}
                title="Poké-Roleta da Sorte"
              >
                <span>🎡</span>
                <span className="hide-sm">Roleta</span>
              </button>

              <button
                onClick={onOpenTower}
                disabled={!towerUnlocked}
                className="nb-btn header-action-btn"
                title={
                  towerUnlocked
                    ? 'Torre de Batalha (Ondas & Held Items)'
                    : 'Vença a 2ª Insígnia (Misty) para liberar a Torre'
                }
              >
                <span>🗼</span>
                <span className="hide-sm">Torre</span>
              </button>

              <button
                onClick={onOpenSkillTree}
                className="nb-btn nb-btn-primary header-action-btn"
                title="Hall da Fama & Árvore de Talentos"
              >
                <Crown className="icon-xs" />
                <span className="hide-sm">Talentos</span>
                {masterPoints > 0 && (
                  <span className="font-mono mp-chip">{masterPoints}</span>
                )}
              </button>
            </div>

            <div className="header-divider" aria-hidden="true" />

            <div className="header-utility-group">
              <button
                onClick={onOpenAchievements}
                className="nb-btn header-action-btn header-icon-btn"
                title="Conquistas"
              >
                <Award className="icon-xs" />
              </button>

              <button
                onClick={onToggleSound}
                className="nb-btn header-action-btn header-icon-btn"
                title={soundEnabled ? 'Som Ligado' : 'Som Mutado'}
              >
                {soundEnabled ? (
                  <Volume2 className="icon-xs" />
                ) : (
                  <VolumeX className="icon-xs" />
                )}
              </button>

              <button
                onClick={onOpenSettings}
                className="nb-btn header-action-btn header-icon-btn"
                title="Configurações e Tema"
              >
                <Settings className="icon-xs" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom HUD Strip: Economy & Combat Stats (left) + Progression (right) */}
        <div className="header-hud-strip">
          <div className="header-economy-group">
            <div className="nb-card-sm header-money-pill" title="Pokédollars">
              <span className="font-pixel money-symbol">₽</span>
              <span className="font-pixel money-amount">{formatNumber(money)}</span>
            </div>

            <div className="nb-card-sm header-stat-pill" title="Dano por Clique">
              <MousePointerClick className="icon-xs" style={{ color: '#EF4444' }} />
              <span className="font-pixel stat-pill-text">
                {formatNumber(clickDamage)}
              </span>
              <span className="header-stat-lbl hide-md">CLIQUE</span>
            </div>

            <div className="nb-card-sm header-stat-pill" title="Dano por Segundo (DPS)">
              <Zap className="icon-xs" style={{ color: '#FACC15', fill: '#FACC15' }} />
              <span className="font-pixel stat-pill-text">
                {formatNumber(totalDps)}/s
              </span>
              <span className="header-stat-lbl hide-md">DPS</span>
            </div>
          </div>

          <div className="header-progress-group">
            <div className="nb-card-sm header-stat-pill hide-sm" title="Insígnias de Kanto">
              <span>🏅</span>
              <span className="font-pixel stat-pill-text">{badgesCount}/8</span>
              <span className="header-stat-lbl hide-md">INSÍGNIAS</span>
            </div>

            <button
              onClick={onOpenPokedex}
              className="nb-btn header-action-btn header-dex-btn"
              title="Pokédex de Kanto (1-151)"
            >
              <BookOpen className="icon-xs" />
              <span className="font-pixel">{pokedexCount}/151</span>
              <span className="header-stat-lbl hide-md">DEX</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
