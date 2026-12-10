import React from 'react';
import {
  Building2,
  Lock,
  Backpack,
  BookOpen,
  Compass,
  Crown,
  Disc3,
  Medal,
  MousePointerClick,
  Settings,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { formatNumber } from '../utils/gameMath';
import { PokeballIcon } from './PokeballIcon';
import type { RegionId } from '../types/game';

interface HeaderBarProps {
  money: number;
  clickDamage: number;
  totalDps: number;
  badgesCount: number;
  questPoints?: number;
  pokedexCount: number;
  totalPokedexCount?: number;
  masterPoints: number;
  freeSpinReady: boolean;
  soundEnabled: boolean;
  activeRegion?: RegionId | 'KANTO' | 'JOHTO' | 'HOENN';
  onToggleSound: () => void;
  onOpenPokedex: () => void;
  onOpenBag: () => void;
  onOpenWheel: () => void;
  onOpenSkillTree: () => void;
  onOpenAchievements: () => void;
  towerUnlocked?: boolean;
  onOpenTower?: () => void;
  onOpenSettings: () => void;
  onActivateAdminMode?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = React.memo(({
  money,
  clickDamage,
  totalDps,
  badgesCount,
  questPoints = 0,
  pokedexCount,
  totalPokedexCount = 386,
  masterPoints,
  freeSpinReady,
  soundEnabled,
  activeRegion = 'kanto',
  onToggleSound,
  onOpenPokedex,
  onOpenBag,
  onOpenWheel,
  onOpenSkillTree,
  onOpenAchievements,
  towerUnlocked = false,
  onOpenTower,
  onOpenSettings,
  onActivateAdminMode,
}) => {
  const secretClicksRef = React.useRef<number[]>([]);
  const handleSecretPokeballClick = () => {
    if (!onActivateAdminMode) return;
    const now = Date.now();
    const recent = secretClicksRef.current.filter((t) => now - t < 4000);
    recent.push(now);
    if (recent.length >= 5) {
      secretClicksRef.current = [];
      onActivateAdminMode();
    } else {
      secretClicksRef.current = recent;
    }
  };

  return (
    <header className="app-header" data-tour-target="header">
      <div className="poke-topbar">
        {/* Left: Official PokéClicker Brand */}
        <div className="poke-brand">
          <div className="pokedex-lens-group" aria-hidden="true">
            <div className="pokedex-blue-lens" />
            <div className="pokedex-leds">
              <span className="led-dot led-red" />
              <span className="led-dot led-yellow" />
              <span className="led-dot led-green" />
            </div>
          </div>
          <span
            onClick={handleSecretPokeballClick}
            style={{ display: 'inline-flex', alignItems: 'center', cursor: 'default' }}
          >
            <PokeballIcon variant="poke" size={24} />
          </span>
          <div className="header-title-row">
            <h1 className="font-display header-title">PokéClicker</h1>
            <span className="kanto-edition-badge font-mono">
              {activeRegion.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Center: Unified Resource Capsule Strip */}
        <div className="poke-resource-strip" role="status" aria-label="Recursos">
          <div className="poke-res-item poke-res-money" title="Pokédollars">
            <span className="poke-res-currency font-mono">₽</span>
            <span className="poke-res-val font-mono">{formatNumber(money)}</span>
          </div>

          <span className="poke-res-sep hide-md" aria-hidden="true" />

          <div className="poke-res-item hide-md" title="Dano por Clique">
            <MousePointerClick className="icon-xs" style={{ color: '#F87171' }} />
            <span className="poke-res-val font-mono">{formatNumber(clickDamage)}</span>
          </div>

          <span className="poke-res-sep" aria-hidden="true" />

          <div className="poke-res-item" title="Dano Automático por Segundo (DPS)">
            <Zap className="icon-xs" style={{ color: '#FACC15', fill: '#FACC15' }} />
            <span className="poke-res-val font-mono">{formatNumber(totalDps)}/s</span>
          </div>

          <span className="poke-res-sep hide-md" aria-hidden="true" />

          <div className="poke-res-item hide-md" title="Quest Points (Missões)">
            <Compass className="icon-xs" style={{ color: '#38BDF8' }} />
            <span className="poke-res-val font-mono">{formatNumber(questPoints)} QP</span>
          </div>
        </div>

        {/* Right: Uniform Console Menu Buttons */}
        <div className="poke-menu-dock">
          <button
            type="button"
            onClick={onOpenAchievements}
            className="poke-nav-btn poke-medal-btn"
            title="Insígnias & Cartão de Treinador"
          >
            <Medal className="icon-xs" style={{ color: '#FACC15' }} />
            <span className="font-mono">{badgesCount}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPokedex}
            className="poke-nav-btn"
            title="Pokédex Nacional (1–386)"
          >
            <BookOpen className="icon-xs" style={{ color: '#EF4444' }} />
            <span className="font-mono">{pokedexCount}/{totalPokedexCount}</span>
          </button>

          <button
            type="button"
            onClick={onOpenBag}
            className="poke-nav-btn"
            title="Mochila & Forja"
          >
            <Backpack className="icon-xs" style={{ color: '#FACC15' }} />
            <span className="hide-sm">Mochila</span>
          </button>

          <button
            type="button"
            onClick={onOpenWheel}
            className="poke-nav-btn"
            title="Poké-Roleta da Sorte"
          >
            <Disc3 className="icon-xs" style={{ color: '#38BDF8' }} />
            <span className="hide-sm">Roleta</span>
            {freeSpinReady && <span className="poke-ready-pip" aria-label="Giro grátis disponível" />}
          </button>

          <button
            type="button"
            onClick={onOpenSkillTree}
            className="poke-nav-btn poke-nav-btn--gold"
            title="Hall da Fama & Árvore de Talentos"
          >
            <Crown className="icon-xs" />
            <span className="hide-sm">Talentos</span>
            {masterPoints > 0 && <span className="font-mono mp-chip">{masterPoints}</span>}
          </button>

          <div className="poke-util-cluster">
            <button
              type="button"
              onClick={towerUnlocked ? onOpenTower : undefined}
              disabled={!towerUnlocked}
              className={`poke-icon-btn poke-tower-btn ${towerUnlocked ? '' : 'is-locked'}`}
              title={towerUnlocked ? 'Torre de Batalha' : 'Torre de Batalha — vença Misty no Ginásio de Cerulean para desbloquear'}
              aria-label={towerUnlocked ? 'Torre de Batalha' : 'Torre de Batalha bloqueada: vença Misty no Ginásio de Cerulean'}
            >
              {towerUnlocked ? <Building2 className="icon-xs" /> : <Lock className="icon-xs" />}
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className="poke-icon-btn"
              title={soundEnabled ? 'Som Ligado' : 'Som Mutado'}
              aria-label={soundEnabled ? 'Som Ligado' : 'Som Mutado'}
            >
              {soundEnabled ? <Volume2 className="icon-xs" /> : <VolumeX className="icon-xs" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="poke-icon-btn"
              title="Configurações e Tema"
              aria-label="Configurações"
            >
              <Settings className="icon-xs" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
});
