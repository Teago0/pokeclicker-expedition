import React, { useState } from 'react';
import { Backpack, Disc, Lock, Sparkles, Swords, Users } from 'lucide-react';
import { getPokemonById, getStarterEvolutionId } from '../data/kantoPokedex';
import {
  POKEBALL_TIERS,
  SPECIAL_UPGRADES,
  TEAM_HELPERS,
  getHelperMilestoneMultiplier,
  getNextHelperMilestone,
} from '../data/shopAndSkills';
import type { GameState, PokeballTier } from '../types/game';
import {
  type BuyAmountMode,
  type ComputedCombatStats,
  formatNumber,
  getAutoClickerUpgradeCost,
  getBulkHelperPurchase,
  getPartnerTrainCost,
} from '../utils/gameMath';
import { ItemSprite } from './ItemSprite';
import { PokeballIcon } from './PokeballIcon';
import { PokeMartSignIcon } from './PokeMartSignIcon';
import { PokemonSprite } from './PokemonSprite';

type ShopTab = 'train' | 'team' | 'balls' | 'upgrades';

interface PokeMartColumnProps {
  state: GameState;
  combat: ComputedCombatStats;
  onOpenBag: () => void;
  onTrainPartnerBulk: (count: number, totalCost: number) => void;
  onUpgradeAutoClicker: () => void;
  onBuyHelperBulk: (helperId: string, count: number, totalCost: number) => void;
  onBuyOrEquipPokeball: (ball: PokeballTier) => void;
  onBuyUpgrade: (upgradeId: string) => void;
}

export const PokeMartColumn: React.FC<PokeMartColumnProps> = ({
  state,
  combat,
  onOpenBag,
  onTrainPartnerBulk,
  onUpgradeAutoClicker,
  onBuyHelperBulk,
  onBuyOrEquipPokeball,
  onBuyUpgrade,
}) => {
  const [tab, setTab] = useState<ShopTab>('train');
  const [buyMode, setBuyMode] = useState<BuyAmountMode>(1);
  const [showPurchased, setShowPurchased] = useState(false);

  const computeTrainBulk = () => {
    if (buyMode === 'MAX') {
      let count = 0;
      let totalCost = 0;
      let lvl = state.partnerTrainLevel;
      while (count < 200) {
        const nextC = getPartnerTrainCost(lvl, combat.shopDiscount);
        if (totalCost + nextC > state.money) break;
        totalCost += nextC;
        lvl += 1;
        count += 1;
      }
      if (count === 0) {
        return { count: 1, totalCost: getPartnerTrainCost(state.partnerTrainLevel, combat.shopDiscount) };
      }
      return { count, totalCost };
    }
    let totalCost = 0;
    for (let i = 0; i < buyMode; i++) {
      totalCost += getPartnerTrainCost(state.partnerTrainLevel + i, combat.shopDiscount);
    }
    return { count: buyMode, totalCost };
  };
  const trainBulk = computeTrainBulk();
  const partnerId =
    state.activePartnerId ||
    (state.starter ? getStarterEvolutionId(state.starter, state.starterLevel) : 4);
  const partnerInfo = getPokemonById(partnerId);
  const unlockedOrder = state.unlockedRouteIndex + 1;

  return (
    <section className="panel-column">
      <div className="nb-card panel-card flex-grow-card">
        <div className="panel-header">
          <div className="panel-title-row">
            <PokeMartSignIcon size={22} />
            <h2 className="font-display panel-title">PokéMart &amp; Treino</h2>
          </div>
          <button
            type="button"
            className="nb-btn btn-mini"
            onClick={onOpenBag}
            title="Abrir Mochila (Pedras & Crafting)"
          >
            <Backpack className="icon-xs" style={{ color: '#FACC15' }} />
            <span>Mochila</span>
          </button>
        </div>

        {/* Contextual Bulk Buy Multiplier Bar (Treino & Equipe only) */}
        {(tab === 'train' || tab === 'team') && (
          <div className="bulk-buy-bar">
            <span className="bulk-label font-mono">QTD:</span>
            {([1, 10, 25, 'MAX'] as BuyAmountMode[]).map((m) => (
              <button
                key={String(m)}
                type="button"
                className={`nb-btn bulk-btn font-mono ${
                  buyMode === m ? 'nb-btn-primary' : ''
                }`}
                onClick={() => setBuyMode(m)}
              >
                {m === 'MAX' ? 'MAX' : `${m}x`}
              </button>
            ))}
          </div>
        )}

        {/* Shop Tabs */}
        <div className="shop-tabs">
          <button
            className={`shop-tab ${tab === 'train' ? 'active' : ''}`}
            onClick={() => setTab('train')}
          >
            <Swords className="icon-xs" />
            <span>Treino</span>
          </button>
          <button
            className={`shop-tab ${tab === 'team' ? 'active' : ''}`}
            onClick={() => setTab('team')}
          >
            <Users className="icon-xs" />
            <span>Equipe</span>
          </button>
          <button
            className={`shop-tab ${tab === 'balls' ? 'active' : ''}`}
            onClick={() => setTab('balls')}
          >
            <Disc className="icon-xs" />
            <span>Pokébolas</span>
          </button>
          <button
            className={`shop-tab ${tab === 'upgrades' ? 'active' : ''}`}
            onClick={() => setTab('upgrades')}
          >
            <Sparkles className="icon-xs" />
            <span>Melhorias</span>
          </button>
        </div>

        <div className="shop-list">
          {tab === 'train' && (
            <div className="shop-section">
              <div className="nb-card-sm shop-item-card">
                <div className="shop-item-top">
                  <PokemonSprite
                    pokemonId={partnerInfo.id}
                    name={partnerInfo.name}
                    size={54}
                  />
                  <div className="shop-item-info">
                    <div className="shop-item-title-row">
                      <strong>Treinar {partnerInfo.name}</strong>
                      <span className="font-mono level-tag">
                        Nv.{state.partnerTrainLevel}
                      </span>
                    </div>
                    <p className="shop-item-desc">
                      Aumenta o poder base de cada clique e concede{' '}
                      <strong>+20 XP</strong> ao parceiro!
                    </p>
                    <p className="font-pixel shop-item-stat">
                      {formatNumber(combat.clickDamage)}/clique
                    </p>
                  </div>
                </div>
                <button
                  className="nb-btn nb-btn-primary shop-buy-btn"
                  disabled={state.money < trainBulk.totalCost}
                  onClick={() => onTrainPartnerBulk(trainBulk.count, trainBulk.totalCost)}
                >
                  <span>Treinar +{trainBulk.count}</span>
                  <span className="font-pixel">₽ {formatNumber(trainBulk.totalCost)}</span>
                </button>
              </div>

              {/* Unlockable & Upgradeable Team Auto-Clicker */}
              {(() => {
                const autoLvl = state.autoClickerLevel || 0;
                const autoCost = getAutoClickerUpgradeCost(autoLvl, combat.shopDiscount);
                const bonusPct = autoLvl > 1 ? (autoLvl - 1) * 35 : 0;
                const canAffordAuto = state.money >= autoCost;
                if (autoLvl === 0) {
                  return (
                    <div className="poke-lock-card">
                      <div className="poke-lock-head">
                        <div className="poke-lock-icon-badge">
                          <Lock className="icon-sm" style={{ color: '#FACC15' }} />
                        </div>
                        <div className="poke-lock-info">
                          <strong>Auto-Ataque do Time</strong>
                          <span className="poke-req-pill font-mono">
                            Custo: ₽ {formatNumber(autoCost)}
                          </span>
                        </div>
                      </div>
                      <p className="poke-lock-desc">
                        Atualmente no modo <strong>Clique Manual (0/s)</strong>. Desbloqueie para seus Pokémon do Time Ativo atacarem automaticamente!
                      </p>
                      <button
                        type="button"
                        className={`nb-btn shop-buy-btn ${canAffordAuto ? 'btn-emerald-unlock' : ''}`}
                        disabled={!canAffordAuto}
                        onClick={onUpgradeAutoClicker}
                      >
                        <span>⚡ Desbloquear Auto-Ataque</span>
                        <span className="font-pixel">₽ {formatNumber(autoCost)}</span>
                      </button>
                    </div>
                  );
                }
                return (
                  <div className="nb-card-sm shop-item-card">
                    <div className="shop-item-top">
                      <ItemSprite
                        itemSlug="exp-share"
                        fallbackEmoji="⚡"
                        alt="Auto-Ataque"
                        size={42}
                      />
                      <div className="shop-item-info">
                        <div className="shop-item-title-row">
                          <strong>Auto-Ataque do Time</strong>
                          <span className="font-mono level-tag">Nv.{autoLvl}</span>
                        </div>
                        <p className="shop-item-desc">
                          Seu time ataca sozinho! Bônus atual de cadência: +{bonusPct}% DPS.
                        </p>
                        <p className="font-pixel shop-item-stat">
                          {formatNumber(combat.totalDps)}/s
                        </p>
                      </div>
                    </div>
                    <button
                      className="nb-btn nb-btn-primary shop-buy-btn"
                      disabled={!canAffordAuto}
                      onClick={onUpgradeAutoClicker}
                    >
                      <span>Upar Auto-Ataque (+35%)</span>
                      <span className="font-pixel">₽ {formatNumber(autoCost)}</span>
                    </button>
                  </div>
                );
              })()}

              <div className="nb-card-sm info-tip-card">
                <strong>Dica Cookie Clicker:</strong>
                <p>
                  Cada aliado da aba <strong>Equipe</strong> dobra sua produção (2x) nos
                  marcos de nível <strong>10, 25, 50, 100 e 150</strong>!
                </p>
              </div>
            </div>
          )}

          {tab === 'team' && (
            <div className="shop-section">
              <div className="nb-card-sm info-tip-card" style={{ padding: '6px 10px' }}>
                <strong>Linha de Apoio (DPS Passivo Base):</strong> reforços fixos que
                somam poder contínuo ao seu Time de Elite.
              </div>
              {TEAM_HELPERS.map((helper) => {
                const level = state.helpers[helper.id] || 0;
                const unlocked = unlockedOrder >= helper.unlockRouteOrder;
                const curMult = getHelperMilestoneMultiplier(level);
                const ms = getNextHelperMilestone(level);
                const msPct = ms.next
                  ? Math.min(100, Math.round(((level - ms.prev) / (ms.next - ms.prev)) * 100))
                  : 100;

                const bulk = getBulkHelperPurchase(
                  helper,
                  level,
                  state.money,
                  buyMode,
                  combat.shopDiscount
                );

                return (
                  <div
                    key={helper.id}
                    className={`nb-card-sm shop-item-card ${!unlocked ? 'locked-card' : ''}`}
                  >
                    <div className="shop-item-top">
                      <div className={!unlocked ? 'dex-silhouette' : ''}>
                        <PokemonSprite
                          pokemonId={helper.pokemonId}
                          name={helper.name}
                          size={48}
                        />
                      </div>
                      <div className="shop-item-info">
                        <div className="shop-item-title-row">
                          <strong>{unlocked ? helper.name : 'Aliado Bloqueado'}</strong>
                          <span className="font-pixel level-tag">
                            Lv.{level} {curMult > 1 ? `(${curMult}x)` : ''}
                          </span>
                        </div>
                        <p className="shop-item-desc">
                          {unlocked
                            ? helper.description
                            : `Libera na área ${helper.unlockRouteOrder} de Kanto.`}
                        </p>
                        {unlocked && (
                          <>
                            <p className="font-mono shop-item-stat">
                              +{formatNumber(bulk.baseDpsGain)} base DPS ({bulk.count}x)
                            </p>
                            {/* Milestone Progress Bar */}
                            <div
                              className="milestone-bar-wrap"
                              title={
                                ms.next
                                  ? `Próximo marco 2x no Lv.${ms.next}`
                                  : 'Todos os marcos alcançados!'
                              }
                            >
                              <div className="milestone-track">
                                <div
                                  className="milestone-fill"
                                  style={{ width: `${msPct}%` }}
                                />
                              </div>
                              <span className="font-mono milestone-lbl">
                                {ms.next ? `2x em Lv.${ms.next}` : 'MAX 32x'}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      className="nb-btn nb-btn-primary shop-buy-btn"
                      disabled={!unlocked || state.money < bulk.totalCost}
                      onClick={() =>
                        onBuyHelperBulk(helper.id, bulk.count, bulk.totalCost)
                      }
                    >
                      {!unlocked ? (
                        <>
                          <Lock className="icon-xs" />
                          <span>Área {helper.unlockRouteOrder}</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {level === 0 ? 'Recrutar' : `Comprar +${bulk.count}`}
                          </span>
                          <span className="font-pixel">
                            ₽ {formatNumber(bulk.totalCost)}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'balls' && (
            <div className="shop-section">
              {POKEBALL_TIERS.map((ball) => {
                const owned = state.ownedPokeballs.includes(ball.id);
                const equipped = state.equippedPokeball === ball.id;
                return (
                  <div key={ball.id} className="nb-card-sm shop-item-card">
                    <div className="shop-item-top">
                      <PokeballIcon variant={ball.variant} size={42} />
                      <div className="shop-item-info">
                        <div className="shop-item-title-row">
                          <strong>{ball.name}</strong>
                          <span className="font-mono level-tag">
                            +{Math.round(ball.bonusCatchRate * 100)}% base
                          </span>
                        </div>
                        {ball.specialtyTag && (
                          <span
                            className="ball-specialty-chip font-mono"
                            style={{ borderColor: ball.color, color: ball.color }}
                          >
                            {ball.specialtyTag}
                          </span>
                        )}
                        <p className="shop-item-desc">{ball.description}</p>
                      </div>
                    </div>
                    <button
                      className={`nb-btn shop-buy-btn ${
                        equipped ? 'nb-btn-accent' : owned ? '' : 'nb-btn-primary'
                      }`}
                      disabled={!owned && state.money < ball.cost}
                      onClick={() => onBuyOrEquipPokeball(ball)}
                    >
                      {equipped ? (
                        <span>Equipada ✓</span>
                      ) : owned ? (
                        <span>Equipar</span>
                      ) : (
                        <>
                          <span>Comprar</span>
                          <span className="font-pixel">₽ {formatNumber(ball.cost)}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="shop-section">
              {(() => {
                let lockedPreviewShown = false;
                return SPECIAL_UPGRADES.filter((upg) => {
                  const purchased = state.purchasedUpgrades.includes(upg.id);
                  if (purchased && !showPurchased) return false;
                  const unlocked = !upg.minRouteOrder || unlockedOrder >= upg.minRouteOrder;
                  if (!unlocked) {
                    if (lockedPreviewShown) return false;
                    lockedPreviewShown = true;
                  }
                  return true;
                });
              })().map((upg) => {
                const purchased = state.purchasedUpgrades.includes(upg.id);
                const unlocked = !upg.minRouteOrder || unlockedOrder >= upg.minRouteOrder;
                return (
                  <div
                    key={upg.id}
                    className={`nb-card-sm shop-item-card ${
                      purchased ? 'purchased' : !unlocked ? 'locked-card' : ''
                    }`}
                  >
                    <div className="shop-item-top">
                      <div className="upgrade-icon-box">
                        {unlocked ? (
                          <ItemSprite
                            itemSlug={upg.itemSlug}
                            fallbackEmoji={upg.icon}
                            alt={upg.name}
                            size={34}
                          />
                        ) : (
                          '🔒'
                        )}
                      </div>
                      <div className="shop-item-info">
                        <div className="shop-item-title-row">
                          <strong>{upg.name}</strong>
                          {purchased && <span className="owned-tag">ATIVO</span>}
                        </div>
                        <p className="shop-item-desc">
                          {unlocked
                            ? upg.description
                            : `Desbloqueia na área ${upg.minRouteOrder} de Kanto.`}
                        </p>
                      </div>
                    </div>
                    <button
                      className={`nb-btn shop-buy-btn ${
                        purchased ? '' : 'nb-btn-primary'
                      }`}
                      disabled={!unlocked || purchased || state.money < upg.cost}
                      onClick={() => onBuyUpgrade(upg.id)}
                    >
                      {purchased ? (
                        <span>Adquirido ✓</span>
                      ) : !unlocked ? (
                        <span>Área {upg.minRouteOrder}</span>
                      ) : (
                        <>
                          <span>Comprar</span>
                          <span className="font-pixel">₽ {formatNumber(upg.cost)}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}

              {state.purchasedUpgrades.length > 0 && (
                <button
                  type="button"
                  className="nb-btn btn-mini"
                  style={{ width: '100%', padding: '7px' }}
                  onClick={() => setShowPurchased((v) => !v)}
                >
                  {showPurchased
                    ? 'Ocultar Melhorias Compradas'
                    : `Ver Melhorias Compradas (${state.purchasedUpgrades.length})`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
