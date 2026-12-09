import React, { useState } from 'react';
import { Backpack, Flame, Hammer, Sparkles, X } from 'lucide-react';
import { STONE_EVOLUTIONS, getPokemonById } from '../data/kantoPokedex';
import {
  CRAFTING_RECIPES,
  ELEMENT_SHARDS,
  EVOLUTION_STONES,
} from '../data/systemsData';
import type { ElementShardId, EvolutionStoneId, GameState, HeldItemId } from '../types/game';
import { formatNumber } from '../utils/gameMath';
import { ItemSprite } from './ItemSprite';
import { PokemonSprite } from './PokemonSprite';

interface BagModalProps {
  state: GameState;
  onClose: () => void;
  onUseEvolutionStoneWithStock: (
    stoneId: EvolutionStoneId,
    fromId: number,
    toId: number
  ) => void;
  onBuyEvolutionStone: (stoneId: EvolutionStoneId) => void;
  onCraftHeldItem: (itemId: HeldItemId, shardId: ElementShardId, shardCost: number, moneyCost: number) => void;
  onUseRareCandy: () => void;
}

type BagTab = 'stones' | 'craft' | 'vitamins';

export const BagModal: React.FC<BagModalProps> = ({
  state,
  onClose,
  onUseEvolutionStoneWithStock,
  onBuyEvolutionStone,
  onCraftHeldItem,
  onUseRareCandy,
}) => {
  const [tab, setTab] = useState<BagTab>('stones');

  const eligibleEvos = STONE_EVOLUTIONS.filter(
    (rec) => (state.capturedSpecies[rec.fromId] || 0) > 0
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-lg switch-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Backpack className="icon-md" style={{ color: '#FACC15' }} />
            <div>
              <h2 className="font-display modal-title">Mochila &amp; Forja (Satchel)</h2>
              <p className="modal-subtitle-sm">
                Pedras Evolutivas, Fragmentos Elementais e Crafting de Held Items
              </p>
            </div>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        {/* Switch Segmented Tabs */}
        <div className="switch-seg-tabs" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`switch-seg-btn ${tab === 'stones' ? 'active' : ''}`}
            onClick={() => setTab('stones')}
          >
            <Sparkles className="icon-xs" />
            <span>Pedras Evolutivas</span>
          </button>
          <button
            type="button"
            className={`switch-seg-btn ${tab === 'craft' ? 'active' : ''}`}
            onClick={() => setTab('craft')}
          >
            <Hammer className="icon-xs" />
            <span>Forja (Crafting)</span>
          </button>
          <button
            type="button"
            className={`switch-seg-btn ${tab === 'vitamins' ? 'active' : ''}`}
            onClick={() => setTab('vitamins')}
          >
            <Flame className="icon-xs" />
            <span>Vitaminas &amp; Doces</span>
          </button>
        </div>

        {tab === 'stones' && (
          <div className="bag-tab-body">
            <div className="bag-stones-grid">
              {EVOLUTION_STONES.map((st) => {
                const count = state.stones?.[st.id] || 0;
                return (
                  <div key={st.id} className="nb-card-sm bag-stone-card">
                    <div className="bag-stone-top">
                      <ItemSprite itemSlug={st.itemSlug} fallbackEmoji="💎" alt={st.name} size={32} />
                      <div style={{ flex: 1 }}>
                        <strong>{st.name}</strong>
                        <span className="font-mono bag-qty-pill" style={{ color: st.color }}>
                          Em posse: {count}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="nb-btn btn-mini nb-btn-primary"
                      disabled={state.questPoints < st.qpCost}
                      onClick={() => onBuyEvolutionStone(st.id)}
                    >
                      Comprar ({st.qpCost} QP)
                    </button>
                  </div>
                );
              })}
            </div>

            <h3 className="subsection-title" style={{ marginTop: 12 }}>
              Evoluções Disponíveis com suas Espécies ({eligibleEvos.length})
            </h3>
            {eligibleEvos.length === 0 ? (
              <p className="empty-text">
                Capture Pikachu, Eevee, Growlithe, Kadabra, Haunter, Clefairy e outros para evoluir aqui!
              </p>
            ) : (
              <div className="bag-evo-list">
                {eligibleEvos.map((rec) => {
                  const from = getPokemonById(rec.fromId);
                  const to = getPokemonById(rec.toId);
                  const stock = state.stones?.[rec.stoneId] || 0;
                  return (
                    <div key={`${rec.fromId}-${rec.toId}`} className="nb-card-sm bag-evo-row">
                      <div className="bag-evo-pair">
                        <PokemonSprite pokemonId={from.id} name={from.name} size={34} />
                        <strong>{from.name}</strong>
                        <span style={{ color: '#38BDF8' }}>→</span>
                        <PokemonSprite pokemonId={to.id} name={to.name} size={34} />
                        <strong>{to.name}</strong>
                      </div>
                      <button
                        type="button"
                        className="nb-btn btn-mini nb-btn-accent"
                        disabled={stock < 1}
                        onClick={() => onUseEvolutionStoneWithStock(rec.stoneId, rec.fromId, rec.toId)}
                      >
                        {stock > 0 ? `Usar ${rec.stoneName}` : `Requer 1x ${rec.stoneName}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'craft' && (
          <div className="bag-tab-body">
            <div className="bag-shards-bar">
              {ELEMENT_SHARDS.map((sh) => (
                <div key={sh.id} className="nb-card-sm bag-shard-pill">
                  <ItemSprite itemSlug={sh.itemSlug} fallbackEmoji="🔹" alt={sh.name} size={22} />
                  <div>
                    <span>{sh.name}</span>
                    <strong className="font-mono" style={{ color: sh.color }}>
                      {state.shards?.[sh.id] || 0}
                    </strong>
                  </div>
                </div>
              ))}
            </div>

            <div className="bag-craft-grid">
              {CRAFTING_RECIPES.map((rec) => {
                const shardHave = state.shards?.[rec.shardId] || 0;
                const shDef = ELEMENT_SHARDS.find((s) => s.id === rec.shardId);
                const owned = state.ownedHeldItems?.[rec.itemId] || 0;
                const canCraft = shardHave >= rec.shardCost && state.money >= rec.moneyCost;
                return (
                  <div key={rec.itemId} className="nb-card-sm bag-craft-card">
                    <div className="bag-stone-top">
                      <ItemSprite itemSlug={rec.itemId} fallbackEmoji="🎒" alt={rec.name} size={36} />
                      <div style={{ flex: 1 }}>
                        <strong>{rec.name}</strong>
                        <span className="font-mono bag-qty-pill">Possui: {owned}</span>
                        <p className="shop-item-desc">{rec.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`nb-btn btn-mini ${canCraft ? 'nb-btn-primary' : ''}`}
                      disabled={!canCraft}
                      onClick={() =>
                        onCraftHeldItem(rec.itemId, rec.shardId, rec.shardCost, rec.moneyCost)
                      }
                    >
                      <span>
                        Forjar ({rec.shardCost} {shDef?.name} + ₽{formatNumber(rec.moneyCost)})
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'vitamins' && (
          <div className="bag-tab-body">
            <div className="bag-stones-grid">
              <div className="nb-card-sm bag-stone-card">
                <div className="bag-stone-top">
                  <ItemSprite itemSlug="rare-candy" fallbackEmoji="🍬" alt="Rare Candy" size={34} />
                  <div>
                    <strong>Rare Candy</strong>
                    <span className="font-mono bag-qty-pill">Em posse: {state.rareCandies || 0}</span>
                    <p className="shop-item-desc">Sobe +1 nível instantâneo no Parceiro.</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="nb-btn btn-mini nb-btn-primary"
                  disabled={(state.rareCandies || 0) < 1}
                  onClick={onUseRareCandy}
                >
                  Usar Agora (+1 Lv)
                </button>
              </div>

              <div className="nb-card-sm bag-stone-card">
                <div className="bag-stone-top">
                  <ItemSprite itemSlug="protein" fallbackEmoji="💪" alt="Protein" size={34} />
                  <div>
                    <strong>Protein</strong>
                    <span className="font-mono bag-qty-pill">
                      Aplicado: {state.vitamins?.protein || 0} (+{(state.vitamins?.protein || 0) * 10}% Clique)
                    </span>
                    <p className="shop-item-desc">Comprado na Torre de Batalha por Battle Points.</p>
                  </div>
                </div>
              </div>

              <div className="nb-card-sm bag-stone-card">
                <div className="bag-stone-top">
                  <ItemSprite itemSlug="carbos" fallbackEmoji="⚡" alt="Carbos" size={34} />
                  <div>
                    <strong>Carbos</strong>
                    <span className="font-mono bag-qty-pill">
                      Aplicado: {state.vitamins?.carbos || 0} (+{(state.vitamins?.carbos || 0) * 10}% DPS)
                    </span>
                    <p className="shop-item-desc">Comprado na Torre de Batalha por Battle Points.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
