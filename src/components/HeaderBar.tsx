import React from 'react';
import {
  Award,
  Backpack,
  BookOpen,
  Compass,
  Crown,
  Disc3,
  HelpCircle,
  Medal,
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
  questPoints?: number;
  pokedexCount: number;
  masterPoints: number;
  towerUnlocked: boolean;
  freeSpinReady: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenPokedex: () => void;
  onOpenBag: () => void;
  onOpenWheel: () => void;
  onOpenTower: () => void;
  onOpenSkillTree: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  onOpenWelcome: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = React.memo(({
  money,
  clickDamage,
  totalDps,
  badgesCount,
  questPoints = 0,
  pokedexCount,
  masterPoints,
  towerUnlocked,
  freeSpinReady,
  soundEnabled,
  onToggleSound,
  onOpenPokedex,
  onOpenBag,
  onOpenWheel,
  onOpenTower,
  onOpenSkillTree,
  onOpenAchievements,
  onOpenSettings,
  onOpenWelcome,
}) => {
  return (
    <header className="app-header">
      <div className="nb-card header-inner header-inner-slim">
        {/* Left: Compact Pokédex Brand */}
        <div className="header-brand">
          <div className="pokedex-lens-group">
            <div className="pokedex-blue-lens" />
            <div className="pokedex-leds">
              <span className="led-dot led-red" />
              <span className="led-dot led-yellow" />
              <span className="led-dot led-green" />
            </div>
          </div>
          <PokeballIcon variant="poke" size={24} />
          <div className="header-title-row">
            <h1 className="font-display header-title">PokéClicker</h1>
            <span className="kanto-edition-badge font-mono">KANTO</span>
          </div>
        </div>

        {/* Center: Economy & Progression HUD */}
        <div className="header-hud-group">
          <div className="nb-card-sm header-money-pill" title="Pokédollars">
            <span className="font-pixel money-symbol">₽</span>
            <span className="font-pixel money-amount">{formatNumber(money)}</span>
          </div>

          <div className="nb-card-sm header-stat-pill hide-md" title="Dano por Clique">
            <MousePointerClick className="icon-xs" style={{ color: '#EF4444' }} />
            <span className="font-pixel stat-pill-text">
              {formatNumber(clickDamage)}
            </span>
          </div>

          <div className="nb-card-sm header-stat-pill" title="Dano por Segundo (DPS)">
            <Zap className="icon-xs" style={{ color: '#FACC15', fill: '#FACC15' }} />
            <span className="font-pixel stat-pill-text">
              {formatNumber(totalDps)}/s
            </span>
          </div>

          <div className="header-divider" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenAchievements}
            className="nb-btn header-action-btn hide-sm"
            title="Insígnias de Kanto & Conquistas"
          >
            <Medal className="icon-xs" style={{ color: '#FACC15' }} />
            <span className="font-pixel stat-pill-text">{badgesCount}/8</span>
          </button>

          <div className="nb-card-sm header-stat-pill hide-md" title="Quest Points (QP)">
            <Compass className="icon-xs" style={{ color: '#38BDF8' }} />
            <span className="font-pixel stat-pill-text">{formatNumber(questPoints)} QP</span>
          </div>

          <button
            onClick={onOpenPokedex}
            className="nb-btn header-action-btn"
            title="Pokédex de Kanto (1-151)"
          >
            <BookOpen className="icon-xs" />
            <span className="font-pixel">{pokedexCount}/151</span>
          </button>
        </div>

        {/* Right: Modes & System Utilities */}
        <div className="header-actions-bar">
          <div className="header-feature-group">
            <button
              onClick={onOpenBag}
              className="nb-btn header-action-btn"
              title="Mochila: Pedras Evolutivas, Fragmentos e Crafting"
            >
              <Backpack className="icon-xs" style={{ color: '#FACC15' }} />
              <span className="hide-sm">Mochila</span>
            </button>

            <button
              onClick={onOpenWheel}
              className={`nb-btn header-action-btn ${freeSpinReady ? 'challenge-pulse' : ''}`}
              title="Poké-Roleta da Sorte"
            >
              <Disc3 className="icon-xs" style={{ color: '#38BDF8' }} />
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

            <button
              onClick={onOpenWelcome}
              className="nb-btn header-action-btn header-icon-btn"
              title="Boas-vindas & Como Jogar"
              aria-label="Como Jogar"
            >
              <HelpCircle className="icon-xs" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
});
