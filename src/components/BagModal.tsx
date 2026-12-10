import React, { useState } from 'react';
import { ArrowRight, Backpack, Compass, Flame, Hammer, Sparkles, X } from 'lucide-react';
import { SQUAD_EVOLUTIONS, STONE_EVOLUTIONS, getPokemonById } from '../data/kantoPokedex';
import {
  CRAFTING_RECIPES,
  ELEMENT_SHARDS,
  EVOLUTION_STONES,
  MEGA_STONES,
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
  onCraftHeldItem: (
    itemId: HeldItemId,
    shardId: ElementShardId,
    shardCost: number,
    moneyCost: number
  ) => void;
  onUseRareCandy: () => void;
  onBuyMegaStone: (stoneId: string) => void;
}

type BagTab = 'stones' | 'mega' | 'craft' | 'vitamins';

export const BagModal: React.FC<BagModalProps> = ({
  state,
  onClose,
  onUseEvolutionStoneWithStock,
  onBuyEvolutionStone,
  onCraftHeldItem,
  onUseRareCandy,
  onBuyMegaStone,
}) => {
  const [tab, setTab] = useState<BagTab>('stones');

  const eligibleEvos = STONE_EVOLUTIONS.filter(
    (rec) => (state.capturedSpecies[rec.fromId] || 0) > 0
  );

  const previewEvos =
    eligibleEvos.length > 0 ? eligibleEvos : STONE_EVOLUTIONS.slice(0, 6);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box bag-modal-box switch-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Backpack className="icon-md" style={{ color: '#FACC15' }} />
            <div>
              <h2 className="font-display modal-title">Mochila &amp; Forja</h2>
              <p className="modal-subtitle-sm">
                Pedras Evolutivas, Fragmentos Elementais e Crafting de Held Items
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="font-mono bag-qp-badge" title="Quest Points disponíveis">
              <Compass className="icon-xs" style={{ color: '#38BDF8' }} />
              {formatNumber(state.questPoints)} QP
            </span>
            <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
              <X className="icon-sm" />
            </button>
          </div>
        </div>

        {/* Switch Segmented Tabs */}
        <div className="switch-seg-tabs" style={{ marginBottom: 14 }}>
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
            className={`switch-seg-btn ${tab === 'mega' ? 'active' : ''}`}
            onClick={() => setTab('mega')}
          >
            <Flame className="icon-xs" style={{ color: '#A855F7' }} />
            <span>Mega Pedras</span>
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
            <div className="bag-stones-grid-3x2">
              {EVOLUTION_STONES.map((st) => {
                const count = state.stones?.[st.id] || 0;
                const targets = Array.from(
                  new Set(
                    STONE_EVOLUTIONS.filter((e) => e.stoneId === st.id).map(
                      (e) => getPokemonById(e.fromId).name
                    )
                  )
                );
                const targetText =
                  targets.slice(0, 3).join(', ') +
                  (targets.length > 3 ? ` +${targets.length - 3}` : '');

                return (
                  <div key={st.id} className="nb-card-sm bag-stone-card-v2">
                    <div className="bag-stone-header">
                      <div className="bag-stone-icon-wrap">
                        <ItemSprite itemSlug={st.itemSlug} alt={st.name} size={40} />
                      </div>
                      <div className="bag-stone-meta">
                        <strong className="bag-stone-name">{st.name}</strong>
                        <span
                          className="font-mono bag-qty-pill"
                          style={{ color: count > 0 ? '#4ADE80' : st.color }}
                        >
                          Posse: {count}
                        </span>
                      </div>
                    </div>
                    <p className="bag-stone-targets">
                      Evolui: {targetText || 'Espécies especiais'}
                    </p>
                    <button
                      type="button"
                      className="nb-btn btn-mini nb-btn-primary bag-stone-buy-btn"
                      disabled={state.questPoints < st.qpCost}
                      onClick={() => onBuyEvolutionStone(st.id)}
                    >
                      Comprar ({st.qpCost} QP)
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="bag-evo-section">
              <div className="bag-evo-header-row">
                <h3 className="subsection-title" style={{ margin: 0 }}>
                  {eligibleEvos.length > 0
                    ? `Evoluções Prontas (${eligibleEvos.length})`
                    : 'Guia de Evoluções por Pedra (Preview)'}
                </h3>
                {eligibleEvos.length === 0 && (
                  <span className="bag-evo-hint">
                    Capture uma das espécies abaixo para liberar a evolução
                  </span>
                )}
              </div>

              <div className="bag-evo-preview-grid">
                {previewEvos.map((rec) => {
                  const from = getPokemonById(rec.fromId);
                  const to = getPokemonById(rec.toId);
                  const isCaptured = (state.capturedSpecies[rec.fromId] || 0) > 0;
                  const stock = state.stones?.[rec.stoneId] || 0;
                  const stoneDef = EVOLUTION_STONES.find((s) => s.id === rec.stoneId);

                  return (
                    <div
                      key={`${rec.fromId}-${rec.toId}`}
                      className={`nb-card-sm bag-evo-recipe-card ${
                        isCaptured ? 'ready' : 'preview'
                      }`}
                    >
                      <div className="bag-evo-chain">
                        <div className={`bag-evo-poke ${!isCaptured ? 'dex-silhouette' : ''}`}>
                          <PokemonSprite pokemonId={from.id} name={from.name} size={34} />
                        </div>
                        <span className="bag-evo-op">+</span>
                        {stoneDef && (
                          <ItemSprite
                            itemSlug={stoneDef.itemSlug}
                            alt={stoneDef.name}
                            size={22}
                          />
                        )}
                        <ArrowRight className="icon-xs" style={{ color: '#38BDF8' }} />
                        <div className={`bag-evo-poke ${!isCaptured ? 'dex-silhouette' : ''}`}>
                          <PokemonSprite pokemonId={to.id} name={to.name} size={34} />
                        </div>
                      </div>

                      <div className="bag-evo-info">
                        <strong>
                          {from.name} → {to.name}
                        </strong>
                        <span>{rec.stoneName}</span>
                      </div>

                      {isCaptured ? (
                        <button
                          type="button"
                          className="nb-btn btn-mini nb-btn-primary"
                          disabled={stock < 1}
                          onClick={() =>
                            onUseEvolutionStoneWithStock(rec.stoneId, rec.fromId, rec.toId)
                          }
                        >
                          {stock > 0 ? 'Evoluir' : 'Sem Pedra'}
                        </button>
                      ) : (
                        <span className="bag-evo-locked-pill font-mono">Capturar</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'craft' && (
          <div className="bag-tab-body">
            <div className="bag-shards-bar">
              {ELEMENT_SHARDS.map((sh) => (
                <div key={sh.id} className="nb-card-sm bag-shard-pill">
                  <ItemSprite itemSlug={sh.itemSlug} alt={sh.name} size={24} />
                  <div>
                    <span>{sh.name}</span>
                    <strong className="font-mono" style={{ color: sh.color }}>
                      {state.shards?.[sh.id] || 0}
                    </strong>
                  </div>
                </div>
              ))}
            </div>

            <div className="bag-craft-grid-2col">
              {CRAFTING_RECIPES.map((rec) => {
                const shardHave = state.shards?.[rec.shardId] || 0;
                const shDef = ELEMENT_SHARDS.find((s) => s.id === rec.shardId);
                const owned = state.ownedHeldItems?.[rec.itemId] || 0;
                const shardPct = Math.min(100, Math.round((shardHave / rec.shardCost) * 100));
                const hasShards = shardHave >= rec.shardCost;
                const hasMoney = state.money >= rec.moneyCost;
                const canCraft = hasShards && hasMoney;

                return (
                  <div key={rec.itemId} className="nb-card-sm bag-craft-card-v2">
                    <div className="bag-craft-top">
                      <div className="bag-stone-icon-wrap">
                        <ItemSprite itemSlug={rec.itemId} alt={rec.name} size={38} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="bag-craft-title-row">
                          <strong>{rec.name}</strong>
                          <span className="font-mono bag-qty-pill">Possui: {owned}</span>
                        </div>
                        <p className="shop-item-desc">{rec.description}</p>
                      </div>
                    </div>

                    <div className="bag-craft-mat-row">
                      <span
                        className="font-mono"
                        style={{ color: hasShards ? '#4ADE80' : '#FCA5A5' }}
                      >
                        {shDef?.name}: {shardHave}/{rec.shardCost}
                      </span>
                      <span
                        className="font-mono"
                        style={{ color: hasMoney ? '#FACC15' : '#FCA5A5' }}
                      >
                        ₽{formatNumber(rec.moneyCost)}
                      </span>
                    </div>
                    <div className="bag-craft-progress">
                      <div
                        className="bag-craft-progress-fill"
                        style={{
                          width: `${shardPct}%`,
                          background: hasShards ? '#22C55E' : '#EF4444',
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      className={`nb-btn btn-mini ${canCraft ? 'nb-btn-primary' : ''}`}
                      disabled={!canCraft}
                      onClick={() =>
                        onCraftHeldItem(rec.itemId, rec.shardId, rec.shardCost, rec.moneyCost)
                      }
                    >
                      Forjar Item
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'mega' && (
          <div className="bag-tab-body">
            <p className="modal-subtitle-sm" style={{ marginBottom: 10 }}>
              Itens de <strong>Late-Game</strong> (acelerados após Rebirth). Só podem ser ativados na batalha quando o Parceiro estiver na <strong>evolução final</strong>! <strong>Rayquaza é exceção:</strong> mega evolui pelo próprio poder, sem pedra.
            </p>
            <div className="bag-stones-grid-3x2" style={{ maxHeight: '54vh', overflowY: 'auto', paddingRight: 4 }}>
              {MEGA_STONES.map((stone) => {
                const owned = (state.ownedMegaStones || []).includes(stone.id);
                const innate = Boolean(stone.stoneFree);
                const innateUnlocked = innate && (state.capturedSpecies[stone.basePokemonId] || 0) > 0;
                const basePoke = getPokemonById(stone.basePokemonId);
                const canAfford = state.money >= stone.cost && state.questPoints >= stone.qpCost;
                const finalReady = !SQUAD_EVOLUTIONS[stone.basePokemonId] && !STONE_EVOLUTIONS.some((r) => r.fromId === stone.basePokemonId);
                const regionTag = stone.basePokemonId <= 151 ? 'KANTO' : stone.basePokemonId <= 251 ? 'JOHTO' : 'HOENN';
                return (
                  <div key={stone.id} className="nb-card-sm bag-stone-card-v2">
                    <div className="bag-stone-header">
                      <div className="bag-stone-icon-wrap" style={{ borderColor: stone.color }}>
                        <PokemonSprite
                          pokemonId={stone.megaPokemonId}
                          name={stone.megaName}
                          size={44}
                        />
                      </div>
                      <div className="bag-stone-meta">
                        <strong className="bag-stone-name">{stone.name}</strong>
                        <span
                          className="font-mono bag-qty-pill"
                          style={{ color: owned || innateUnlocked ? '#4ADE80' : stone.color }}
                        >
                          {innate ? (innateUnlocked ? '✓ Inata' : 'SEM PEDRA') : owned ? '✓ Adquirida' : regionTag}
                        </span>
                      </div>
                    </div>
                    <p className="bag-stone-targets">
                      <strong>{stone.megaName}</strong> ({basePoke.name}{finalReady ? '' : ' • Evolução Final'})
                      <br />
                      <span className="font-mono" style={{ fontSize: '0.68rem', color: '#38BDF8' }}>
                        {stone.damageMult}x Dano Global (30s)
                      </span>
                    </p>
                    <button
                      type="button"
                      className="nb-btn btn-mini nb-btn-primary bag-stone-buy-btn"
                      disabled={innate || owned || !canAfford}
                      onClick={() => onBuyMegaStone(stone.id)}
                    >
                      {innate
                        ? innateUnlocked
                          ? 'Mega inata liberada ✓'
                          : 'Capture Rayquaza • sem pedra'
                        : owned
                          ? 'Mega Pedra Liberada ✓'
                          : `₽ ${formatNumber(stone.cost)} + ${stone.qpCost} QP`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'vitamins' && (
          <div className="bag-tab-body">
            <div className="bag-craft-grid-2col">
              <div className="nb-card-sm bag-craft-card-v2">
                <div className="bag-craft-top">
                  <div className="bag-stone-icon-wrap">
                    <ItemSprite itemSlug="rare-candy" alt="Rare Candy" size={40} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="bag-craft-title-row">
                      <strong>Rare Candy</strong>
                      <span className="font-mono bag-qty-pill">
                        Posse: {state.rareCandies || 0}
                      </span>
                    </div>
                    <p className="shop-item-desc">
                      Sobe +1 nível instantâneo no Parceiro ativo.
                    </p>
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

              <div className="nb-card-sm bag-craft-card-v2">
                <div className="bag-craft-top">
                  <div className="bag-stone-icon-wrap">
                    <ItemSprite itemSlug="protein" alt="Protein" size={40} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="bag-craft-title-row">
                      <strong>Protein</strong>
                      <span className="font-mono bag-qty-pill" style={{ color: '#F87171' }}>
                        Aplicado: {state.vitamins?.protein || 0} (+
                        {(state.vitamins?.protein || 0) * 10}% Clique)
                      </span>
                    </div>
                    <p className="shop-item-desc">
                      Comprado na Torre de Batalha com Battle Points.
                    </p>
                  </div>
                </div>
              </div>

              <div className="nb-card-sm bag-craft-card-v2">
                <div className="bag-craft-top">
                  <div className="bag-stone-icon-wrap">
                    <ItemSprite itemSlug="carbos" alt="Carbos" size={40} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="bag-craft-title-row">
                      <strong>Carbos</strong>
                      <span className="font-mono bag-qty-pill" style={{ color: '#FACC15' }}>
                        Aplicado: {state.vitamins?.carbos || 0} (+
                        {(state.vitamins?.carbos || 0) * 10}% DPS)
                      </span>
                    </div>
                    <p className="shop-item-desc">
                      Comprado na Torre de Batalha com Battle Points.
                    </p>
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
