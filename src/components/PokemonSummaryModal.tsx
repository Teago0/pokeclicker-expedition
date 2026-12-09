import React, { useState } from 'react';
import { ArrowUpCircle, Backpack, Sparkles, Swords, Trash2, X } from 'lucide-react';
import {
  SQUAD_EVOLUTIONS,
  TYPE_COLORS,
  getPokemonById,
  getPokemonPowerMultiplier,
  getPokemonRarity,
  RARITY_META,
} from '../data/kantoPokedex';
import { HELD_ITEMS } from '../data/shopAndSkills';
import type { GameState, HeldItemId } from '../types/game';
import {
  type ComputedCombatStats,
  formatNumber,
  getSquadMemberPower,
  getSquadUpgradeCost,
  getSquadXpForNextLevel,
} from '../utils/gameMath';
import { ItemSprite } from './ItemSprite';
import { PokeballIcon } from './PokeballIcon';
import { PokemonSprite } from './PokemonSprite';

interface PokemonSummaryModalProps {
  state: GameState;
  combat: ComputedCombatStats;
  initialPokemonId: number;
  onClose: () => void;
  onUpgradeMember: (pokemonId: number) => void;
  onEquipHeldItem: (pokemonId: number, itemId: HeldItemId | null) => void;
  onRemoveFromSquad: (pokemonId: number) => void;
  onSetPartner: (pokemonId: number) => void;
}

export const PokemonSummaryModal: React.FC<PokemonSummaryModalProps> = ({
  state,
  combat,
  initialPokemonId,
  onClose,
  onUpgradeMember,
  onEquipHeldItem,
  onRemoveFromSquad,
  onSetPartner,
}) => {
  const [selectedId, setSelectedId] = useState<number>(
    state.squad.includes(initialPokemonId) ? initialPokemonId : state.squad[0] || initialPokemonId
  );

  const squadIds = state.squad.length > 0 ? state.squad : [selectedId];
  const activeId = squadIds.includes(selectedId) ? selectedId : squadIds[0];
  const info = getPokemonById(activeId);
  const primaryColor = TYPE_COLORS[info.types[0]];
  const isActivePartner = state.activePartnerId === activeId;
  const lvl = isActivePartner ? state.starterLevel : (state.squadLevels[activeId] || 1);
  const xp = isActivePartner ? state.starterXp : (state.squadXp?.[activeId] || 0);
  const xpNeed = getSquadXpForNextLevel(lvl);
  const xpPct = Math.min(100, Math.round((xp / xpNeed) * 100));
  const shiny = (state.shinySpecies[activeId] || 0) > 0;
  const pwr = getSquadMemberPower(
    activeId,
    lvl,
    state.evolvedSquadIds || [],
    state.equippedHeldItems,
    shiny
  );
  const upgradeCost = getSquadUpgradeCost(lvl, combat.shopDiscount);
  const nextEvo = SQUAD_EVOLUTIONS[activeId];
  const heldId = state.equippedHeldItems?.[activeId] || null;
  const rarity = getPokemonRarity(activeId);
  const rMeta = RARITY_META[rarity];
  const mult = getPokemonPowerMultiplier(activeId);

  const ownedItemIds = Object.keys(state.ownedHeldItems || {}).filter(
    (id) => (state.ownedHeldItems[id] || 0) > 0
  ) as HeldItemId[];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box summary-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Switch-style Orange/Gold Summary Header */}
        <div className="summary-top-banner">
          <div className="summary-banner-left">
            <PokeballIcon variant="poke" size={22} />
            <span className="font-display">RESUMO DO POKÉMON</span>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        <div className="summary-body-grid">
          {/* Left Vertical Party Tabs */}
          <div className="summary-party-rail">
            {squadIds.map((pid) => {
              const p = getPokemonById(pid);
              const isCur = pid === activeId;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setSelectedId(pid)}
                  className={`summary-rail-tab ${isCur ? 'active' : ''}`}
                  title={`${p.name} Lv.${state.squadLevels[pid] || 1}`}
                >
                  <PokemonSprite
                    pokemonId={pid}
                    name={p.name}
                    shiny={(state.shinySpecies[pid] || 0) > 0}
                    size={36}
                  />
                </button>
              );
            })}
          </div>

          {/* Center Visual Stage */}
          <div
            className="summary-visual-stage"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${primaryColor}33 0%, #0E1F3D 72%)`,
            }}
          >
            <div className="summary-pokeball-watermark" aria-hidden="true" />
            <div className="summary-stage-top">
              <span className="summary-num-pill font-mono">
                No. {String(info.id).padStart(3, '0')}
              </span>
              <span
                className="dex-rarity-pill font-mono"
                style={{
                  color: rMeta.color,
                  backgroundColor: rMeta.bg,
                  borderColor: rMeta.color,
                }}
              >
                {rMeta.label} ({mult.toFixed(1)}x)
              </span>
            </div>

            <div className="summary-sprite-center">
              <PokemonSprite
                pokemonId={info.id}
                name={info.name}
                shiny={shiny}
                animated={true}
                size={136}
              />
            </div>

            <div className="summary-stage-bottom">
              <strong className="font-display summary-poke-name">
                {info.name} {shiny && <Sparkles className="icon-xs inline" style={{ color: '#FACC15' }} />}
              </strong>
              <span className="font-pixel summary-lv-pill">Lv.{lvl}</span>
            </div>
          </div>

          {/* Right Detailed Stats & Controls */}
          <div className="summary-stats-pane">
            <div className="summary-stat-row">
              <span>Tipos</span>
              <div className="enemy-types-row">
                {info.types.map((t) => (
                  <span
                    key={t}
                    className="enemy-type-chip"
                    style={{ backgroundColor: TYPE_COLORS[t], color: '#fff' }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="summary-stat-row font-mono">
              <span>Poder no Time</span>
              <strong style={{ color: '#7DD3FC' }}>⚡ {formatNumber(pwr)} DPS</strong>
            </div>

            <div className="summary-xp-block">
              <div className="summary-stat-row font-mono">
                <span>Experiência</span>
                <span>
                  {formatNumber(xp)} / {formatNumber(xpNeed)}
                </span>
              </div>
              <div className="progress-track progress-track-sm">
                <div
                  className="progress-fill"
                  style={{ width: `${xpPct}%`, backgroundColor: '#22D3EE' }}
                />
              </div>
              {nextEvo && (
                <p className="summary-evo-note font-mono">
                  Evolui para <strong>{getPokemonById(nextEvo.toId).name}</strong> no{' '}
                  <strong>Lv.{nextEvo.level}</strong>!
                </p>
              )}
            </div>

            {/* Held Item Selector */}
            <div className="summary-held-box">
              <div className="summary-stat-row">
                <span>
                  <Backpack className="icon-xs inline" /> Item Segurado
                </span>
                <strong className="font-mono" style={{ color: '#FACC15' }}>
                  {heldId ? HELD_ITEMS.find((h) => h.id === heldId)?.name : 'Nenhum'}
                </strong>
              </div>
              {ownedItemIds.length > 0 ? (
                <div className="summary-held-chips">
                  {heldId && (
                    <button
                      type="button"
                      className="nb-btn btn-mini"
                      onClick={() => onEquipHeldItem(activeId, null)}
                    >
                      Remover
                    </button>
                  )}
                  {ownedItemIds.map((itemId) => {
                    const def = HELD_ITEMS.find((h) => h.id === itemId);
                    return (
                      <button
                        key={itemId}
                        type="button"
                        className={`nb-btn btn-mini ${heldId === itemId ? 'nb-btn-primary' : ''}`}
                        onClick={() => onEquipHeldItem(activeId, itemId)}
                      >
                        <ItemSprite itemSlug={itemId} fallbackEmoji="🎒" alt={def?.name || itemId} size={14} />
                        <span>{def?.name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="empty-text" style={{ margin: '4px 0 0' }}>
                  Compre Held Items na 🗼 Torre de Batalha!
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="summary-actions-col">
              <button
                type="button"
                className="nb-btn nb-btn-primary summary-upgrade-btn"
                disabled={state.money < upgradeCost}
                onClick={() => onUpgradeMember(activeId)}
              >
                <ArrowUpCircle className="icon-sm" />
                <span>
                  {nextEvo && lvl + 1 >= nextEvo.level ? 'Subir & Evoluir!' : 'Subir Nível (+1)'}
                </span>
                <span className="font-pixel">₽ {formatNumber(upgradeCost)}</span>
              </button>

              <div className="summary-secondary-actions">
                <button
                  type="button"
                  className="nb-btn btn-mini"
                  disabled={state.activePartnerId === activeId}
                  onClick={() => onSetPartner(activeId)}
                >
                  <Swords className="icon-xs" />
                  <span>{state.activePartnerId === activeId ? 'Parceiro Ativo' : 'Usar como Parceiro'}</span>
                </button>
                <button
                  type="button"
                  className="nb-btn nb-btn-red btn-mini"
                  onClick={() => {
                    onRemoveFromSquad(activeId);
                    if (squadIds.length <= 1) onClose();
                  }}
                >
                  <Trash2 className="icon-xs" />
                  <span>Remover</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
