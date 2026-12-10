import React, { useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Compass,
  Egg,
  FlaskConical,
  Lock,
  Plus,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Sprout,
  Swords,
} from 'lucide-react';
import { useNow } from '../hooks/useNow';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import {
  KANTO_POKEDEX,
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
import { BERRIES, EXPEDITION_MISSIONS } from '../data/systemsData';
import type { BerryId, EggRarity, GameState, HeldItemId } from '../types/game';
import {
  type ComputedCombatStats,
  computeSquadSynergies,
  formatNumber,
  getBerryAuras,
  getSquadMemberPower,
  getSquadSlotUnlockCost,
  getSquadXpForNextLevel,
} from '../utils/gameMath';
import { ItemSprite } from './ItemSprite';
import { KantoBadgeIcon } from './KantoBadgeIcon';
import { PokemonEggSprite } from './PokemonEggSprite';
import { PokemonSprite } from './PokemonSprite';

type LeftTab = 'team' | 'berries' | 'daycare' | 'quests' | 'research';

interface TeamColumnProps {
  state: GameState;
  combat: ComputedCombatStats;
  paralyzedSlotIndex?: number | null;
  activeMegaPokemonId?: number;
  activeMegaName?: string;
  onOpenPokedex: () => void;
  onOpenSummary: (pokemonId: number) => void;
  onPetPartner?: () => void;
  onUseRareCandy: () => void;
  onUnlockSquadSlot: (nextSlotNumber: number) => void;
  onEquipHeldItem: (pokemonId: number, itemId: HeldItemId | null) => void;
  onBuyEgg: (rarity: EggRarity) => void;
  onHatchEgg: (uid: string) => void;
  onClaimQuest: (uid: string) => void;
  onBuyMasterBall: () => void;
  onBuyEggSlot: () => void;
  onUseEvolutionStone: (fromId: number, toId: number) => void;
  onStartResearch: (researchId: string) => void;
  onBuyBerrySeed: (berryId: BerryId) => void;
  onPlantBerry: (plotIndex: number, berryId: BerryId) => void;
  onHarvestBerry: (plotIndex: number) => void;
  onStartExpedition: (missionId: string, pokemonId: number) => void;
  onClaimExpedition: (uid: string) => void;
}

export const TeamColumn: React.FC<TeamColumnProps> = React.memo(({
  state,
  combat,
  paralyzedSlotIndex = null,
  activeMegaPokemonId,
  activeMegaName,
  onOpenPokedex,
  onOpenSummary,
  onPetPartner,
  onUseRareCandy,
  onUnlockSquadSlot,
  onEquipHeldItem,
  onBuyEgg,
  onHatchEgg,
  onClaimQuest,
  onBuyMasterBall,
  onBuyEggSlot,
  onUseEvolutionStone,
  onStartResearch,
  onBuyBerrySeed,
  onPlantBerry,
  onHarvestBerry,
  onStartExpedition,
  onClaimExpedition,
}) => {
  const nowMs = useNow();
  const [tab, setTab] = useState<LeftTab>('team');
  const [showDpsBreakdown, setShowDpsBreakdown] = useState(false);
  const [pickingItemFor, setPickingItemFor] = useState<number | null>(null);
  const [selectedSeed, setSelectedSeed] = useState<BerryId>('oran');
  const [badgeRegion, setBadgeRegion] = useState<'kanto' | 'johto' | 'hoenn'>('kanto');

  const partnerId =
    state.activePartnerId ||
    (state.starter ? getStarterEvolutionId(state.starter, state.starterLevel) : 4);
  const partnerInfo = getPokemonById(partnerId);
  const partnerShiny = (state.shinySpecies[partnerId] || 0) > 0;
  const xpNeeded = getXpForNextLevel(state.starterLevel);
  const xpPercent = Math.min(100, Math.round((state.starterXp / xpNeeded) * 100));

  const partnerNextEvo = SQUAD_EVOLUTIONS[partnerId];
  const nextEvoLevel =
    partnerNextEvo && state.starterLevel < partnerNextEvo.level
      ? partnerNextEvo.level
      : null;

  const activeHelpers = TEAM_HELPERS.filter((h) => (state.helpers[h.id] || 0) > 0);
  const capturedIds = Object.keys(state.capturedSpecies)
    .map(Number)
    .filter((id) => state.capturedSpecies[id] > 0);

  const gymRoutes = KANTO_ROUTES.filter((r) => r.isGym && !r.isEliteFour);
  const earnedGymCount = gymRoutes.filter((g) => state.badges.includes(g.id)).length;
  const visibleGymRoutes = gymRoutes.filter((g) => (g.region || 'kanto') === badgeRegion);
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
      {/* Partner Card with Type Gradient & Metallic Badge Case */}
      <div
        className="nb-card panel-card partner-leader-card"
        style={{
          background: `linear-gradient(135deg, ${TYPE_COLORS[partnerInfo.types[0]]}26 0%, var(--card-bg, #162B4D) 62%)`,
        }}
      >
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
          <button
            type="button"
            className="partner-sprite-wrap partner-pet-btn"
            style={{ borderColor: TYPE_COLORS[partnerInfo.types[0]] }}
            onClick={onPetPartner}
            title={`Fazer carinho em ${partnerInfo.name} (+XP & +Crítico! Afeto ${state.affectionHearts || 0}/5)`}
          >
            <div className="partner-pokeball-bg" aria-hidden="true" />
            <PokemonSprite
              pokemonId={activeMegaPokemonId || partnerInfo.id}
              name={activeMegaName || partnerInfo.name}
              shiny={partnerShiny}
              animated={true}
              size={74}
            />
            <span className="partner-affection-pill font-mono" aria-label="Afeto">
              ♥ {state.affectionHearts || 0}/5
            </span>
          </button>

          <div className="partner-details">
            <div className="partner-name-row">
              <strong className="font-display partner-name">{activeMegaName || partnerInfo.name}</strong>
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

        <div className="badges-bar badge-case-box">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
            <span className="badges-label" style={{ marginBottom: 0 }}>
              <ShieldCheck className="icon-xs" /> Insígnias ({earnedGymCount}/{gymRoutes.length})
            </span>
            <div style={{ display: 'flex', gap: 3 }}>
              {(['kanto', 'johto', 'hoenn'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setBadgeRegion(reg)}
                  className={`nb-btn btn-mini ${badgeRegion === reg ? 'nb-btn-primary' : ''}`}
                  style={{ padding: '1px 6px', fontSize: '0.62rem', height: 18 }}
                  title={`Ver Insígnias de ${reg.toUpperCase()}`}
                >
                  {reg === 'kanto' ? 'K' : reg === 'johto' ? 'J' : 'H'}
                </button>
              ))}
            </div>
          </div>
          <div className="badges-grid-8 badge-case-slots">
            {visibleGymRoutes.map((gym) => {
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

      {/* Left Column 5 Switch Segmented Tabs (Time, Berries, Ovos, Missões, Lab) */}
      <div className="nb-card panel-card flex-grow-card">
        <div className="switch-seg-tabs left-tabs-5">
          <button
            className={`switch-seg-btn ${tab === 'team' ? 'active' : ''}`}
            onClick={() => setTab('team')}
          >
            <BookOpen className="icon-xs" style={tab === 'team' ? undefined : { color: '#38BDF8' }} />
            <span>Time</span>
          </button>
          <button
            className={`switch-seg-btn ${tab === 'berries' ? 'active' : ''}`}
            onClick={() => setTab('berries')}
            title="Fazenda de Berries"
          >
            <Sprout className="icon-xs" style={tab === 'berries' ? undefined : { color: '#4ADE80' }} />
            <span>Berries</span>
          </button>
          <button
            className={`switch-seg-btn ${tab === 'daycare' ? 'active' : ''}`}
            onClick={() => setTab('daycare')}
            title={readyEggsCount > 0 ? `${readyEggsCount} ovo(s) na incubadora` : 'Incubadora de Ovos'}
          >
            <Egg className="icon-xs" style={tab === 'daycare' ? undefined : { color: '#FACC15' }} />
            <span>Ovos</span>
            {readyEggsCount > 0 && (
              <span className="tab-notif-dot" aria-label={`${readyEggsCount} ovos`} />
            )}
          </button>
          <button
            className={`switch-seg-btn ${tab === 'quests' ? 'active' : ''}`}
            onClick={() => setTab('quests')}
            title={readyQuestsCount > 0 ? `${readyQuestsCount} missão(ões) ativa(s)` : 'Missões'}
          >
            <ScrollText className="icon-xs" style={tab === 'quests' ? undefined : { color: '#F472B6' }} />
            <span>Missões</span>
            {readyQuestsCount > 0 && (
              <span className="tab-notif-dot" aria-label={`${readyQuestsCount} missões`} />
            )}
          </button>
          <button
            className={`switch-seg-btn ${tab === 'research' ? 'active' : ''}`}
            onClick={() => setTab('research')}
          >
            <FlaskConical className="icon-xs" style={tab === 'research' ? undefined : { color: '#A78BFA' }} />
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

            {/* Switch / Legends: Z-A 3x2 Vertical Party Cards */}
            <div className="za-party-grid-3x2">
              {Array.from({ length: combat.maxSquadSlots }).map((_, idx) => {
                const pid = state.squad[idx];
                if (!pid) {
                  return (
                    <button
                      key={`empty-${idx}`}
                      type="button"
                      className="za-party-card empty"
                      onClick={onOpenPokedex}
                      title="Abrir Pokédex para equipar um Pokémon capturado"
                    >
                      <Plus className="icon-sm" />
                      <span>Slot {idx + 1}</span>
                      <small>Equipar</small>
                    </button>
                  );
                }
                const info = getPokemonById(pid);
                const primaryColor = TYPE_COLORS[info.types[0]];
                const isPartner = pid === partnerId;
                const sLvl = isPartner ? state.starterLevel : (state.squadLevels[pid] || 1);
                const sXp = isPartner ? state.starterXp : (state.squadXp?.[pid] || 0);
                const sXpNeed = getSquadXpForNextLevel(sLvl);
                const sXpPct = Math.min(100, Math.round((sXp / sXpNeed) * 100));
                const shiny = (state.shinySpecies[pid] || 0) > 0;
                const pwr = getSquadMemberPower(
                  pid,
                  sLvl,
                  state.evolvedSquadIds || [],
                  state.equippedHeldItems,
                  shiny
                );
                const heldId = state.equippedHeldItems?.[pid] || null;
                const isParalyzed = paralyzedSlotIndex === idx;

                return (
                  <div
                    key={pid}
                    className={`za-party-card filled ${isPartner ? 'selected' : ''} ${isParalyzed ? 'paralyzed' : ''}`}
                    style={{ '--slot-accent': primaryColor } as React.CSSProperties}
                  >
                    <div className="za-card-top">
                      <span className="za-card-lv font-pixel">Lv.{sLvl}</span>
                      <button
                        type="button"
                        className={heldId ? 'za-held-pill za-held-btn' : 'za-held-empty-pill za-held-btn font-mono'}
                        onClick={() => setPickingItemFor(pid)}
                        title={
                          heldId
                            ? `${HELD_ITEMS.find((h) => h.id === heldId)?.name} — clique para trocar o item`
                            : `Equipar um item em ${info.name}`
                        }
                        aria-label={
                          heldId
                            ? `Trocar item de ${info.name}`
                            : `Equipar item em ${info.name}`
                        }
                      >
                        {heldId ? (
                          <ItemSprite itemSlug={heldId} alt={heldId} size={14} />
                        ) : (
                          '+ Item'
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      className="za-card-main"
                      onClick={() => onOpenSummary(pid)}
                      title={`${info.name} Lv.${sLvl} — ⚡ ${formatNumber(pwr)} DPS (Clique para Resumo)`}
                      aria-label={`Abrir resumo de ${info.name}`}
                    >
                      <span
                        className="za-card-sprite"
                        style={{
                          background: `radial-gradient(circle, ${primaryColor}33 0%, transparent 72%)`,
                        }}
                      >
                        <PokemonSprite
                          pokemonId={pid}
                          name={info.name}
                          shiny={shiny}
                          animated={true}
                          size={32}
                        />
                      </span>

                      <span className="za-card-footer">
                        <span className="za-card-name font-display">{info.name}</span>
                        <span className="za-card-dps-line font-mono">
                          {isParalyzed ? '⚡ PRZ' : `⚡ ${formatNumber(pwr)}/s`}
                        </span>
                        <span className="za-card-inspect-hint">Inspecionar</span>
                      </span>

                      <span className="za-card-xp-footer" title={`XP ${sXp}/${sXpNeed}`}>
                        <span className="za-card-xp-track">
                          <span
                            className="za-card-xp-fill"
                            style={{ width: `${sXpPct}%`, backgroundColor: primaryColor }}
                          />
                        </span>
                        <span className="za-card-xp-label font-mono">
                          XP {formatNumber(sXp)}/{formatNumber(sXpNeed)}
                        </span>
                      </span>
                    </button>
                  </div>
                );
              })}

              {/* Locked Squad Slots inside 3x2 grid (Unlockable with Pokédollars: 3rd=100K, 4th=1M, 5th=50M, 6th=1B) */}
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
                    className={`za-party-card locked ${isNext && state.money >= slotCost ? 'can-afford' : ''}`}
                    onClick={() => isNext && onUnlockSquadSlot(slotNum)}
                    title={
                      isNext
                        ? `Desbloquear ${slotNum}º Slot por ₽${formatNumber(slotCost)}`
                        : `Slot ${slotNum} bloqueado`
                    }
                  >
                    <Lock className="icon-xs" />
                    <span>Slot {slotNum}</span>
                    <small className="font-mono">₽{formatNumber(slotCost)}</small>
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
              <h3 className="subsection-title">Pokédex ({capturedIds.length}/386)</h3>
              <span className="shiny-bonus-pill font-mono">
                {((capturedIds.length / 386) * 100).toFixed(1)}% • ✨ +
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

        {/* Berry Farm Tab (Cookie Clicker Garden Style) */}
        {tab === 'berries' && (
          <div className="team-subsection">
            {(() => {
              const auras = getBerryAuras(state, nowMs);
              const seedIds = Object.keys(BERRIES) as BerryId[];
              const activeSeedDef = BERRIES[selectedSeed];
              return (
                <>
                  <div className="subsection-header">
                    <h3 className="subsection-title">🌱 Fazenda de Berries</h3>
                    <span className="font-mono qp-badge">{auras.matureCount}/6 Maduras</span>
                  </div>
                  <p className="empty-text">
                    Berries maduras no canteiro dão <strong>auras passivas</strong>! Colha para
                    multiplicar sementes e buscar mutações raras.
                  </p>

                  {/* 6-Plot 3x2 Garden */}
                  <div className="berry-garden-grid">
                    {(state.berryPlots || []).map((plot) => {
                      if (!plot.berryId) {
                        const haveSeeds = (state.berrySeeds?.[selectedSeed] || 0) > 0;
                        return (
                          <button
                            key={plot.plotIndex}
                            type="button"
                            className={`berry-plot empty ${haveSeeds ? 'can-plant' : ''}`}
                            disabled={!haveSeeds}
                            onClick={() => onPlantBerry(plot.plotIndex, selectedSeed)}
                            title={
                              haveSeeds
                                ? `Plantar ${activeSeedDef.name}`
                                : `Compre sementes de ${activeSeedDef.name} abaixo`
                            }
                          >
                            <Sprout className="icon-xs" style={{ color: '#4ADE80' }} />
                            <span>Lote {plot.plotIndex + 1}</span>
                            <small>{haveSeeds ? `Plantar ${activeSeedDef.name.split(' ')[0]}` : 'Sem semente'}</small>
                          </button>
                        );
                      }
                      const def = BERRIES[plot.berryId];
                      const elapsed = Math.max(0, (nowMs - plot.plantedAt) / 1000);
                      const pct = Math.min(100, Math.round((elapsed / plot.growSeconds) * 100));
                      const ripe = pct >= 100;
                      const stageEmoji = ripe ? '🍓' : pct >= 60 ? '🌼' : pct >= 25 ? '🌿' : '🌱';
                      const secsLeft = Math.max(0, Math.ceil(plot.growSeconds - elapsed));

                      return (
                        <button
                          key={plot.plotIndex}
                          type="button"
                          className={`berry-plot planted ${ripe ? 'ripe' : ''}`}
                          style={{ borderColor: ripe ? def.color : undefined }}
                          onClick={() => ripe && onHarvestBerry(plot.plotIndex)}
                          title={
                            ripe
                              ? `${def.name} Madura (${def.auraLabel}) — Clique para colher!`
                              : `${def.name} crescendo (${secsLeft}s restantes)`
                          }
                        >
                          {ripe ? (
                            <ItemSprite itemSlug={def.itemSlug} fallbackEmoji="🍓" alt={def.name} size={28} />
                          ) : (
                            <span style={{ fontSize: '1.15rem' }}>{stageEmoji}</span>
                          )}
                          <strong style={{ color: ripe ? def.color : '#E2E8F0' }}>
                            {def.name.replace(' Berry', '')}
                          </strong>
                          <small className="font-mono">
                            {ripe ? `${def.auraLabel} • Colher` : `${secsLeft}s`}
                          </small>
                        </button>
                      );
                    })}
                  </div>

                  {/* Seed Selector & Shop */}
                  <div className="berry-seed-shop">
                    {seedIds.map((bid) => {
                      const def = BERRIES[bid];
                      const count = state.berrySeeds?.[bid] || 0;
                      return (
                        <div
                          key={bid}
                          className={`nb-card-sm berry-seed-row ${selectedSeed === bid ? 'selected' : ''}`}
                        >
                          <button
                            type="button"
                            className="berry-seed-select"
                            onClick={() => setSelectedSeed(bid)}
                          >
                            <ItemSprite itemSlug={def.itemSlug} fallbackEmoji="🍓" alt={def.name} size={20} />
                            <div>
                              <strong>{def.name} ({count})</strong>
                              <small>{def.auraLabel} • {Math.round(def.growSeconds / 60)}m</small>
                            </div>
                          </button>
                          <button
                            type="button"
                            className="nb-btn btn-mini nb-btn-primary"
                            disabled={state.money < def.seedCost}
                            onClick={() => onBuyBerrySeed(bid)}
                          >
                            ₽{formatNumber(def.seedCost)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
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

        {/* 4th Tab: Expedições Poké Pelago + Laboratório de Pesquisa */}
        {tab === 'research' && (
          <div className="team-subsection">
            {/* Poké Pelago Expeditions (Available early with >= 3 Pokédex species!) */}
            <div className="subsection-header">
              <h3 className="subsection-title">
                <Compass className="icon-xs inline" /> Expedições ({(state.activeExpeditions || []).length}/3)
              </h3>
            </div>
            {(() => {
              const busyIds = new Set((state.activeExpeditions || []).map((e) => e.pokemonId));
              const idlePokemon = KANTO_POKEDEX.filter(
                (p) =>
                  (state.capturedSpecies[p.id] || 0) > 0 &&
                  !state.squad.includes(p.id) &&
                  state.activePartnerId !== p.id &&
                  !busyIds.has(p.id)
              );
              const uniqueCaughtCount = Object.keys(state.capturedSpecies).filter(
                (k) => state.capturedSpecies[Number(k)] > 0
              ).length;

              return (
                <div className="expedition-box">
                  {(state.activeExpeditions || []).map((exp) => {
                    const m = EXPEDITION_MISSIONS.find((x) => x.id === exp.missionId);
                    const p = getPokemonById(exp.pokemonId);
                    const done = nowMs >= exp.endsAt;
                    const secsLeft = Math.max(0, Math.ceil((exp.endsAt - nowMs) / 1000));
                    return (
                      <div key={exp.uid} className="nb-card-sm expedition-active-row">
                        <PokemonSprite pokemonId={p.id} name={p.name} size={28} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong>{m?.name || 'Expedição'}</strong>
                          <small className="font-mono">
                            {p.name} • {done ? 'Concluída!' : `${secsLeft}s`}
                          </small>
                        </div>
                        {done && (
                          <button
                            type="button"
                            className="nb-btn btn-mini btn-emerald-unlock"
                            onClick={() => onClaimExpedition(exp.uid)}
                          >
                            Resgatar!
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {(state.activeExpeditions || []).length < 3 && (
                    <div className="expedition-missions-list">
                      {EXPEDITION_MISSIONS.map((mission) => {
                        const unlocked = uniqueCaughtCount >= mission.minPokedex;
                        const helperPoke = idlePokemon[0];
                        return (
                          <div key={mission.id} className="nb-card-sm expedition-mission-card">
                            <div className="quest-top">
                              <strong>{mission.icon} {mission.name}</strong>
                              <span className="font-mono level-tag">
                                {Math.round(mission.durationSeconds / 60)}m
                              </span>
                            </div>
                            <p className="shop-item-desc">{mission.rewardText}</p>
                            <button
                              type="button"
                              className="nb-btn btn-mini nb-btn-primary"
                              disabled={!unlocked || !helperPoke}
                              onClick={() => helperPoke && onStartExpedition(mission.id, helperPoke.id)}
                            >
                              {!unlocked
                                ? `Requer ${mission.minPokedex} Pokédex`
                                : !helperPoke
                                ? 'Sem Pokémon ocioso'
                                : `Enviar ${helperPoke.name}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="subsection-header" style={{ marginTop: 10 }}>
              <h3 className="subsection-title">🔬 Lab do Prof. Carvalho</h3>
            </div>
            {state.totalRebirths < 1 ? (
              <div className="nb-card-sm feature-lock-card">
                <Lock className="icon-sm" style={{ color: '#A855F7' }} />
                <strong>Pesquisas Avançadas Bloqueadas</strong>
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
});
