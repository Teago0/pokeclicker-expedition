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
import { TYPE_COLORS, getPokemonById, getXpForNextLevel } from '../data/kantoPokedex';
import {
  GYM_FIELD_EFFECTS,
  PARTNER_ARENA_SPRITE_BOX,
  getMegaPartnerSpriteBoxSize,
} from '../data/systemsData';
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
import {
  getGymDifficulty,
  getPartnerSurvivalSeconds,
  shouldShowPartnerHpPlate,
} from '../utils/battleSystems';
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
  signatureCharge?: number;
  megaCharge?: number;
  megaActiveUntil?: number;
  megaTransforming?: boolean;
  megaDetransforming?: boolean;
  adminMode?: boolean;
  activeMegaName?: string;
  activeMegaPokemonId?: number;
  partnerCanMegaEvolve?: boolean;
  partnerIsFinalEvo?: boolean;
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
  onDismissSkyEvent?: () => void;
  onEnemyHoldStart?: () => void;
  onEnemyHoldEnd?: () => void;
  onTriggerXAttack: () => void;
  onTriggerTacticalBall: () => void;
  onTriggerPayDay: () => void;
  onTriggerSignatureMove?: () => void;
  onTriggerMegaEvolution?: () => void;
  partnerMaxHp?: number;
  partnerHpFraction?: number;
  partnerHitFx?: { id: number; amount: number } | null;
  rebirthHintGym?: string | null;
  onDismissRebirthHint?: () => void;
  onOpenRebirth?: () => void;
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
  signatureCharge = 0,
  megaCharge = 0,
  megaActiveUntil = 0,
  megaTransforming = false,
  megaDetransforming = false,
  adminMode = false,
  activeMegaName,
  activeMegaPokemonId,
  partnerCanMegaEvolve = false,
  partnerIsFinalEvo = false,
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
  onDismissSkyEvent,
  onEnemyHoldStart,
  onEnemyHoldEnd,
  onTriggerXAttack,
  onTriggerTacticalBall,
  onTriggerPayDay,
  onTriggerSignatureMove,
  onTriggerMegaEvolution,
  partnerMaxHp = 100,
  partnerHpFraction = 1,
  partnerHitFx = null,
  rebirthHintGym = null,
  onDismissRebirthHint,
  onOpenRebirth,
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

  // Single fixed-height status text so the arena never shifts height
  const statusText = captureBanner
    ? `${captureBanner.isShiny ? '✨ SHINY! ' : '● '}${captureBanner.text}`
    : combatLogs[0]
    ? combatLogs[0].text
    : 'Clique no oponente ou pressione Espaço para atacar!';

  const feverOn = feverActiveUntil > now;
  const feverSecs = Math.max(0, Math.ceil((feverActiveUntil - now) / 1000));

  const sceneryVariant =
    currentRoute.id === 'hoenn-sky-pillar'
      ? 'sky-pillar'
      : currentRoute.theme;
  const platformClass = `gba-disc-platform theme-${sceneryVariant}`;
  const partnerHpPct = Math.max(0, Math.min(100, partnerHpFraction * 100));
  const partnerHpNow = Math.max(0, Math.round(partnerMaxHp * partnerHpFraction));
  const megaActive = megaActiveUntil > now && Boolean(activeMegaPokemonId);
  const partnerDisplayId =
    megaActive && activeMegaPokemonId ? activeMegaPokemonId : partnerInfo.id;
  const partnerDisplayName =
    megaActive && activeMegaName ? activeMegaName : partnerInfo.name;
  const partnerXpNeeded = Math.max(1, getXpForNextLevel(state.starterLevel));
  const partnerXpPct = Math.max(
    0,
    Math.min(100, (state.starterXp / partnerXpNeeded) * 100)
  );
  // Placa de HP do parceiro: só em boss battle (ginásio/liga/campeão).
  const showPartnerHpPlate = shouldShowPartnerHpPlate(currentRoute);

  // Cartão de rota: aparece só quando a área muda e some sozinho.
  const [routeCardRouteId, setRouteCardRouteId] = React.useState<string | null>(null);
  const prevRouteIdRef = React.useRef(currentRoute.id);
  React.useEffect(() => {
    if (prevRouteIdRef.current === currentRoute.id) return;
    prevRouteIdRef.current = currentRoute.id;
    setRouteCardRouteId(currentRoute.id);
    const id = window.setTimeout(() => setRouteCardRouteId(null), 2400);
    return () => window.clearTimeout(id);
  }, [currentRoute.id]);
  const regionLabel =
    currentRoute.region === 'johto' ? 'Johto' : currentRoute.region === 'hoenn' ? 'Hoenn' : 'Kanto';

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
              title="Abrir Mapa Mundial"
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
            <div className="poke-route-progress-wrap" title="Derrote Pokémon nesta rota para desbloquear a próxima área">
              <div className="poke-route-progress-track">
                <div
                  className="poke-route-progress-fill"
                  style={{
                    width: `${Math.min(100, Math.round((killsHere / Math.max(1, reqKills)) * 100))}%`,
                    backgroundColor: killsHere >= reqKills ? '#FACC15' : '#22C55E',
                  }}
                />
              </div>
              <span className="font-mono poke-route-progress-text">
                {Math.min(killsHere, reqKills)}/{reqKills}
              </span>
            </div>
          ) : (
            <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {currentRoute.subtitle}
            </span>
          )}

          <div className="route-mode-actions">
            <button
              type="button"
              className={`poke-mini-pill-btn ${
                state.settings.autoAdvanceRoute ? 'active' : ''
              }`}
              onClick={onToggleAutoAdvance}
              title="Alternar avanço automático de rota"
            >
              {state.settings.autoAdvanceRoute ? 'Auto: ON' : 'Modo: Farm'}
            </button>

            {nextRouteUnlocked && nextRoute && (
              <button
                type="button"
                className={`poke-mini-pill-btn challenge-pulse ${
                  nextRoute.isGym ? 'gym-ready' : 'next-ready'
                }`}
                onClick={() => onSelectRoute(state.currentRouteIndex + 1)}
              >
                {nextRoute.isGym
                  ? `Desafiar ${nextRoute.gymLeader}`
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
            routeId={currentRoute.id}
            accentColor={currentRoute.accentColor}
            reducedMotion={state.settings.reducedMotion}
          />

          {routeCardRouteId === currentRoute.id && (
            <div className="route-arrival-card" aria-hidden="true">
              <span className="route-arrival-region font-mono">{regionLabel}</span>
              <strong className="font-display route-arrival-name">{currentRoute.name}</strong>
              <span className="route-arrival-subtitle">{currentRoute.subtitle}</span>
            </div>
          )}

          {/* Authentic Pokémon Sky Bonus Encounter (Mew / Meowth Courier) */}
          {skyEvent && (
            <button
              type="button"
              onAnimationEnd={(e) => {
                if (e.animationName === 'sky-glide') {
                  onDismissSkyEvent?.();
                }
              }}
              onClick={(e) => {
                const btnRect = e.currentTarget.getBoundingClientRect();
                const vpRect = e.currentTarget.parentElement?.getBoundingClientRect();
                if (
                  vpRect &&
                  (btnRect.right <= vpRect.left + 8 || btnRect.left >= vpRect.right - 8)
                ) {
                  onDismissSkyEvent?.();
                  return;
                }
                onClickSkyEvent();
              }}
              className={`golden-orb-btn poke-sky-courier ${
                skyEvent.kind === 'rocket' ? 'is-meowth' : 'is-mew'
              }`}
              style={{ top: `${skyEvent.yPct}%` }}
              title="Visita Rara! Clique rápido para ganhar um Bônus Especial!"
            >
              <span className="poke-sky-aura" aria-hidden="true" />
              <div className="poke-sky-sprite">
                <PokemonSprite
                  pokemonId={skyEvent.kind === 'rocket' ? 52 : 151}
                  name={skyEvent.kind === 'rocket' ? 'Meowth' : 'Mew'}
                  animated={true}
                  size={44}
                />
              </div>
              <span className="poke-sky-tag font-display">
                <Sparkles className="icon-xs" />
                BÔNUS!
              </span>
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
                {(() => {
                  const diff = getGymDifficulty(pendingGymPreBattle);
                  const survival = getPartnerSurvivalSeconds({
                    route: pendingGymPreBattle,
                    partnerLevel: state.starterLevel,
                    enemyLevel:
                      pendingGymPreBattle.spawns[pendingGymPreBattle.spawns.length - 1]
                        ?.levelLabel || pendingGymPreBattle.order * 3,
                    typeAdvantage: isSuperEffective,
                    megaActive: false,
                    adminMode,
                  });
                  return (
                    <div className="gym-pre-difficulty font-mono">
                      <span className={`gym-diff-tag tier-${diff.tier}`}>{diff.label}</span>
                      <span>⏱ {pendingGymPreBattle.timerSeconds || 45}s</span>
                      <span title="Tempo aproximado que seu parceiro aguenta apanhando">
                        ❤️ Parceiro aguenta ~{Math.round(survival)}s
                      </span>
                      <span>
                        HP parceiro: {partnerHpNow}/{formatNumber(partnerMaxHp)}
                      </span>
                    </div>
                  );
                })()}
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

          {rebirthHintGym && (
            <div className="rebirth-hint-dialogue" role="alertdialog" aria-label="Dica de Rebirth">
              <p className="font-display">
                💬 “{rebirthHintGym} é uma trava de verdade… Talvez seja hora de{' '}
                <strong>RENASCER (Rebirth)</strong>: você mantém Pokédex, shinies e time,
                ganha Pontos de Mestre e volta muito mais forte pela Constelação!”
              </p>
              <div className="rebirth-hint-actions">
                <button type="button" className="nb-btn nb-btn-primary btn-mini" onClick={onOpenRebirth}>
                  ✨ Abrir Rebirth
                </button>
                <button type="button" className="nb-btn btn-mini" onClick={onDismissRebirthHint}>
                  Continuar treinando
                </button>
              </div>
            </div>
          )}

          <div className="arena-overlay">
            {/* Top Row: GBA Status Box + Combo/Buffs */}
            <div className="enemy-header">
              <div className="gba-status-box gen5-hp-plate">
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
                        {' '}• Captura {state.masterBallCharges > 0 ? 'Master 100%' : `${Math.round(effectiveCatchRate * 100)}%`}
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
                  const isShinyBuff = b.type === 'shiny' || b.type === 'crit' || b.label.toLowerCase().includes('shiny');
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

            {/* Partner Standing on GBA Player Platform (bottom-left, official Back Sprite or Mega Form) */}
            {(() => {
              return (
                <div className={`gba-player-partner ${megaActive ? 'mega-evolved-aura' : ''}`} aria-hidden="true">
                  {/* Brilho mega abraçando o contorno: filtro SVG a partir do
                      alpha do sprite, com região expandida para o blur não
                      ser cortado no retângulo do GIF (o "quadrado de luz"
                      do drop-shadow). Roxo externo + azul interno, como o
                      brilho original. */}
                  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
                    <defs>
                      <filter
                        id="mega-contour-glow"
                        x="-35%"
                        y="-35%"
                        width="170%"
                        height="170%"
                        colorInterpolationFilters="sRGB"
                      >
                        <feGaussianBlur in="SourceAlpha" stdDeviation="4.5" result="blurOuter" />
                        <feFlood floodColor="#a855f7" floodOpacity="0.6" />
                        <feComposite in2="blurOuter" operator="in" result="glowOuter" />
                        <feGaussianBlur in="SourceAlpha" stdDeviation="1.8" result="blurInner" />
                        <feFlood floodColor="#38bdf8" floodOpacity="0.75" />
                        <feComposite in2="blurInner" operator="in" result="glowInner" />
                        <feMerge>
                          <feMergeNode in="glowOuter" />
                          <feMergeNode in="glowInner" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                  </svg>
                  {partnerHitFx && (
                    <span key={partnerHitFx.id} className="partner-hit-fx font-pixel">
                      -{formatNumber(partnerHitFx.amount)}
                    </span>
                  )}
                  <div className={`${platformClass} platform-lg`} />
                  {megaTransforming && (
                    <div className="mega-orb-shatter" aria-hidden="true">
                      <div className="mega-energy-vortex" />
                      <div className="mega-orb-ring mega-orb-ring--outer" />
                      <div className="mega-orb-ring mega-orb-ring--inner" />
                      <div className="mega-orb-shockwave" />
                      <div className="mega-orb-shockwave mega-orb-shockwave--late" />
                      <div className="mega-orb-core">
                        <span className="mega-orb-facet mega-orb-facet--a" />
                        <span className="mega-orb-facet mega-orb-facet--b" />
                        <span className="mega-orb-facet mega-orb-facet--c" />
                        <svg viewBox="0 0 120 120" className="mega-orb-cracks">
                          <path className="mega-crack mega-crack--1" d="M60 6 L54 34 L68 58 L47 84 L60 114" />
                          <path className="mega-crack mega-crack--2" d="M10 56 L39 48 L68 58 L93 41 L112 54" />
                          <path className="mega-crack mega-crack--3" d="M25 22 L48 44 M96 24 L70 48 M27 98 L52 72 M94 96 L72 68" />
                          <path className="mega-crack mega-crack--4" d="M60 6 L76 30 L68 58 L88 82 L60 114 M10 56 L36 72 L47 84" />
                        </svg>
                        <span className="mega-orb-flash" />
                      </div>
                      {Array.from({ length: 12 }, (_, i) => (
                        <span
                          key={i}
                          className="mega-particle"
                          style={{ '--mega-angle': `${i * 30}deg`, '--mega-delay': `${(i % 4) * 45}ms` } as React.CSSProperties}
                        />
                      ))}
                      <span className="mega-shard s1" />
                      <span className="mega-shard s2" />
                      <span className="mega-shard s3" />
                      <span className="mega-shard s4" />
                      <span className="mega-shard s5" />
                      <span className="mega-shard s6" />
                      <span className="mega-shard s7" />
                      <span className="mega-shard s8" />
                      <span className="mega-shard s9" />
                      <span className="mega-shard s10" />
                      <span className="mega-reveal-label font-pixel">
                        {activeMegaName || 'MEGA EVOLUÇÃO'}
                      </span>
                    </div>
                  )}
                  {megaDetransforming && (
                    <div className="mega-detransform-fx" aria-hidden="true">
                      <div className="mega-detransform-ring" />
                      <div className="mega-detransform-flash" />
                    </div>
                  )}
                  <div
                    key={partnerHitFx ? `hit-${partnerHitFx.id}` : 'partner-layer'}
                    className={`partner-sprite-layer ${megaTransforming ? 'partner-inside-orb' : ''} ${partnerHitFx ? 'partner-was-hit' : ''}`}
                  >
                    <PokemonSprite
                      key={megaActive ? `mega-${partnerDisplayId}` : `base-${partnerDisplayId}`}
                      pokemonId={partnerDisplayId}
                      name={partnerDisplayName}
                      shiny={partnerShiny}
                      back={true}
                      animated={true}
                      size={
                        megaActive && activeMegaPokemonId
                          ? getMegaPartnerSpriteBoxSize(activeMegaPokemonId)
                          : PARTNER_ARENA_SPRITE_BOX
                      }
                      className={`partner-arena-sprite ${megaActive ? 'mega-sprite-glow' : ''}`}
                    />
                  </div>
                </div>
              );
            })()}

            {/* Placa de HP do parceiro: só em boss battle, embaixo à
                direita como nos jogos clássicos (inimigo: topo esquerdo). */}
            {showPartnerHpPlate && (
              <div
                className="partner-hp-plate gen5-hp-plate"
                role="status"
                aria-label={`HP do parceiro ${partnerHpNow} de ${partnerMaxHp}`}
              >
                <div className="partner-hp-top">
                  <span className="font-display partner-hp-name">{partnerDisplayName}</span>
                  <span className="font-pixel partner-hp-lv">Lv.{state.starterLevel}</span>
                </div>
                <div className="gba-hp-row partner-hp-row">
                  <span className="gba-hp-label font-mono">HP</span>
                  <div className="gba-hp-track partner-hp-track">
                    <div
                      className="gba-hp-fill partner-hp-fill"
                      style={{
                        width: `${partnerHpPct}%`,
                        backgroundColor:
                          partnerHpPct > 50 ? '#22C55E' : partnerHpPct > 20 ? '#FACC15' : '#EF4444',
                      }}
                    />
                  </div>
                </div>
                <div className="font-pixel partner-hp-nums">
                  {formatNumber(partnerHpNow)}/{formatNumber(partnerMaxHp)}
                </div>
                <div
                  className="partner-exp-row"
                  role="img"
                  aria-label={`EXP ${formatNumber(state.starterXp)} de ${formatNumber(partnerXpNeeded)}`}
                >
                  <span className="partner-exp-label font-mono">EXP</span>
                  <div className="partner-exp-track">
                    <div className="partner-exp-fill" style={{ width: `${partnerXpPct}%` }} />
                  </div>
                </div>
              </div>
            )}

            {/* Enemy Sprite on GBA Enemy Platform (center-right - smaller background) */}
            {captureAnim ? (
              <div className="capture-anim-stage gba-enemy-slot">
                <div className={`${platformClass} platform-sm`} />
                <div className={`capture-ball-wobble ${captureAnim.caught ? 'caught' : 'escaped'}`}>
                  <PokeballIcon variant={captureAnim.variant} size={46} />
                  {captureAnim.caught && (
                    <span className="capture-stars" aria-hidden="true">
                      <span>✦</span><span>✦</span><span>✦</span>
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onAttackClick}
                onMouseDown={onEnemyHoldStart}
                onMouseUp={onEnemyHoldEnd}
                onMouseLeave={onEnemyHoldEnd}
                onTouchStart={onEnemyHoldStart}
                onTouchEnd={onEnemyHoldEnd}
                className={`enemy-click-target gba-enemy-slot ${
                  isShiny ? 'shiny-aura' : ''
                }`}
                aria-label={`Atacar ${enemyInfo.name}`}
              >
                <div className={`${platformClass} platform-sm enemy-platform`} key={`platform-${spawnKey}`} />
                <span key={spawnKey} className="spawn-puff" />
                <span key={`enter-${spawnKey}`} className="enemy-enter">
                  <PokemonSprite
                    pokemonId={enemyInfo.id}
                    name={enemyInfo.name}
                    shiny={isShiny}
                    animated={true}
                    size={96}
                    className={`enemy-sprite ${isHit ? 'animate-enemy-hit' : ''}`}
                  />
                </span>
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

        {/* Fixed-Height Footer: Authentic Pokémon DS Split (Dialogue + Signature Move Left | 4 Glossy Buttons Right) */}
        <div className="arena-footer ds-battle-footer">
          <div className="ds-split-console">
            {/* Left: Classic Double-Beveled White Pokémon Battle Box + PP Signature Move */}
            <div className="ds-dialogue-column">
              <div
                className={`ds-white-dialogue-box font-display ${
                  captureBanner?.isShiny ? 'shiny' : ''
                }`}
              >
                <div className="ds-dialogue-text-row">
                  <span>
                    {statusText}
                    <span key={statusText} className="ds-dialogue-cursor" aria-hidden="true">▼</span>
                  </span>
                  {mysteryGiftReady && (
                    <button
                      type="button"
                      className="nb-btn nb-btn-primary btn-mini challenge-pulse"
                      onClick={onClaimMysteryGift}
                      style={{ flexShrink: 0 }}
                    >
                      Presente!
                    </button>
                  )}
                </div>
                <div className="ds-dialogue-sub-meta font-mono">
                  <span>
                    Drop: ₽{formatNumber(Math.round(spawnEntry.rewardMoney * combat.moneyMultiplier * routeRewardFactor))} • +{formatNumber(Math.round(spawnEntry.rewardXp * combat.xpMultiplier * routeRewardFactor))} XP
                  </span>
                  {catchChainCount > 0 && (
                    <span className="radar-chain-pill">
                      Radar x{catchChainCount}
                    </span>
                  )}
                </div>
              </div>

              {/* Signature Move PP Gauge ([Q] Key) + Mega Evolution Gauge ([M] Key) */}
              <div style={{ display: 'flex', gap: '6px', width: '100%' }}>
                <button
                  type="button"
                  style={{ flex: partnerCanMegaEvolve ? 1 : '1 1 100%' }}
                  className={`ds-signature-bar ${signatureCharge >= 100 ? 'ready challenge-pulse' : ''}`}
                  disabled={signatureCharge < 100}
                  onClick={onTriggerSignatureMove}
                  title="Carregue clicando e pressione [Q] para usar o Golpe Assinatura (8× Dano)!"
                >
                  <span
                    className="ds-signature-fill"
                    style={{ width: `${Math.min(100, signatureCharge)}%` }}
                  />
                  <span className="ds-signature-label font-mono">
                    <kbd className="ds-kbd-inline">Q</kbd>
                    {signatureCharge >= 100
                      ? partnerCanMegaEvolve
                        ? 'GOLPE ESPECIAL!'
                        : `ASSINATURA (${partnerInfo.name})!`
                      : `PP: ${Math.floor(signatureCharge)}%`}
                  </span>
                </button>

                {partnerCanMegaEvolve && (() => {
                  const megaActive = megaActiveUntil > now;
                  const megaSecLeft = megaActive ? Math.max(1, Math.ceil((megaActiveUntil - now) / 1000)) : 0;
                  const megaReady = adminMode
                    ? !megaTransforming && partnerIsFinalEvo
                    : !megaActive && !megaTransforming && megaCharge >= 100 && partnerIsFinalEvo;
                  const canClick = adminMode ? partnerIsFinalEvo && !megaTransforming : megaReady;
                  const pct = adminMode
                    ? 100
                    : megaActive
                    ? Math.min(100, (megaSecLeft / 30) * 100)
                    : Math.min(100, megaCharge);
                  return (
                    <button
                      type="button"
                      style={{ flex: 1 }}
                      className={`ds-signature-bar ds-mega-bar ${megaReady ? 'ready challenge-pulse' : ''} ${megaActive ? 'mega-active' : ''}`}
                      disabled={!canClick}
                      onClick={onTriggerMegaEvolution}
                      title={
                        !partnerIsFinalEvo
                          ? 'Evolua seu Parceiro até a forma final para Mega Evoluir!'
                          : adminMode
                          ? 'Modo ADM: Clique ou pressione [E] para ativar/desativar Mega Evolução sem recarga!'
                          : 'Pressione [E] para Mega Evoluir por 30s!'
                      }
                    >
                      <span
                        className="ds-signature-fill ds-mega-fill"
                        style={{ width: `${pct}%` }}
                      />
                      <span className="ds-signature-label font-mono">
                        <kbd className="ds-kbd-inline">E</kbd>
                        {adminMode
                          ? megaActive
                            ? 'MEGA ∞ • PARAR'
                            : !partnerIsFinalEvo
                            ? 'EVOLUA P/ MEGA'
                            : 'MEGA ∞ • ATIVAR'
                          : megaActive
                          ? `MEGA (${megaSecLeft}s)`
                          : !partnerIsFinalEvo
                          ? 'EVOLUA P/ MEGA'
                          : megaReady
                          ? 'MEGA EVOLUIR!'
                          : `MEGA: ${Math.floor(megaCharge)}%`}
                      </span>
                    </button>
                  );
                })()}
              </div>
            </div>

            {/* Right: Classic 4 Tactile Glossy DS Command Buttons */}
            <div className="ds-command-deck ds-glossy-2x2">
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
                  <strong>LUTAR • X-ATK</strong>
                  <span>
                    {xAttackActive ? '2x Dano ON!' : xAttackCd > 0 ? `CD ${xAttackCd}s` : '2x Dano'}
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
                  <strong>BOLSA • ULTRA</strong>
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
                  <strong>TIME • PAY DAY</strong>
                  <span>
                    {payDayActive ? '3x ₽ ON!' : payDayCd > 0 ? `CD ${payDayCd}s` : '3x Pokédollars'}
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
                  <strong>{nextRouteUnlocked ? 'AVANÇAR' : 'ROTA'}</strong>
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
          </div>

          {/* Poké-Fever + Combo Bar */}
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
        </div>
      </div>
    </section>
  );
});
