import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Map,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import { TYPE_COLORS, getPokemonById } from '../data/kantoPokedex';
import { GYM_FIELD_EFFECTS } from '../data/systemsData';
import { useNow } from '../hooks/useNow';
import type {
  ActiveBuff,
  ActiveSkillCooldowns,
  AttackProjectile,
  CombatLogEntry,
  FloatingDamage,
  GameState,
  HitParticle,
  PokemonType,
  RouteData,
  RouteSpawnEntry,
  SkyEvent,
} from '../types/game';
import { type ComputedCombatStats, formatNumber, getBallContextBonus } from '../utils/gameMath';
import { BattleCanvas } from './BattleCanvas';
import { ItemSprite } from './ItemSprite';
import { PokeballIcon, type PokeballVariant } from './PokeballIcon';
import { PokemonSprite } from './PokemonSprite';

export interface CaptureAnimState {
  variant: PokeballVariant;
  caught: boolean;
  isShiny: boolean;
  name: string;
}

export interface EvolutionCelebration {
  fromName: string;
  toName: string;
  toId: number;
}

interface BattleArenaProps {
  state: GameState;
  combat: ComputedCombatStats;
  currentRoute: RouteData;
  spawnEntry: RouteSpawnEntry;
  enemyHp: number;
  isShiny: boolean;
  isHit: boolean;
  screenShake: boolean;
  partnerId: number;
  partnerTypes: PokemonType[];
  isSuperEffective: boolean;
  comboMult: number;
  catchChainCount?: number;
  captureAnim: CaptureAnimState | null;
  evolutionCelebration: EvolutionCelebration | null;
  pendingGymPreBattle: RouteData | null;
  routeRewardFactor: number;
  gymIntroBanner: string | null;
  gymTimer: number | null;
  gymStageIndex: number;
  floatingDamages: FloatingDamage[];
  particles: HitParticle[];
  projectiles: AttackProjectile[];
  skyEvent: SkyEvent | null;
  activeBuffs: ActiveBuff[];
  activeSkills: ActiveSkillCooldowns;
  captureBanner: { text: string; isShiny: boolean } | null;
  combatLogs: CombatLogEntry[];
  feverPct: number;
  feverActiveUntil: number;
  mysteryGiftReady: boolean;
  spawnKey: number;
  dpsPulseTick: number;
  onAttackClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSelectRoute: (index: number) => void;
  onOpenMap: () => void;
  onClaimMysteryGift: () => void;
  onStartGymBattle: () => void;
  onCancelGymPreBattle: () => void;
  onToggleAutoAdvance: () => void;
  onClickSkyEvent: () => void;
  onTriggerXAttack: () => void;
  onTriggerTacticalBall: () => void;
  onTriggerPayDay: () => void;
}

export const BattleArena: React.FC<BattleArenaProps> = React.memo(({
  state,
  combat,
  currentRoute,
  spawnEntry,
  enemyHp,
  isShiny,
  isHit,
  screenShake,
  partnerId,
  partnerTypes,
  isSuperEffective,
  comboMult,
  catchChainCount = 0,
  captureAnim,
  evolutionCelebration,
  pendingGymPreBattle,
  routeRewardFactor,
  gymIntroBanner,
  gymTimer,
  gymStageIndex,
  floatingDamages,
  particles,
  projectiles,
  skyEvent,
  activeBuffs,
  activeSkills,
  captureBanner,
  combatLogs,
  feverPct,
  feverActiveUntil,
  mysteryGiftReady,
  spawnKey,
  dpsPulseTick,
  onAttackClick,
  onSelectRoute,
  onOpenMap,
  onClaimMysteryGift,
  onStartGymBattle,
  onCancelGymPreBattle,
  onToggleAutoAdvance,
  onClickSkyEvent,
  onTriggerXAttack,
  onTriggerTacticalBall,
  onTriggerPayDay,
}) => {
  const enemyInfo = getPokemonById(spawnEntry.pokemonId);
  const partnerInfo = getPokemonById(partnerId);
  const partnerShiny = (state.shinySpecies[partnerId] || 0) > 0;
  const alreadyCaught = (state.capturedSpecies[spawnEntry.pokemonId] || 0) > 0;
  const hpPercent = Math.max(0, Math.min(100, (enemyHp / Math.max(1, spawnEntry.hp)) * 100));
  const killsHere = state.routeKills[currentRoute.id] || 0;
  const reqKills = currentRoute.requiredKillsToUnlockNext;

  const now = useNow();
  const xAttackActive = activeSkills.xAttackUntil > now;
  const xAttackCd = Math.max(0, Math.ceil((activeSkills.xAttackCdUntil - now) / 1000));
  const tacticalBallCd = Math.max(
    0,
    Math.ceil((activeSkills.tacticalBallCdUntil - now) / 1000)
  );
  const payDayActive = activeSkills.payDayUntil > now;
  const payDayCd = Math.max(0, Math.ceil((activeSkills.payDayCdUntil - now) / 1000));

  const ballBonus = getBallContextBonus(
    state.equippedPokeball,
    enemyInfo,
    currentRoute.theme,
    state.capturedSpecies,
    state.settings.timeOfDay
  );

  const effectiveCatchRate = Math.min(
    0.98,
    enemyInfo.baseCatchRate +
      combat.catchBonus +
      ballBonus.extraCatch +
      (activeSkills.tacticalBallArmed ? 0.4 : 0)
  );
  const liveBuffs = activeBuffs.filter((b) => b.expiresAt > now);
  const nextRoute = KANTO_ROUTES[state.currentRouteIndex + 1];
  const nextRouteUnlocked = state.unlockedRouteIndex > state.currentRouteIndex;

  const dotsTotal = 10;
  const filledDots = Math.min(
    dotsTotal,
    Math.floor((Math.min(killsHere, reqKills) / Math.max(1, reqKills)) * dotsTotal)
  );

  // Single fixed-height status text so the arena never shifts height
  const statusText = captureBanner
    ? `${captureBanner.isShiny ? '✨ SHINY! ' : '● '}${captureBanner.text}`
    : combatLogs[0]
    ? combatLogs[0].text
    : 'Clique no oponente ou pressione Espaço para atacar!';

  const feverOn = feverActiveUntil > now;
  const feverSecs = Math.max(0, Math.ceil((feverActiveUntil - now) / 1000));

  const platformClass = `gba-disc-platform theme-${currentRoute.theme}`;

  return (
    <section
      className="panel-column arena-column-locked"
      style={{ '--route-accent': currentRoute.accentColor } as React.CSSProperties}
    >
      {/* Compact Route Bar (no vertical bloat) */}
      <div className="nb-card panel-card route-nav-compact">
        <div className="route-nav-top">
          <button
            className="nb-btn btn-icon-sm"
            disabled={state.currentRouteIndex <= 0}
            onClick={() => onSelectRoute(state.currentRouteIndex - 1)}
            title="Área Anterior (←)"
          >
            <ChevronLeft className="icon-sm" />
          </button>

          <div className="route-title-wrap">
            <div className="route-title-line">
              <span
                className="route-dot"
                style={{ backgroundColor: currentRoute.accentColor }}
              />
              <h2 className="font-display route-name">{currentRoute.name}</h2>
              {currentRoute.isGym && (
                <span className="gym-tag">
                  {currentRoute.isEliteFour ? 'LIGA' : 'GINÁSIO'}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`nb-btn btn-mini ${nextRouteUnlocked ? 'challenge-pulse' : ''}`}
              onClick={onOpenMap}
              title="Abrir Mapa de Kanto"
            >
              <Map className="icon-xs" />
              <span>Mapa</span>
            </button>
            <button
              className={`nb-btn btn-icon-sm ${
                nextRouteUnlocked ? 'challenge-pulse nb-btn-primary' : ''
              }`}
              disabled={
                state.currentRouteIndex >= KANTO_ROUTES.length - 1 ||
                state.currentRouteIndex >= state.unlockedRouteIndex
              }
              onClick={() => onSelectRoute(state.currentRouteIndex + 1)}
              title="Próxima Área (→)"
            >
              <ChevronRight className="icon-sm" />
            </button>
          </div>
        </div>

        {/* Always-present fixed-height progress & mode row */}
        <div className="route-dots-row">
          {!currentRoute.isGym && state.currentRouteIndex < KANTO_ROUTES.length - 1 ? (
            <div className="route-dots-track">
              {Array.from({ length: dotsTotal }).map((_, i) => (
                <span
                  key={i}
                  className={`route-progress-dot ${i < filledDots ? 'filled' : ''}`}
                />
              ))}
              <span className="font-pixel route-dots-count">
                {Math.min(killsHere, reqKills)}/{reqKills}
              </span>
            </div>
          ) : (
            <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {currentRoute.subtitle}
            </span>
          )}

          <div className="route-mode-actions">
            <button
              type="button"
              className={`nb-btn btn-mini ${
                state.settings.autoAdvanceRoute ? 'nb-btn-primary' : ''
              }`}
              onClick={onToggleAutoAdvance}
            >
              {state.settings.autoAdvanceRoute ? '▶ Auto' : '🌾 Farm'}
            </button>

            {nextRouteUnlocked && nextRoute && (
              <button
                type="button"
                className={`nb-btn btn-mini challenge-pulse ${
                  nextRoute.isGym ? 'nb-btn-red' : 'nb-btn-primary'
                }`}
                onClick={() => onSelectRoute(state.currentRouteIndex + 1)}
              >
                {nextRoute.isGym
                  ? `⚔️ ${nextRoute.gymLeader}`
                  : 'Avançar →'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Battle Stage (flex: 1 fills remaining height cleanly) */}
      <div className={`nb-card battle-stage-card battle-stage-flex ${screenShake ? 'screen-shake' : ''}`}>
        {currentRoute.isGym && gymTimer !== null && (
          <div className="gym-banner">
            <div className="gym-banner-info">
              <Trophy className="icon-sm" />
              <span className="font-display">
                {currentRoute.gymLeader} • {gymStageIndex + 1}/{currentRoute.spawns.length}
              </span>
            </div>
            <div className={`gym-timer font-pixel ${gymTimer <= 8 ? 'urgent' : ''}`}>
              <Timer className="icon-xs" />
              <span>{gymTimer.toFixed(1)}s</span>
            </div>
          </div>
        )}

        {/* GBA Pixel Art Dual-Platform Arena */}
        <div className="arena-viewport arena-viewport-flex">
          <BattleCanvas
            theme={currentRoute.theme}
            gymType={currentRoute.gymType}
            timeOfDay={state.settings.timeOfDay || 'auto'}
          />

          {/* Winged Golden Bonus Capsule (Poké-Boost Orb) */}
          {skyEvent && (
            <button
              type="button"
              onClick={onClickSkyEvent}
              className="golden-orb-btn"
              style={{ top: `${skyEvent.yPct}%` }}
              title="Cápsula Dourada de Kanto! Clique rápido para ativar um bônus!"
            >
              <span className="orb-trail" aria-hidden="true" />
              <svg viewBox="0 0 56 40" width="56" height="40" className="gs-ball-svg" aria-hidden="true">
                <defs>
                  <linearGradient id="wingGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FEF9C3" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                  <radialGradient id="ballGlow" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#FEF08A" />
                    <stop offset="55%" stopColor="#FACC15" />
                    <stop offset="100%" stopColor="#CA8A04" />
                  </radialGradient>
                </defs>
                {/* Winged Aura */}
                <path d="M4 17 Q10 8 18 15 L16 21 Q9 22 4 17 Z" fill="url(#wingGold)" stroke="#78350F" strokeWidth="1.3" />
                <path d="M52 17 Q46 8 38 15 L40 21 Q47 22 52 17 Z" fill="url(#wingGold)" stroke="#78350F" strokeWidth="1.3" />
                {/* Ultra/GS Golden Capsule */}
                <circle cx="28" cy="20" r="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
                <path d="M15 20 A13 13 0 0 1 41 20 Z" fill="url(#ballGlow)" stroke="#0F172A" strokeWidth="2" />
                <rect x="15" y="18.2" width="26" height="3.6" fill="#0F172A" />
                <circle cx="28" cy="20" r="4.4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                <circle cx="28" cy="20" r="1.9" fill="#EF4444" />
                {/* Sparkles */}
                <path d="M28 2 L29.5 5.5 L33 7 L29.5 8.5 L28 12 L26.5 8.5 L23 7 L26.5 5.5 Z" fill="#FEF08A" />
              </svg>
            </button>
          )}

          {evolutionCelebration && (
            <div className="evo-celebration-overlay">
              <div className="evo-flash-sprite">
                <PokemonSprite
                  pokemonId={evolutionCelebration.toId}
                  name={evolutionCelebration.toName}
                  size={104}
                />
              </div>
              <strong className="font-display">
                Parabéns! Seu {evolutionCelebration.fromName} evoluiu para{' '}
                {evolutionCelebration.toName}!
              </strong>
            </div>
          )}

          {pendingGymPreBattle && (
            <div className="gym-prebattle-overlay">
              <div className="nb-card-sm gym-prebattle-card">
                <h3 className="font-display" style={{ margin: '0 0 6px' }}>
                  {pendingGymPreBattle.badgeIcon} {pendingGymPreBattle.name} —{' '}
                  {pendingGymPreBattle.gymLeader}
                </h3>
                <div className="gym-pre-team">
                  {pendingGymPreBattle.spawns.map((sp, i) => (
                    <div key={`${sp.pokemonId}-${i}`} className="gym-pre-poke">
                      <PokemonSprite
                        pokemonId={sp.pokemonId}
                        name={getPokemonById(sp.pokemonId).name}
                        size={44}
                      />
                      <span className="font-mono" style={{ fontSize: '0.68rem' }}>
                        {getPokemonById(sp.pokemonId).name} Lv.{sp.levelLabel}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="gym-pre-stats font-mono">
                  <span>
                    HP Total:{' '}
                    <strong>
                      {formatNumber(
                        pendingGymPreBattle.spawns.reduce((a, b) => a + b.hp, 0)
                      )}
                    </strong>
                  </span>
                  <span>
                    Matchup:{' '}
                    {pendingGymPreBattle.gymType &&
                    partnerTypes.some((pt) => pt === pendingGymPreBattle.gymType) ? (
                      <span>⚖️ Neutro</span>
                    ) : isSuperEffective ? (
                      <span style={{ color: '#22C55E' }}>⚡ Vantagem!</span>
                    ) : (
                      <span>⚖️ Neutro</span>
                    )}
                  </span>
                </div>
                <div className="gym-pre-actions">
                  <button className="nb-btn" onClick={onCancelGymPreBattle}>
                    Voltar
                  </button>
                  <button className="nb-btn nb-btn-red" onClick={onStartGymBattle}>
                    ⚔️ Iniciar Batalha!
                  </button>
                </div>
              </div>
            </div>
          )}

          {gymIntroBanner && (
            <div className="gym-intro-overlay font-pixel">{gymIntroBanner}</div>
          )}

          <div className="arena-overlay">
            {/* Top Row: GBA Status Box + Combo/Buffs */}
            <div className="enemy-header">
              <div className="gba-status-box">
                <div className="gba-status-top">
                  <div className="gba-name-group">
                    {alreadyCaught && <PokeballIcon variant="poke" size={14} />}
                    <span className="font-display gba-enemy-name">
                      {enemyInfo.name}
                    </span>
                    <span
                      className="ds-gender-icon"
                      style={{ color: enemyInfo.id % 2 === 0 ? '#60A5FA' : '#F472B6' }}
                      aria-hidden="true"
                    >
                      {enemyInfo.id % 2 === 0 ? '♂' : '♀'}
                    </span>
                    {isShiny && (
                      <span className="shiny-tag font-display">
                        <Sparkles className="icon-xs" /> ✨
                      </span>
                    )}
                  </div>
                  <span className="font-pixel gba-lv">
                    Lv.{spawnEntry.levelLabel || currentRoute.order * 3 + 2}
                  </span>
                </div>

                {currentRoute.isGym && GYM_FIELD_EFFECTS[currentRoute.id] && (
                  <div
                    className="gym-field-banner font-mono"
                    style={{ borderColor: GYM_FIELD_EFFECTS[currentRoute.id].color }}
                    title={GYM_FIELD_EFFECTS[currentRoute.id].description}
                  >
                    <span>{GYM_FIELD_EFFECTS[currentRoute.id].icon}</span>
                    <strong>{GYM_FIELD_EFFECTS[currentRoute.id].name}</strong>
                  </div>
                )}

                <div className="gba-hp-row">
                  <span className="gba-hp-label font-mono">HP</span>
                  <div className="gba-hp-track">
                    <div
                      className="gba-hp-fill"
                      style={{
                        width: `${hpPercent}%`,
                        backgroundColor:
                          hpPercent > 50
                            ? '#22C55E'
                            : hpPercent > 20
                            ? '#FACC15'
                            : '#EF4444',
                      }}
                    />
                  </div>
                </div>

                <div className="gba-status-bottom">
                  <div className="enemy-types-row">
                    {enemyInfo.types.map((t) => (
                      <span
                        key={t}
                        className="enemy-type-chip"
                        style={{ backgroundColor: TYPE_COLORS[t], color: '#fff' }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <span className="font-pixel gba-hp-nums">
                    {formatNumber(Math.max(0, Math.ceil(enemyHp)))}/
                    {formatNumber(spawnEntry.hp)}
                    {!currentRoute.isGym && (
                      <span className="gba-inline-catch">
                        {' '}• {state.masterBallCharges > 0 ? 'Master 100%' : `${Math.round(effectiveCatchRate * 100)}%`}
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="enemy-right-chips">
                <div
                  className={`combo-badge font-pixel ${
                    comboMult >= 3 ? 'blazing' : comboMult > 1 ? 'active' : ''
                  }`}
                >
                  <Flame className="icon-xs" />
                  <span>{comboMult.toFixed(1)}x</span>
                </div>
                {isSuperEffective && (
                  <span className="super-eff-chip font-display">
                    ⚡ Super Efetivo
                  </span>
                )}
                {!currentRoute.isGym && catchChainCount >= 2 && (
                  <span className="chain-chip font-mono" title="Sequência de captura da mesma espécie (+10% ₽/stack e +Shiny)">
                    🎯 Chain x{catchChainCount}
                  </span>
                )}
                {liveBuffs.map((b) => {
                  const secLeft = Math.max(1, Math.ceil((b.expiresAt - now) / 1000));
                  const cleanLabel = b.label
                    .replace(/\s*\([^)]*\)/g, '')
                    .replace(/^[^\wA-Za-zÀ-ÿ]+\s*/u, '');
                  const isShinyBuff = b.type === 'crit' || b.label.toLowerCase().includes('shiny');
                  const buffKind =
                    b.type === 'money'
                      ? 'buff-money'
                      : isShinyBuff
                      ? 'buff-shiny'
                      : 'buff-frenzy';
                  const pctLeft = Math.min(100, Math.max(8, (secLeft / 15) * 100));
                  return (
                    <div key={b.id} className={`arena-buff-chip ${buffKind} font-mono`}>
                      <span className="buff-emblem" aria-hidden="true">
                        {b.type === 'money' ? '₽' : isShinyBuff ? '✦' : '⚔'}
                      </span>
                      <span className="buff-label-text">{cleanLabel}</span>
                      <span className="buff-sec-pill">{secLeft}s</span>
                      <span className="buff-timer-bar" style={{ width: `${pctLeft}%` }} />
                    </div>
                  );
                })}
              </div>
            </div>

            {projectiles.map((proj) => (
              <div
                key={proj.id}
                className="team-projectile"
                style={{
                  left: `${proj.startX}%`,
                  top: `${proj.startY}%`,
                  backgroundColor: TYPE_COLORS[proj.type],
                }}
              />
            ))}

            {/* Partner Standing on GBA Player Platform (bottom-left, official Back Sprite - larger foreground, no redundant HP bar) */}
            <div className="gba-player-partner" aria-hidden="true">
              <div className={`${platformClass} platform-lg`} />
              <PokemonSprite
                pokemonId={partnerInfo.id}
                name={partnerInfo.name}
                shiny={partnerShiny}
                back={true}
                animated={true}
                size={146}
                className="partner-arena-sprite"
              />
            </div>

            {/* Enemy Sprite on GBA Enemy Platform (center-right - smaller background) */}
            {captureAnim ? (
              <div className="capture-anim-stage gba-enemy-slot">
                <div className={`${platformClass} platform-sm`} />
                <div className={`capture-ball-wobble ${captureAnim.caught ? 'caught' : 'escaped'}`}>
                  <PokeballIcon variant={captureAnim.variant} size={46} />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onAttackClick}
                className={`enemy-click-target gba-enemy-slot ${
                  isShiny ? 'shiny-aura' : ''
                }`}
                aria-label={`Atacar ${enemyInfo.name}`}
              >
                <div className={`${platformClass} platform-sm`} />
                <span key={spawnKey} className="spawn-puff" />
                <PokemonSprite
                  pokemonId={enemyInfo.id}
                  name={enemyInfo.name}
                  shiny={isShiny}
                  animated={true}
                  size={96}
                  className={`enemy-sprite ${isHit ? 'animate-enemy-hit' : ''}`}
                />
              </button>
            )}

            {state.settings.showFloatingDamage &&
              floatingDamages.map((fd) => (
                <div
                  key={fd.id}
                  className={`floating-dmg font-pixel animate-float-damage ${
                    fd.isCrit ? 'crit' : ''
                  } ${fd.isSuperEffective ? 'super-eff' : ''}`}
                  style={{ left: `${fd.x}%`, top: `${fd.y}%` }}
                >
                  {fd.isCrit
                    ? `CRÍTICO! -${formatNumber(fd.amount)}`
                    : fd.isSuperEffective
                    ? `SUPER! -${formatNumber(fd.amount)}`
                    : `-${formatNumber(fd.amount)}`}
                </div>
              ))}

            {particles.map((pt) => (
              <span
                key={pt.id}
                className="hit-particle animate-particle"
                style={
                  {
                    left: `${pt.x}%`,
                    top: `${pt.y}%`,
                    backgroundColor: pt.color,
                    '--tx': `${pt.tx}px`,
                    '--ty': `${pt.ty}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>

        {/* Fixed-Height Footer: Classic 4-Button Nintendo DS / Switch Battle Command Deck */}
        <div className="arena-footer">
          <div className="ds-command-deck">
            <button
              type="button"
              className={`ds-cmd-btn ds-cmd-fight ${xAttackActive ? 'skill-active' : ''}`}
              disabled={xAttackCd > 0}
              onClick={onTriggerXAttack}
            >
              {xAttackCd > 0 && (
                <span
                  className="ds-cmd-cd-fill"
                  style={{ width: `${Math.min(100, (xAttackCd / 45) * 100)}%` }}
                />
              )}
              <kbd className="skill-keycap font-mono">1</kbd>
              <ItemSprite itemSlug="x-attack" alt="X-Attack" size={20} />
              <div className="ds-cmd-text">
                <strong>X-ATTACK</strong>
                <span>
                  {xAttackActive
                    ? '2x Dano ON!'
                    : xAttackCd > 0
                    ? `CD ${xAttackCd}s`
                    : '2x Dano'}
                </span>
              </div>
            </button>

            <button
              type="button"
              className={`ds-cmd-btn ds-cmd-bag ${
                activeSkills.tacticalBallArmed ? 'skill-active' : ''
              }`}
              disabled={tacticalBallCd > 0 || activeSkills.tacticalBallArmed}
              onClick={onTriggerTacticalBall}
            >
              {tacticalBallCd > 0 && (
                <span
                  className="ds-cmd-cd-fill"
                  style={{ width: `${Math.min(100, (tacticalBallCd / 60) * 100)}%` }}
                />
              )}
              <kbd className="skill-keycap font-mono">2</kbd>
              <PokeballIcon variant="ultra" size={19} />
              <div className="ds-cmd-text">
                <strong>ULTRA TÁTICA</strong>
                <span>
                  {activeSkills.tacticalBallArmed
                    ? 'Armada!'
                    : tacticalBallCd > 0
                    ? `CD ${tacticalBallCd}s`
                    : '+Captura'}
                </span>
              </div>
            </button>

            <button
              type="button"
              className={`ds-cmd-btn ds-cmd-team ${payDayActive ? 'skill-active' : ''}`}
              disabled={payDayCd > 0}
              onClick={onTriggerPayDay}
            >
              {payDayCd > 0 && (
                <span
                  className="ds-cmd-cd-fill"
                  style={{ width: `${Math.min(100, (payDayCd / 75) * 100)}%` }}
                />
              )}
              <kbd className="skill-keycap font-mono">3</kbd>
              <ItemSprite itemSlug="amulet-coin" alt="Pay Day" size={20} />
              <div className="ds-cmd-text">
                <strong>PAY DAY</strong>
                <span>
                  {payDayActive
                    ? '3x ₽ ON!'
                    : payDayCd > 0
                    ? `CD ${payDayCd}s`
                    : '3x Pokédollars'}
                </span>
              </div>
            </button>

            <button
              type="button"
              className="ds-cmd-btn ds-cmd-run"
              onClick={() => {
                if (nextRouteUnlocked && nextRoute) {
                  onSelectRoute(state.currentRouteIndex + 1);
                } else {
                  onToggleAutoAdvance();
                }
              }}
            >
              <Map className="icon-sm" />
              <div className="ds-cmd-text">
                <strong>{nextRouteUnlocked ? 'AVANÇAR' : 'MODO ROTA'}</strong>
                <span>
                  {nextRouteUnlocked && nextRoute
                    ? nextRoute.isGym
                      ? `Ginásio ${nextRoute.gymLeader}`
                      : nextRoute.shortLabel
                    : state.settings.autoAdvanceRoute
                    ? 'Auto: Ligado'
                    : 'Farmando'}
                </span>
              </div>
            </button>
          </div>

          {/* Poké-Fever Meter + Drop Preview + Combo */}
          <div className="arena-meta-row">
            <div className="fever-meter-wrap" title="Carregue até 100% para ativar FEVER TIME (3x Dano + 2x ₽)!">
              <span className="font-mono fever-lbl" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Flame className="icon-xs" style={{ color: '#F97316' }} />
                {feverOn ? `FEVER ${feverSecs}s` : `FEVER ${Math.min(100, Math.round(feverPct))}%`}
              </span>
              <div className="fever-track">
                <div
                  className={`fever-fill ${feverOn ? 'active' : ''}`}
                  style={{ width: `${feverOn ? 100 : Math.min(100, feverPct)}%` }}
                />
              </div>
            </div>

            <span className="reward-preview font-mono">
              Drop: ₽{formatNumber(
                Math.round(spawnEntry.rewardMoney * combat.moneyMultiplier * routeRewardFactor)
              )}{' '}
              • +{formatNumber(
                Math.round(spawnEntry.rewardXp * combat.xpMultiplier * routeRewardFactor)
              )} XP
            </span>

            <div className="dps-rhythm-wrap" title="Multiplicador de Combo por cliques rápidos">
              <span className="font-mono dps-rhythm-label">
                COMBO x{comboMult.toFixed(1)}
              </span>
              <div className="dps-rhythm-bar">
                <div
                  key={dpsPulseTick}
                  className="dps-rhythm-fill"
                  style={{
                    width: `${Math.min(100, ((comboMult - 1) / 3) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Permanent Fixed-Height GBA Battle Dialogue Box */}
          <div
            className={`fixed-status-bar gba-dialogue-box font-display ${
              captureBanner?.isShiny ? 'shiny' : ''
            }`}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {statusText}
            </span>
            {mysteryGiftReady ? (
              <button
                type="button"
                className="nb-btn nb-btn-primary btn-mini challenge-pulse"
                onClick={onClaimMysteryGift}
                style={{ marginLeft: 8, flexShrink: 0 }}
              >
                🎁 Abrir Presente!
              </button>
            ) : (
              <span className="gba-dialogue-arrow" aria-hidden="true">
                ▼
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});
