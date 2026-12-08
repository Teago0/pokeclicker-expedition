import React, { useEffect, useState } from 'react';
import { Swords, Timer, X } from 'lucide-react';
import { KANTO_POKEDEX, getPokemonById } from '../data/kantoPokedex';
import { HELD_ITEMS } from '../data/shopAndSkills';
import type { GameState, HeldItemId } from '../types/game';
import { type ComputedCombatStats, formatNumber } from '../utils/gameMath';
import { ItemSprite } from './ItemSprite';
import { PokemonSprite } from './PokemonSprite';

interface BattleTowerModalProps {
  state: GameState;
  combat: ComputedCombatStats;
  onClose: () => void;
  onWinTowerFloor: (bpEarned: number) => void;
  onBuyHeldItem: (itemId: HeldItemId, cost: number) => void;
  onBuyVitamin: (kind: 'protein' | 'carbos', cost: number) => void;
}

export const BattleTowerModal: React.FC<BattleTowerModalProps> = ({
  state,
  combat,
  onClose,
  onWinTowerFloor,
  onBuyHeldItem,
  onBuyVitamin,
}) => {
  const [tab, setTab] = useState<'challenge' | 'shop'>('challenge');
  const [fighting, setFighting] = useState(false);
  const [timer, setTimer] = useState(25);
  const [enemyId, setEnemyId] = useState<number>(130);
  const [enemyHp, setEnemyHp] = useState<number>(1000);
  const [enemyMaxHp, setEnemyMaxHp] = useState<number>(1000);

  const floor = state.towerFloor || 1;
  const floorHp = Math.round(35000 * Math.pow(1.45, floor - 1));
  const floorBpReward = 5 + Math.floor(floor * 1.5);

  const startFloor = () => {
    const pool = KANTO_POKEDEX.filter((p) => p.id >= 25);
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setEnemyId(picked.id);
    setEnemyMaxHp(floorHp);
    setEnemyHp(floorHp);
    setTimer(25);
    setFighting(true);
  };

  useEffect(() => {
    if (!fighting) return;
    const id = window.setInterval(() => {
      setTimer((t) => {
        if (t <= 0.25) {
          setFighting(false);
          return 0;
        }
        return t - 0.25;
      });
      setEnemyHp((hp) => {
        const next = hp - combat.totalDps * 0.25;
        if (next <= 0) {
          setFighting(false);
          onWinTowerFloor(floorBpReward);
          return 0;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [fighting, combat.totalDps, floorBpReward, onWinTowerFloor]);

  const handleTowerClick = () => {
    if (!fighting) return;
    const next = enemyHp - combat.clickDamage;
    if (next <= 0) {
      setFighting(false);
      setEnemyHp(0);
      onWinTowerFloor(floorBpReward);
    } else {
      setEnemyHp(next);
    }
  };

  const enemyInfo = getPokemonById(enemyId);
  const proteinCost = 20 + (state.vitamins?.protein || 0) * 15;
  const carbosCost = 20 + (state.vitamins?.carbos || 0) * 15;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div>
            <h2 className="font-display modal-title">
              🗼 Torre de Batalha (Andar {floor})
            </h2>
            <p className="modal-subtitle-sm">
              Seus Battle Points:{' '}
              <strong className="font-pixel mp-highlight">{state.battlePoints} BP</strong>
            </p>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        <div className="left-tabs-row" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <button
            className={`left-tab-btn ${tab === 'challenge' ? 'active' : ''}`}
            onClick={() => setTab('challenge')}
          >
            <Swords className="icon-xs" />
            <span>Desafio por Ondas</span>
          </button>
          <button
            className={`left-tab-btn ${tab === 'shop' ? 'active' : ''}`}
            onClick={() => setTab('shop')}
          >
            <span>🛍️ Loja da Torre (BP)</span>
          </button>
        </div>

        {tab === 'challenge' ? (
          <div className="tower-arena-box nb-card-sm">
            {fighting ? (
              <>
                <div className="tower-top-row">
                  <strong className="font-display">
                    Treinador Andar {floor} • {enemyInfo.name}
                  </strong>
                  <span className="font-pixel gym-timer">
                    <Timer className="icon-xs" /> {timer.toFixed(1)}s
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleTowerClick}
                  className="enemy-click-target"
                >
                  <PokemonSprite
                    pokemonId={enemyId}
                    name={enemyInfo.name}
                    size={120}
                    className="animate-poke-idle"
                  />
                </button>
                <div className="progress-track hp-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.max(0, (enemyHp / enemyMaxHp) * 100)}%`,
                      backgroundColor: '#EF4444',
                    }}
                  />
                </div>
                <p className="font-pixel" style={{ fontSize: '0.75rem', marginTop: 6 }}>
                  {formatNumber(Math.ceil(enemyHp))} / {formatNumber(enemyMaxHp)} HP
                </p>
              </>
            ) : (
              <div style={{ padding: 14 }}>
                <p className="modal-subtitle">
                  Derrote o oponente do <strong>Andar {floor}</strong> (
                  <strong className="font-pixel">{formatNumber(floorHp)} HP</strong>) em{' '}
                  <strong>25 segundos</strong> para ganhar{' '}
                  <strong className="mp-highlight">+{floorBpReward} BP</strong>!
                </p>
                <button
                  className="nb-btn nb-btn-primary modal-cta"
                  onClick={startFloor}
                >
                  <Swords className="icon-xs" />
                  <span>Iniciar Andar {floor}!</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="shop-list" style={{ maxHeight: '55vh' }}>
            <div className="shop-section">
              <h3 className="subsection-title">Vitaminas Permanentes</h3>
              <div className="nb-card-sm shop-item-card">
                <div className="shop-item-top">
                  <ItemSprite itemSlug="protein" fallbackEmoji="💪" alt="Proteína" size={34} />
                  <div className="shop-item-info">
                    <strong>Proteína (+10% Clique)</strong>
                    <p className="shop-item-desc">
                      Compradas: {state.vitamins?.protein || 0}
                    </p>
                  </div>
                </div>
                <button
                  className="nb-btn nb-btn-primary shop-buy-btn"
                  disabled={state.battlePoints < proteinCost}
                  onClick={() => onBuyVitamin('protein', proteinCost)}
                >
                  <span>Comprar</span>
                  <span className="font-pixel">{proteinCost} BP</span>
                </button>
              </div>

              <div className="nb-card-sm shop-item-card">
                <div className="shop-item-top">
                  <ItemSprite itemSlug="carbos" fallbackEmoji="⚡" alt="Carbos" size={34} />
                  <div className="shop-item-info">
                    <strong>Carbos (+10% DPS)</strong>
                    <p className="shop-item-desc">
                      Compradas: {state.vitamins?.carbos || 0}
                    </p>
                  </div>
                </div>
                <button
                  className="nb-btn nb-btn-primary shop-buy-btn"
                  disabled={state.battlePoints < carbosCost}
                  onClick={() => onBuyVitamin('carbos', carbosCost)}
                >
                  <span>Comprar</span>
                  <span className="font-pixel">{carbosCost} BP</span>
                </button>
              </div>

              <h3 className="subsection-title" style={{ marginTop: 8 }}>
                Itens Seguráveis (Held Items)
              </h3>
              {HELD_ITEMS.map((item) => {
                const owned = state.ownedHeldItems?.[item.id] || 0;
                return (
                  <div key={item.id} className="nb-card-sm shop-item-card">
                    <div className="shop-item-top">
                      <ItemSprite
                        itemSlug={item.id}
                        fallbackEmoji="🎒"
                        alt={item.name}
                        size={34}
                      />
                      <div className="shop-item-info">
                        <div className="shop-item-title-row">
                          <strong>{item.name}</strong>
                          <span className="font-mono level-tag">Possui: {owned}</span>
                        </div>
                        <p className="shop-item-desc">{item.description}</p>
                      </div>
                    </div>
                    <button
                      className="nb-btn nb-btn-primary shop-buy-btn"
                      disabled={state.battlePoints < item.bpCost}
                      onClick={() => onBuyHeldItem(item.id, item.bpCost)}
                    >
                      <span>Comprar Item</span>
                      <span className="font-pixel">{item.bpCost} BP</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
