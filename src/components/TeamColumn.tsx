import React, { useState } from 'react';
import {
  ArrowUpCircle,
  BarChart2,
  BookOpen,
  Egg,
  FlaskConical,
  Lock,
  Plus,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Swords,
  X,
} from 'lucide-react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import {
  SQUAD_EVOLUTIONS,
  STONE_EVOLUTIONS,
  TYPE_COLORS,
  getPokemonById,
  getStarterEvolutionId,
  getXpForNextLevel,
} from '../data/kantoPokedex';
import {
  EGG_TEMPLATES,
  HELD_ITEMS,
  RESEARCH_PROJECTS,
  TEAM_HELPERS,
  getHelperMilestoneMultiplier,
} from '../data/shopAndSkills';
import type { EggRarity, GameState, HeldItemId } from '../types/game';
import {
  type ComputedCombatStats,
  computeSquadSynergies,
  formatNumber,
  getSquadMemberPower,
  getSquadSlotUnlockCost,
  getSquadUpgradeCost,
  getSquadXpForNextLevel,
} from '../utils/gameMath';
import { ItemSprite } from './ItemSprite';
import { KantoBadgeIcon } from './KantoBadgeIcon';
import { PokemonEggSprite } from './PokemonEggSprite';
import { PokemonSprite } from './PokemonSprite';

type LeftTab = 'team' | 'daycare' | 'quests' | 'research';

interface TeamColumnProps {
  state: GameState;
  combat: ComputedCombatStats;
  onOpenPokedex: () => void;
  onUseRareCandy: () => void;
  onUnlockSquadSlot: (nextSlotNumber: number) => void;
  onUpgradeSquadMember: (pokemonId: number) => void;
  onRemoveFromSquad: (pokemonId: number) => void;
  onEquipHeldItem: (pokemonId: number, itemId: HeldItemId | null) => void;
  onBuyEgg: (rarity: EggRarity) => void;
  onHatchEgg: (uid: string) => void;
  onClaimQuest: (uid: string) => void;
  onBuyMasterBall: () => void;
  onBuyEggSlot: () => void;
  onUseEvolutionStone: (fromId: number, toId: number) => void;
  onStartResearch: (researchId: string) => void;
}

export const TeamColumn: React.FC<TeamColumnProps> = ({
  state,
  combat,
  onOpenPokedex,
  onUseRareCandy,
  onUnlockSquadSlot,
  onUpgradeSquadMember,
  onRemoveFromSquad,
  onEquipHeldItem,
  onBuyEgg,
  onHatchEgg,
  onClaimQuest,
  onBuyMasterBall,
  onBuyEggSlot,
  onUseEvolutionStone,
  onStartResearch,
}) => {
  const [tab, setTab] = useState<LeftTab>('team');
  const [showDpsBreakdown, setShowDpsBreakdown] = useState(false);
  const [pickingItemFor, setPickingItemFor] = useState<number | null>(null);

  const partnerId =
    state.activePartnerId ||
    (state.starter ? getStarterEvolutionId(state.starter, state.starterLevel) : 4);
  const partnerInfo = getPokemonById(partnerId);
  const partnerShiny = (state.shinySpecies[partnerId] || 0) > 0;
  const xpNeeded = getXpForNextLevel(state.starterLevel);
  const xpPercent = Math.min(100, Math.round((state.starterXp / xpNeeded) * 100));

  const nextEvoLevel =
    state.starterLevel < 16 ? 16 : state.starterLevel < 36 ? 36 : null;

  const activeHelpers = TEAM_HELPERS.filter((h) => (state.helpers[h.id] || 0) > 0);
  const capturedIds = Object.keys(state.capturedSpecies)
    .map(Number)
    .filter((id) => state.capturedSpecies[id] > 0);

  const gymRoutes = KANTO_ROUTES.filter((r) => r.isGym && !r.isEliteFour);
  const readyEggsCount = state.incubatingEggs.filter(
    (e) => e.progress >= e.requiredKills
  ).length;
  const readyQuestsCount = state.activeQuests.filter(
    (q) => q.progress >= q.target
  ).length;

  const synergies = computeSquadSynergies(state.squad);

  const availableStoneEvos = STONE_EVOLUTIONS.filter(
    (r) =>
      (state.capturedSpecies[r.fromId] || 0) > 0 &&
      (state.capturedSpecies[r.toId] || 0) === 0
  );

  // DPS Breakdown Calculation
  const squadTotalDps = combat.squadBreakdown.reduce((a, b) => a + b.dps, 0);
  const totalCombined = Math.max(1, combat.clickDamage + combat.totalDps);
  const clickPct = Math.round((combat.clickDamage / totalCombined) * 100);
  const otherDps = Math.max(0, combat.totalDps - squadTotalDps);

  const ownedItemIds = Object.keys(state.ownedHeldItems || {}).filter(
    (id) => (state.ownedHeldItems[id] || 0) > 0
  ) as HeldItemId[];

  return (
    <section className="panel-column">
      {/* Partner Card */}
      <div className="nb-card panel-card">
        <div className="panel-header">
          <div className="panel-title-row">
            <Swords className="icon-sm" />
            <h2 className="font-display panel-title">Meu Parceiro</h2>
          </div>
          <div className="partner-header-actions">
            <button
              className="nb-btn btn-mini"
              onClick={onOpenPokedex}
              title="Trocar Parceiro por outro capturado"
            >
              <RefreshCw className="icon-xs" />
              <span>Trocar</span>
            </button>
            <span className="badge-pill badge-yellow font-pixel">
              Lv.{state.starterLevel}
            </span>
          </div>
        </div>

        <div className="partner-box">
          <div
            className="partner-sprite-wrap"
            style={{ borderColor: TYPE_COLORS[partnerInfo.types[0]] }}
          >
            <div className="partner-pokeball-bg" aria-hidden="true" />
            <PokemonSprite
              pokemonId={partnerInfo.id}
              name={partnerInfo.name}
              shiny={partnerShiny}
              animated={true}
              size={74}
            />
          </div>

          <div className="partner-details">
            <div className="partner-name-row">
              <strong className="font-display partner-name">{partnerInfo.name}</strong>
              {partnerInfo.types.map((t) => (
                <span
                  key={t}
                  className="type-pill"
                  style={{ backgroundColor: TYPE_COLORS[t], color: '#fff' }}
                >
                  {t}
                </span>
              ))}
            </div>

            <div className="xp-row">
              <div className="xp-labels font-mono">
                <span>XP</span>
                <span>
                  {formatNumber(state.starterXp)}/{formatNumber(xpNeeded)}
                </span>
              </div>
              <div className="progress-track progress-track-sm">
                <div
                  className="progress-fill"
                  style={{ width: `${xpPercent}%`, backgroundColor: '#3B82F6' }}
                />
              </div>
            </div>

            <div className="partner-bonuses">
              <span className="mini-stat font-pixel">
                💥 {formatNumber(combat.clickDamage)}
              </span>
              <span className="mini-stat font-mono">
                ⭐ {combat.evolutionMultiplier}x
              </span>
              {(state.rareCandies || 0) > 0 && (
                <button
                  type="button"
                  className="nb-btn btn-mini candy-use-btn"
                  onClick={onUseRareCandy}
                  title="Usar Rare Candy para subir +1 nível do Parceiro!"
                >
                  🍬 Doce ({state.rareCandies})
                </button>
              )}
            </div>

            {nextEvoLevel ? (
              <p className="evo-hint">
                Evolui no <strong>Lv.{nextEvoLevel}</strong> (2x poder!)
              </p>
            ) : (
              <p className="evo-hint evo-max">Evolução Máxima!</p>
            )}
          </div>
        </div>

        <div className="badges-bar">
          <span className="badges-label">
            <ShieldCheck className="icon-xs" /> Insígnias (
            {state.badges.filter((b) => !b.includes('champion')).length}/8):
          </span>
          <div className="badges-grid-8">
            {gymRoutes.map((gym) => {
              const earned = state.badges.includes(gym.id);
              return (
                <div
                  key={gym.id}
                  className={`gym-badge-mini ${earned ? 'earned' : 'locked'}`}
                  title={
                    earned
                      ? `${gym.badgeName} (${gym.gymLeader})`
                      : `Vença ${gym.gymLeader}`
                  }
                >
                  <KantoBadgeIcon gymId={gym.id} earned={earned} size={20} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Left Column 4 Compact Tabs */}
      <div className="nb-card panel-card flex-grow-card">
        <div className="left-tabs-row left-tabs-4">
          <button
            className={`left-tab-btn ${tab === 'team' ? 'active' : ''}`}
            onClick={() => setTab('team')}
          >
            <BookOpen className="icon-xs" />
            <span>Time</span>
          </button>
          <button
            className={`left-tab-btn ${tab === 'daycare' ? 'active' : ''}`}
            onClick={() => setTab('daycare')}
            title={readyEggsCount > 0 ? `${readyEggsCount} ovo(s) na incubadora` : 'Incubadora de Ovos'}
          >
            <Egg className="icon-xs" />
            <span>Ovos</span>
            {readyEggsCount > 0 && (
              <span className="tab-notif-dot" aria-label={`${readyEggsCount} ovos`} />
            )}
          </button>
          <button
            className={`left-tab-btn ${tab === 'quests' ? 'active' : ''}`}
            onClick={() => setTab('quests')}
            title={readyQuestsCount > 0 ? `${readyQuestsCount} missão(ões) ativa(s)` : 'Missões'}
          >
            <ScrollText className="icon-xs" />
            <span>Missões</span>
            {readyQuestsCount > 0 && (
              <span className="tab-notif-dot" aria-label={`${readyQuestsCount} missões`} />
            )}
          </button>
          <button
            className={`left-tab-btn ${tab === 'research' ? 'active' : ''}`}
            onClick={() => setTab('research')}
          >
            <FlaskConical className="icon-xs" />
            <span>Lab</span>
          </button>
        </div>

        {tab === 'team' && (
          <div className="team-subsection">
            <div className="subsection-header">
              <h3 className="subsection-title">
                Pokémon de Elite ({state.squad.length}/{combat.maxSquadSlots})
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className={`nb-btn btn-mini ${showDpsBreakdown ? 'nb-btn-primary' : ''}`}
                  onClick={() => setShowDpsBreakdown((v) => !v)}
                  title="Ver distribuição de dano em tempo real"
                >
                  <BarChart2 className="icon-xs" />
                  <span>DPS</span>
                </button>
              </div>
            </div>

            {/* Real-Time Damage Breakdown Bar */}
            {showDpsBreakdown && (
              <div className="nb-card-sm dps-breakdown-card">
                <div className="dps-stacked-bar">
                  <div
                    style={{ width: `${clickPct}%`, backgroundColor: '#EF4444' }}
                    title={`Seu Clique: ${clickPct}%`}
                  />
                  {combat.squadBreakdown.map((m, idx) => {
                    const pct = Math.round((m.dps / totalCombined) * 100);
                    const colors = ['#3B82F6', '#22C55E', '#FACC15', '#A855F7', '#F97316', '#06B6D4', '#EC4899'];
                    return (
                      <div
                        key={m.id}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: colors[idx % colors.length],
                        }}
                        title={`${m.name}: ${pct}% (${formatNumber(m.dps)} DPS)`}
                      />
                    );
                  })}
                  {otherDps > 0 && (
                    <div
                      style={{
                        width: `${Math.max(0, Math.round((otherDps / totalCombined) * 100))}%`,
                        backgroundColor: '#64748B',
                      }}
                      title={`Aliados PokéMart: ${formatNumber(otherDps)} DPS`}
                    />
                  )}
                </div>
                <div className="dps-breakdown-legend font-mono">
                  <span>🟥 Clique {clickPct}%</span>
                  {combat.squadBreakdown.map((m) => (
                    <span key={m.id}>
                      {m.name} {Math.round((m.dps / totalCombined) * 100)}%
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Authentic Pokémon Party Strips (6/7 Slots) */}
            <div className="party-strip-list">
              {Array.from({ length: combat.maxSquadSlots }).map((_, idx) => {
                const pid = state.squad[idx];
                if (!pid) {
                  return (
                    <button
                      key={`empty-${idx}`}
                      type="button"
                      className="party-strip-empty"
                      onClick={onOpenPokedex}
                      title="Abrir Pokédex para equipar um Pokémon capturado"
                    >
                      <Plus className="icon-xs" />
                      <span>Slot {idx + 1} Vazio — Equipar da Pokédex</span>
                    </button>
                  );
                }
                const info = getPokemonById(pid);
                const primaryColor = TYPE_COLORS[info.types[0]];
                const sLvl = state.squadLevels[pid] || 1;
                const sXp = state.squadXp?.[pid] || 0;
                const sXpNeed = getSquadXpForNextLevel(sLvl);
                const sXpPct = Math.min(100, Math.round((sXp / sXpNeed) * 100));
                const cost = getSquadUpgradeCost(sLvl, combat.shopDiscount);
                const shiny = (state.shinySpecies[pid] || 0) > 0;
                const pwr = getSquadMemberPower(
                  pid,
                  sLvl,
                  state.evolvedSquadIds || [],
                  state.equippedHeldItems,
                  shiny
                );
                const heldId = state.equippedHeldItems?.[pid] || null;
                const nextEvo = SQUAD_EVOLUTIONS[pid];

                return (
                  <div
                    key={pid}
                    className="party-strip-card"
                    style={{
                      borderLeftColor: primaryColor,
                      background: `linear-gradient(90deg, ${primaryColor}18 0%, rgba(13,17,23,0.92) 48%)`,
                    }}
                  >
                    <div className="party-strip-sprite">
                      <div className="party-pokeball-socket" aria-hidden="true" />
                      <PokemonSprite
                        pokemonId={pid}
                        name={info.name}
                        shiny={shiny}
                        animated={true}
                        size={30}
                      />
                    </div>

                    <div className="party-strip-main">
                      <div className="party-strip-top">
                        <strong className="font-display party-strip-name">
                          {info.name}
                        </strong>
                        <div className="party-strip-badges">
                          <span className="font-pixel party-strip-lv">Lv.{sLvl}</span>
                          {nextEvo && (
                            <span className="party-evo-pill font-mono" title={`Evolui no Lv.${nextEvo.level}`}>
                              →{nextEvo.level}
                            </span>
                          )}
                          <button
                            type="button"
                            className="party-remove-btn"
                            onClick={() => onRemoveFromSquad(pid)}
                            title="Remover do time"
                          >
                            <X className="icon-xs" />
                          </button>
                        </div>
                      </div>

                      <div className="party-strip-mid">
                        <span className="font-mono party-strip-dps">
                          ⚡ {formatNumber(pwr)}
                        </span>
                        <div className="party-xp-track" title={`XP: ${formatNumber(sXp)}/${formatNumber(sXpNeed)}`}>
                          <div
                            className="party-xp-fill"
                            style={{ width: `${sXpPct}%`, backgroundColor: primaryColor }}
                          />
                        </div>
                        <div className="party-strip-actions">
                          <button
                            type="button"
                            className="party-item-btn"
                            onClick={() =>
                              setPickingItemFor(pickingItemFor === pid ? null : pid)
                            }
                            title={
                              heldId
                                ? `Item: ${HELD_ITEMS.find((h) => h.id === heldId)?.name}`
                                : 'Equipar Held Item'
                            }
                          >
                            {heldId ? (
                              <ItemSprite
                                itemSlug={heldId}
                                fallbackEmoji="🎒"
                                alt={heldId}
                                size={16}
                              />
                            ) : (
                              <span>+Item</span>
                            )}
                          </button>

                          <button
                            type="button"
                            className="nb-btn btn-mini party-up-btn"
                            disabled={state.money < cost}
                            onClick={() => onUpgradeSquadMember(pid)}
                            title={`Upar ${info.name} por ₽${formatNumber(cost)}`}
                          >
                            <ArrowUpCircle className="icon-xs" />
                            <span className="font-mono">₽{formatNumber(cost)}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Locked Squad Slots (Unlockable with Pokédollars: 3rd=100K, 4th=1M, 5th=50M, 6th=1B) */}
              {Array.from({ length: Math.max(0, 6 - (state.unlockedSquadSlots || 2)) }).map((_, i) => {
                const slotNum = (state.unlockedSquadSlots || 2) + i + 1;
                const slotCost = getSquadSlotUnlockCost(slotNum);
                const isNext = i === 0;
                if (!slotCost) return null;
                return (
                  <button
                    key={`locked-slot-${slotNum}`}
                    type="button"
                    disabled={!isNext || state.money < slotCost}
                    className={`party-strip-locked ${isNext && state.money >= slotCost ? 'can-afford' : ''}`}
                    onClick={() => isNext && onUnlockSquadSlot(slotNum)}
                    title={
                      isNext
                        ? `Desbloquear ${slotNum}º Slot do Time por ₽${formatNumber(slotCost)}`
                        : `Desbloqueie o Slot ${slotNum - 1} primeiro`
                    }
                  >
                    <Lock className="icon-xs" />
                    <span>
                      {isNext
                        ? `Desbloquear ${slotNum}º Slot — ₽ ${formatNumber(slotCost)}`
                        : `Slot ${slotNum} Bloqueado (₽ ${formatNumber(slotCost)})`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Inline Held Item Picker */}
            {pickingItemFor !== null && (
              <div className="nb-card-sm held-picker-box">
                <div className="subsection-header">
                  <strong>
                    Item para {getPokemonById(pickingItemFor).name}:
                  </strong>
                  <button
                    className="nb-btn btn-mini"
                    onClick={() => setPickingItemFor(null)}
                  >
                    Fechar
                  </button>
                </div>
                {ownedItemIds.length === 0 ? (
                  <p className="empty-text">
                    Vença a Misty e compre Itens Seguráveis na <strong>🗼 Torre de Batalha</strong>!
                  </p>
                ) : (
                  <div className="held-picker-list">
                    <button
                      className="nb-btn btn-mini"
                      onClick={() => {
                        onEquipHeldItem(pickingItemFor, null);
                        setPickingItemFor(null);
                      }}
                    >
                      Remover Item
                    </button>
                    {ownedItemIds.map((itemId) => {
                      const def = HELD_ITEMS.find((h) => h.id === itemId);
                      return (
                        <button
                          key={itemId}
                          className="nb-btn btn-mini"
                          onClick={() => {
                            onEquipHeldItem(pickingItemFor, itemId);
                            setPickingItemFor(null);
                          }}
                        >
                          <ItemSprite
                            itemSlug={itemId}
                            fallbackEmoji="🎒"
                            alt={def?.name || itemId}
                            size={16}
                          />
                          <span>{def?.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {synergies.activeLabels.length > 0 && (
              <div className="synergy-box">
                <strong className="synergy-title">Sinergias de Tipo:</strong>
                <div className="synergy-chips">
                  {synergies.activeLabels.map((lbl) => (
                    <span key={lbl} className="synergy-chip font-mono">
                      {lbl}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {activeHelpers.length > 0 && (
              <>
                <div className="subsection-header" style={{ marginTop: 10 }}>
                  <h3 className="subsection-title">
                    Linha de Apoio — DPS Passivo ({activeHelpers.length})
                  </h3>
                </div>
                <div className="helper-active-list">
                  {activeHelpers.map((helper) => {
                    const lvl = state.helpers[helper.id] || 0;
                    const milestone = getHelperMilestoneMultiplier(lvl);
                    return (
                      <div key={helper.id} className="nb-card-sm helper-active-item">
                        <PokemonSprite
                          pokemonId={helper.pokemonId}
                          name={helper.name}
                          size={32}
                        />
                        <div className="helper-active-info">
                          <div className="helper-active-name">
                            <strong>{helper.name}</strong>
                            <span className="font-mono level-tag">
                              Lv.{lvl} {milestone > 1 ? `(${milestone}x)` : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <div className="subsection-header" style={{ marginTop: 10 }}>
              <h3 className="subsection-title">Pokédex ({capturedIds.length}/151)</h3>
              <span className="shiny-bonus-pill font-mono">
                {((capturedIds.length / 151) * 100).toFixed(1)}% • ✨ +
                {Math.round((combat.shinyMultiplier - 1) * 100)}%
              </span>
            </div>

            <button
              className="nb-btn nb-btn-primary dex-open-full-btn"
              onClick={onOpenPokedex}
            >
              <BookOpen className="icon-xs" />
              <span>Abrir Pokédex &amp; Equipar Time</span>
            </button>
          </div>
        )}

        {tab === 'daycare' && (
          <div className="team-subsection">
            {state.badges.length < 3 && state.totalRebirths < 1 ? (
              <div className="nb-card-sm feature-lock-card">
                <Lock className="icon-sm" style={{ color: '#FACC15' }} />
                <strong>Incubadora Bloqueada</strong>
                <p>
                  Vença a <strong>3ª Insígnia (Lt. Surge)</strong> ou faça{' '}
                  <strong>1 Rebirth</strong> em Talentos para liberar a Incubadora de Ovos!
                </p>
                <span className="font-mono level-tag">
                  Insígnias: {state.badges.length}/3
                </span>
              </div>
            ) : (
            <>
            <div className="subsection-header">
              <h3 className="subsection-title">
                Incubadora ({state.incubatingEggs.length}/{state.eggSlots})
              </h3>
              <span className="font-mono qp-badge">{state.questPoints} QP</span>
            </div>
            <p className="empty-text">
              Ovos têm <strong>5x chance de Shiny</strong> e dão{' '}
              <strong>+2% ataque permanente</strong> ao chocar! (+
              {Math.round(state.hatchedAttackBonus * 100)}%)
            </p>

            <div className="egg-list">
              {state.incubatingEggs.length === 0 ? (
                <p className="empty-text">
                  Nenhum ovo incubando. Compre abaixo ou vença Líderes de Ginásio!
                </p>
              ) : (
                state.incubatingEggs.map((egg) => {
                  const pct = Math.min(
                    100,
                    Math.round((egg.progress / egg.requiredKills) * 100)
                  );
                  const ready = egg.progress >= egg.requiredKills;
                  return (
                    <div key={egg.uid} className="nb-card-sm egg-card">
                      <div className="egg-visual-row">
                        <PokemonEggSprite
                          rarity={egg.rarity}
                          size={38}
                          wobble={pct >= 65}
                        />
                        <div style={{ flex: 1 }}>
                          <div className="egg-row-top">
                            <strong>{egg.name}</strong>
                            <span className="font-mono level-tag">
                              {Math.min(egg.progress, egg.requiredKills)}/
                              {egg.requiredKills}
                            </span>
                          </div>
                          <div
                            className="progress-track progress-track-xs"
                            style={{ marginTop: 5 }}
                          >
                            <div
                              className="progress-fill"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: ready ? '#22C55E' : '#FACC15',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                      {ready && (
                        <button
                          className="nb-btn nb-btn-primary hatch-btn"
                          onClick={() => onHatchEgg(egg.uid)}
                        >
                          Chocar Ovo Agora! ✨
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <h3 className="subsection-title" style={{ marginTop: 10 }}>
              Loja de Ovos (QP)
            </h3>
            <div className="egg-shop-grid">
              {(Object.keys(EGG_TEMPLATES) as EggRarity[]).map((r) => {
                const tpl = EGG_TEMPLATES[r];
                const full = state.incubatingEggs.length >= state.eggSlots;
                return (
                  <button
                    key={r}
                    className="nb-btn egg-buy-btn"
                    disabled={full || state.questPoints < tpl.qpCost}
                    onClick={() => onBuyEgg(r)}
                  >
                    <span>🥚 {tpl.name.replace('Ovo ', '')}</span>
                    <span className="font-mono">{tpl.qpCost} QP</span>
                  </button>
                );
              })}
            </div>
            </>
            )}
          </div>
        )}

        {tab === 'quests' && (
          <div className="team-subsection">
            <div className="subsection-header">
              <h3 className="subsection-title">Quadro de Missões</h3>
              <span className="font-mono qp-badge">{state.questPoints} QP</span>
            </div>

            <div className="quest-list">
              {state.activeQuests.map((q) => {
                const done = q.progress >= q.target;
                const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
                return (
                  <div key={q.uid} className="nb-card-sm quest-card">
                    <div className="quest-top">
                      <strong>{q.title}</strong>
                      <span className="font-mono qp-reward">+{q.rewardQp} QP</span>
                    </div>
                    <div className="progress-track progress-track-xs">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: done ? '#22C55E' : '#3B82F6',
                        }}
                      />
                    </div>
                    <div className="quest-bottom">
                      <span className="font-mono">
                        {Math.min(q.progress, q.target)}/{q.target}
                      </span>
                      {done && (
                        <button
                          className="nb-btn nb-btn-primary btn-mini"
                          onClick={() => onClaimQuest(q.uid)}
                        >
                          Resgatar!
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <h3 className="subsection-title" style={{ marginTop: 12 }}>
              Loja Especial (QP)
            </h3>
            <div className="qp-shop-list">
              <button
                className="nb-btn qp-shop-btn"
                disabled={state.questPoints < 80}
                onClick={onBuyMasterBall}
              >
                <span>🟣 Master Ball [{state.masterBallCharges}]</span>
                <span className="font-mono">80 QP</span>
              </button>
              {state.eggSlots < 3 && (
                <button
                  className="nb-btn qp-shop-btn"
                  disabled={state.questPoints < 100 * state.eggSlots}
                  onClick={onBuyEggSlot}
                >
                  <span>🥚 +1 Slot Incubadora ({state.eggSlots}/3)</span>
                  <span className="font-mono">{100 * state.eggSlots} QP</span>
                </button>
              )}
              {availableStoneEvos.slice(0, 3).map((rec) => {
                const fromName = getPokemonById(rec.fromId).name;
                const toName = getPokemonById(rec.toId).name;
                return (
                  <button
                    key={`${rec.fromId}-${rec.toId}`}
                    className="nb-btn qp-shop-btn"
                    disabled={state.questPoints < 45}
                    onClick={() => onUseEvolutionStone(rec.fromId, rec.toId)}
                  >
                    <span>
                      💎 {fromName} → {toName}
                    </span>
                    <span className="font-mono">45 QP</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4th Tab: Laboratório de Pesquisa (Locked until 1 Rebirth) */}
        {tab === 'research' && (
          <div className="team-subsection">
            {state.totalRebirths < 1 ? (
              <div className="nb-card-sm feature-lock-card">
                <Lock className="icon-sm" style={{ color: '#A855F7' }} />
                <strong>Laboratório Bloqueado</strong>
                <p>
                  Faça seu <strong>1º Rebirth</strong> no botão <strong>Talentos</strong> para
                  desbloquear as pesquisas permanentes do Prof. Carvalho!
                </p>
                <span className="font-mono level-tag">
                  Rebirths: {state.totalRebirths}/1
                </span>
              </div>
            ) : (
            <>
            <div className="subsection-header">
              <h3 className="subsection-title">🔬 Lab do Prof. Carvalho</h3>
            </div>
            <p className="empty-text">
              Inicie 1 pesquisa por vez para desbloquear bônus permanentes!
            </p>

            <div className="quest-list">
              {RESEARCH_PROJECTS.map((proj) => {
                const completed = state.completedResearch.includes(proj.id);
                const isActive = state.activeResearch?.id === proj.id;
                const progress = isActive ? state.activeResearch!.progress : 0;
                const pct = completed
                  ? 100
                  : Math.min(100, Math.round((progress / proj.target) * 100));

                return (
                  <div
                    key={proj.id}
                    className={`nb-card-sm quest-card ${completed ? 'purchased' : ''}`}
                  >
                    <div className="quest-top">
                      <strong>{proj.name}</strong>
                      <span className="font-mono qp-reward">{proj.rewardText}</span>
                    </div>
                    <p className="shop-item-desc">{proj.description}</p>
                    <div className="progress-track progress-track-xs">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: completed ? '#22C55E' : '#A855F7',
                        }}
                      />
                    </div>
                    <div className="quest-bottom">
                      <span className="font-mono">
                        {completed
                          ? 'Concluída ✓'
                          : isActive
                          ? `${progress}/${proj.target}`
                          : `Meta: ${proj.target}`}
                      </span>
                      {!completed && !isActive && (
                        <button
                          className="nb-btn nb-btn-primary btn-mini"
                          onClick={() => onStartResearch(proj.id)}
                        >
                          Pesquisar
                        </button>
                      )}
                      {isActive && <span className="owned-tag">EM ANDAMENTO</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
