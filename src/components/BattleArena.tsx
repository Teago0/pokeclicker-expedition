import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Map,
  Sparkles,
  Swords,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import { TYPE_COLORS, getPokemonById } from '../data/kantoPokedex';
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
import { type ComputedCombatStats, formatNumber } from '../utils/gameMath';
import { BattleCanvas } from './BattleCanvas';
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

export const BattleArena: React.FC<BattleArenaProps> = ({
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

  const now = Date.now();
  const xAttackActive = activeSkills.xAttackUntil > now;
  const xAttackCd = Math.max(0, Math.ceil((activeSkills.xAttackCdUntil - now) / 1000));
  const tacticalBallCd = Math.max(
    0,
    Math.ceil((activeSkills.tacticalBallCdUntil - now) / 1000)
  );
  const payDayActive = activeSkills.payDayUntil > now;
  const payDayCd = Math.max(0, Math.ceil((activeSkills.payDayCdUntil - now) / 1000));

  const effectiveCatchRate = Math.min(
    0.98,
    enemyInfo.baseCatchRate +
      combat.catchBonus +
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

          {/* Winged GS Pokéball Sky Bonus (replaces plain glowing ball) */}
          {skyEvent && (
            <button
              type="button"
              onClick={onClickSkyEvent}
              className="golden-orb-btn"
              style={{ top: `${skyEvent.yPct}%` }}
              title="GS Ball Dourada de Kanto! Clique rápido para ganhar um bônus!"
            >
              <svg viewBox="0 0 44 36" width="44" height="36" className="gs-ball-svg" aria-hidden="true">
                {/* Left & Right Pixel Wings */}
                <path d="M2 14 L11 10 L11 18 L4 18 Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
                <path d="M42 14 L33 10 L33 18 L40 18 Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
                {/* Golden GS Ball */}
                <circle cx="22" cy="18" r="11" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
                <path d="M11 18 A11 11 0 0 1 33 18 Z" fill="#FACC15" stroke="#0F172A" strokeWidth="1.8" />
                <rect x="11" y="16.5" width="22" height="3" fill="#0F172A" />
                <circle cx="22" cy="18" r="3.6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
                <circle cx="22" cy="18" r="1.5" fill="#F97316" />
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
                {!currentRoute.isGym && (
                  <span className="catch-rate-chip font-mono">
                    {state.masterBallCharges > 0
                      ? 'Master: 100%'
                      : `${Math.round(effectiveCatchRate * 100)}%`}
                  </span>
                )}
                {liveBuffs.map((b) => {
                  const secLeft = Math.max(1, Math.ceil((b.expiresAt - now) / 1000));
                  const shortLabel = b.label.replace(/\s*\([^)]*\)/g, '');
                  return (
                    <span key={b.id} className="arena-buff-chip font-mono">
                      <Zap className="icon-xs" />
                      <span>{shortLabel}</span>
                      <span className="buff-sec-pill">{secLeft}s</span>
                    </span>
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

            {/* Partner Standing on GBA Player Platform (bottom-left, official Back Sprite - larger foreground) */}
            <div className="gba-player-partner" aria-hidden="true">
              <div className={`${platformClass} platform-lg`} />
              <PokemonSprite
                pokemonId={partnerInfo.id}
                name={partnerInfo.name}
                shiny={partnerShiny}
                back={true}
                animated={true}
                size={142}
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
                  isHit ? 'animate-enemy-hit' : ''
                } ${isShiny ? 'shiny-aura' : ''}`}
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
                  className="enemy-sprite"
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

        {/* Fixed-Height Footer (Zero Layout Shift!) */}
        <div className="arena-footer">
          <div className="tactical-skills-row">
            <button
              type="button"
              className={`nb-btn tactical-skill-btn ${xAttackActive ? 'skill-active' : ''}`}
              disabled={xAttackCd > 0}
              onClick={onTriggerXAttack}
            >
              <Swords className="icon-xs" />
              <span>
                {xAttackActive
                  ? 'X-Attack ON!'
                  : xAttackCd > 0
                  ? `X-Attack (${xAttackCd}s)`
                  : 'X-Attack 2x'}
              </span>
            </button>

            <button
              type="button"
              className={`nb-btn tactical-skill-btn ${
                activeSkills.tacticalBallArmed ? 'skill-active' : ''
              }`}
              disabled={tacticalBallCd > 0 || activeSkills.tacticalBallArmed}
              onClick={onTriggerTacticalBall}
            >
              <Target className="icon-xs" />
              <span>
                {activeSkills.tacticalBallArmed
                  ? 'Bola Armada!'
                  : tacticalBallCd > 0
                  ? `Bola (${tacticalBallCd}s)`
                  : 'Ultra Tática'}
              </span>
            </button>

            <button
              type="button"
              className={`nb-btn tactical-skill-btn ${payDayActive ? 'skill-active' : ''}`}
              disabled={payDayCd > 0}
              onClick={onTriggerPayDay}
            >
              <Coins className="icon-xs" />
              <span>
                {payDayActive
                  ? 'Pay Day 3x!'
                  : payDayCd > 0
                  ? `Pay Day (${payDayCd}s)`
                  : 'Pay Day 3x'}
              </span>
            </button>
          </div>

          {/* Poké-Fever Meter + DPS Rhythm */}
          <div className="arena-meta-row">
            <div className="fever-meter-wrap" title="Carregue até 100% para ativar FEVER TIME (3x Dano + 2x ₽)!">
              <span className="font-mono fever-lbl">
                {feverOn ? `🔥 FEVER ${feverSecs}s` : `🔥 ${Math.min(100, Math.round(feverPct))}%`}
              </span>
              <div className="fever-track">
                <div
                  className={`fever-fill ${feverOn ? 'active' : ''}`}
                  style={{ width: `${feverOn ? 100 : Math.min(100, feverPct)}%` }}
                />
              </div>
            </div>

            <span className="reward-preview font-mono">
              ₽{formatNumber(
                Math.round(spawnEntry.rewardMoney * combat.moneyMultiplier * routeRewardFactor)
              )}{' '}
              • +{formatNumber(
                Math.round(spawnEntry.rewardXp * combat.xpMultiplier * routeRewardFactor)
              )} XP
            </span>

            <div className="dps-rhythm-wrap">
              <span className="font-mono dps-rhythm-label">DPS</span>
              <div className="dps-rhythm-bar">
                <div
                  key={dpsPulseTick}
                  className="dps-rhythm-fill"
                  style={{
                    animation:
                      combat.totalDps > 0 ? 'dps-tick 1s linear infinite' : 'none',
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
};
