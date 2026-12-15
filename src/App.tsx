import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShoppingBag, Swords, Users } from 'lucide-react';
import { useNow } from './hooks/useNow';
import { KANTO_ROUTES } from './data/kantoCampaign';
import {
  KANTO_POKEDEX,
  SQUAD_EVOLUTIONS,
  STARTERS,
  TYPE_COLORS,
  getPokemonById,
  getStarterEvolutionId,
  getXpForNextLevel,
  hasTypeAdvantage,
} from './data/kantoPokedex';
import {
  ACHIEVEMENTS,
  EGG_TEMPLATES,
  POKEBALL_TIERS,
  RESEARCH_PROJECTS,
  SKILL_TREE_NODES,
  SPECIAL_UPGRADES,
  TEAM_HELPERS,
  createEgg,
  generateQuest,
} from './data/shopAndSkills';
import {
  BERRIES,
  EVOLUTION_STONES,
  EXPEDITION_MISSIONS,
  GYM_FIELD_EFFECTS,
  MEGA_STONES,
  type MegaActivation,
  createMegaActivation,
  getActiveMegaStone,
  getMegaStoneForPokemon,
  isFinalEvolution,
  isMegaEvolutionUnlocked,
  isPartnerSwitchBlockedByMega,
  mapTypeToShard,
} from './data/systemsData';
import type {
  ActiveBuff,
  ActiveSkillCooldowns,
  AttackProjectile,
  BerryId,
  CombatLogEntry,
  EggRarity,
  ElementShardId,
  EvolutionStoneId,
  FloatingDamage,
  GameSettings,
  GameState,
  HallOfFameEntry,
  HeldItemId,
  HitParticle,
  PokeballTier,
  RegionId,
  RouteSpawnEntry,
  SkyEvent,
  StarterId,
} from './types/game';
import {
  type OfflineReport,
  applySquadEvolution,
  calculateOfflineProgress,
  calculateRebirthPoints,
  canBuySkillNode,
  canRebirth,
  computeCombatStats,
  equipHeldItem,
  createInitialState,
  createStateAfterRebirth,
  evaluateAchievements,
  formatNumber,
  getAutoAdvanceRouteTarget,
  getAutoClickerUpgradeCost,
  getBallContextBonus,
  getSquadMemberPower,
  getSquadSlotUnlockCost,
  getSquadUpgradeCost,
  getSquadXpForNextLevel,
  loadGameState,
  resolvePartnerEvolution,
  saveGameState,
  syncPartnerSquadState,
} from './utils/gameMath';
import {
  playBadgeFanfare,
  playCatchSound,
  playCoinSound,
  playEventSound,
  playEvolveSound,
  playHitSound,
} from './utils/sound';
import {
  ENEMY_ATTACK_INTERVAL_SEC,
  GYM_STAGE_HEAL_FRACTION,
  PARTNER_DEFEAT_RECOVERY_FRACTION,
  PARTNER_REGEN_PCT_PER_SEC,
  applyPartnerDamage,
  getEnemyAttackDamageFraction,
  getPartnerMaxHp,
  grantShinyRayquaza,
  healPartnerFraction,
  shouldShowRebirthHint,
} from './utils/battleSystems';
import { HeaderBar } from './components/HeaderBar';
import { isBattleTowerUnlocked } from './utils/nextGoal';
import { createKeyboardHoldTracker, startHoldAttackTimer } from './utils/holdAttack';
import { TeamColumn } from './components/TeamColumn';
import {
  BattleArena,
  type CaptureAnimState,
  type EvolutionCelebration,
} from './components/BattleArena';
import { PokeMartColumn } from './components/PokeMartColumn';
import { OfflineModal, RegionStarterModal, StarterModal } from './components/Modals';
import {
  WHEEL_QP_COST,
  clampWheelBatchCount,
  type WheelReward,
} from './data/wheelRewards';

const PokedexModal = lazy(() =>
  import('./components/PokedexModal').then((m) => ({ default: m.PokedexModal }))
);
const SkillTreeModal = lazy(() =>
  import('./components/SkillTreeModal').then((m) => ({ default: m.SkillTreeModal }))
);
const BattleTowerModal = lazy(() =>
  import('./components/BattleTowerModal').then((m) => ({ default: m.BattleTowerModal }))
);
const LuckyWheelModal = lazy(() =>
  import('./components/LuckyWheelModal').then((m) => ({ default: m.LuckyWheelModal }))
);
const MapModal = lazy(() =>
  import('./components/MapModal').then((m) => ({ default: m.MapModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const AchievementsModal = lazy(() =>
  import('./components/AchievementsModal').then((m) => ({ default: m.AchievementsModal }))
);
const PokemonSummaryModal = lazy(() =>
  import('./components/PokemonSummaryModal').then((m) => ({ default: m.PokemonSummaryModal }))
);
const BagModal = lazy(() =>
  import('./components/BagModal').then((m) => ({ default: m.BagModal }))
);
const HallOfFameModal = lazy(() =>
  import('./components/HallOfFameModal').then((m) => ({ default: m.HallOfFameModal }))
);
const WelcomeModal = lazy(() =>
  import('./components/WelcomeModal').then((m) => ({ default: m.WelcomeModal }))
);
const TourOverlay = lazy(() =>
  import('./components/TourOverlay').then((m) => ({ default: m.TourOverlay }))
);
import type { PokeballVariant } from './components/PokeballIcon';

type MobileTab = 'team' | 'arena' | 'mart';

function applyXpToPartner(
  level: number,
  xp: number,
  gainedXp: number
): { level: number; xp: number; evolved: boolean } {
  let curLevel = level;
  let curXp = xp + gainedXp;
  const prevStage = curLevel >= 36 ? 3 : curLevel >= 16 ? 2 : 1;

  while (curXp >= getXpForNextLevel(curLevel)) {
    curXp -= getXpForNextLevel(curLevel);
    curLevel += 1;
  }

  const nextStage = curLevel >= 36 ? 3 : curLevel >= 16 ? 2 : 1;
  return { level: curLevel, xp: curXp, evolved: nextStage > prevStage };
}

export function App() {
  const [state, setState] = useState<GameState>(() => loadGameState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const [activeBuffs, setActiveBuffs] = useState<ActiveBuff[]>([]);
  const [activeSkills, setActiveSkills] = useState<ActiveSkillCooldowns>({
    xAttackUntil: 0,
    xAttackCdUntil: 0,
    tacticalBallArmed: false,
    tacticalBallCdUntil: 0,
    payDayUntil: 0,
    payDayCdUntil: 0,
  });
  const activeSkillsRef = useRef(activeSkills);
  activeSkillsRef.current = activeSkills;

  const [paralyzedSlotIndex, setParalyzedSlotIndex] = useState<number | null>(null);
  const paralyzedSlotRef = useRef<number | null>(null);
  paralyzedSlotRef.current = paralyzedSlotIndex;

  const nowClock = useNow();

  // Mega Evolution State — ativação vinculada ao parceiro que mega evoluiu,
  // para a mega forma nunca ser herdada ao trocar de parceiro.
  const [megaGauge, setMegaGauge] = useState<number>(0);
  const [megaActivation, setMegaActivation] = useState<MegaActivation | null>(null);
  const megaActivationRef = useRef<MegaActivation | null>(null);
  megaActivationRef.current = megaActivation;
  const [megaTransforming, setMegaTransforming] = useState<boolean>(false);
  const megaTransformingPartnerIdRef = useRef<number | null>(null);
  const megaTransformTokenRef = useRef<number>(0);
  const [megaDetransforming, setMegaDetransforming] = useState<boolean>(false);
  const [adminMode, setAdminMode] = useState<boolean>(false);
  const adminModeRef = useRef(false);
  const isMegaActiveRef = useRef(false);
  useEffect(() => {
    adminModeRef.current = adminMode;
  }, [adminMode]);
  // Feedback do golpe inimigo no parceiro + dica de Rebirth (diálogo).
  const [partnerHitFx, setPartnerHitFx] = useState<{ id: number; amount: number } | null>(null);
  const [rebirthHintGym, setRebirthHintGym] = useState<string | null>(null);

  const previewPartnerId =
    state.activePartnerId ||
    (state.starter ? getStarterEvolutionId(state.starter, state.starterLevel) : 4);
  const previewMegaStone = useMemo(
    () => getMegaStoneForPokemon(previewPartnerId, state.ownedMegaStones || []),
    [previewPartnerId, state.ownedMegaStones]
  );
  const canMegaEvolve = isMegaEvolutionUnlocked(
    previewMegaStone,
    state.ownedMegaStones || [],
    state.capturedSpecies
  );
  const activeMegaStone = getActiveMegaStone(
    megaActivation,
    previewPartnerId,
    state.ownedMegaStones || [],
    state.capturedSpecies,
    nowClock
  );
  const isMegaActive = activeMegaStone !== null;
  useEffect(() => {
    isMegaActiveRef.current = isMegaActive;
  }, [isMegaActive]);
  const megaActiveUntil = isMegaActive && megaActivation ? megaActivation.activeUntil : 0;
  const prevMegaActiveRef = useRef<boolean>(false);
  useEffect(() => {
    if (prevMegaActiveRef.current && !isMegaActive && !megaTransforming) {
      setMegaDetransforming(true);
      const t = window.setTimeout(() => setMegaDetransforming(false), 750);
      prevMegaActiveRef.current = isMegaActive;
      return () => window.clearTimeout(t);
    }
    prevMegaActiveRef.current = isMegaActive;
  }, [isMegaActive, megaTransforming]);
  const megaMultiplier = activeMegaStone ? activeMegaStone.damageMult : 1;

  const combat = useMemo(
    () =>
      computeCombatStats(
        state,
        activeBuffs,
        activeSkills,
        paralyzedSlotIndex,
        megaMultiplier
      ),
    [
      state.starterLevel,
      state.partnerTrainLevel,
      state.autoClickerLevel,
      state.unlockedSquadSlots,
      state.badges,
      state.helpers,
      state.purchasedUpgrades,
      state.capturedSpecies,
      state.shinySpecies,
      state.squad,
      state.squadLevels,
      state.evolvedSquadIds,
      state.equippedHeldItems,
      state.vitamins,
      state.berryPlots,
      state.completedResearch,
      state.hatchedAttackBonus,
      state.skillTree,
      state.achievements,
      state.equippedPokeball,
      state.currentRouteIndex,
      state.affectionHearts,
      state.ownedMegaStones,
      activeBuffs,
      activeSkills,
      paralyzedSlotIndex,
      megaMultiplier,
    ]
  );
  const combatRef = useRef(combat);
  combatRef.current = combat;

  const currentRoute = KANTO_ROUTES[state.currentRouteIndex] || KANTO_ROUTES[0];

  const [spawnEntry, setSpawnEntry] = useState<RouteSpawnEntry>(
    () => currentRoute.spawns[0]
  );
  const [enemyHp, setEnemyHp] = useState<number>(() => currentRoute.spawns[0].hp);
  const [isShiny, setIsShiny] = useState<boolean>(false);
  const [gymStageIndex, setGymStageIndex] = useState<number>(0);
  const [gymTimer, setGymTimer] = useState<number | null>(
    currentRoute.isGym ? currentRoute.timerSeconds || 30 : null
  );
  const gymTimerRef = useRef<number | null>(gymTimer);
  gymTimerRef.current = gymTimer;

  // Combo & Catch Chain & Capture Animation & Gym Intro / Pre-Battle & Evolution Celebration
  const [comboMult, setComboMult] = useState<number>(1.0);
  const [catchChain, setCatchChain] = useState<{ pokemonId: number; count: number }>({
    pokemonId: 0,
    count: 0,
  });
  const catchChainRef = useRef(catchChain);
  catchChainRef.current = catchChain;
  const lastClickAtRef = useRef<number>(0);
  const [captureAnim, setCaptureAnim] = useState<CaptureAnimState | null>(null);
  const captureAnimTimeoutRef = useRef<number | null>(null);
  const [evolutionCelebration, setEvolutionCelebration] =
    useState<EvolutionCelebration | null>(null);
  const evoCelebrationTimeoutRef = useRef<number | null>(null);
  const [pendingGymIndex, setPendingGymIndex] = useState<number | null>(null);
  const [gymIntroBanner, setGymIntroBanner] = useState<string | null>(null);
  const gymIntroTimeoutRef = useRef<number | null>(null);

  const routeRewardFactor = useMemo(() => {
    if (currentRoute.isGym) return 1;
    const behind = state.unlockedRouteIndex - state.currentRouteIndex;
    if (behind >= 2) return 0.25;
    if (behind === 1) return 0.5;
    return 1;
  }, [currentRoute.isGym, state.unlockedRouteIndex, state.currentRouteIndex]);

  // VFX & Events
  const [isHit, setIsHit] = useState(false);
  const [screenShake, setScreenShake] = useState(false);
  const [floatingDamages, setFloatingDamages] = useState<FloatingDamage[]>([]);
  const [particles, setParticles] = useState<HitParticle[]>([]);
  const [projectiles, setProjectiles] = useState<AttackProjectile[]>([]);
  const [skyEvent, setSkyEvent] = useState<SkyEvent | null>(null);
  const [captureBanner, setCaptureBanner] = useState<{
    text: string;
    isShiny: boolean;
  } | null>(null);
  const [combatLogs, setCombatLogs] = useState<CombatLogEntry[]>([]);
  const [feverPct, setFeverPct] = useState<number>(0);
  const [signatureCharge, setSignatureCharge] = useState<number>(0);
  const signatureChargeRef = useRef(0);
  signatureChargeRef.current = signatureCharge;
  const [feverActiveUntil, setFeverActiveUntil] = useState<number>(0);
  const feverActiveUntilRef = useRef<number>(0);
  feverActiveUntilRef.current = feverActiveUntil;
  const [mysteryGiftReady, setMysteryGiftReady] = useState<boolean>(false);
  const [spawnKey, setSpawnKey] = useState(1);
  const [dpsPulseTick, setDpsPulseTick] = useState(0);

  // Modals
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [showPokedex, setShowPokedex] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const freeSpinReadyAt = state.freeSpinReadyAt || 0;
  const [showTower, setShowTower] = useState(false);
  const [showSkillTree, setShowSkillTree] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBag, setShowBag] = useState(false);
  const [summaryPokemonId, setSummaryPokemonId] = useState<number | null>(null);
  const [hallOfFameView, setHallOfFameView] = useState<HallOfFameEntry | null>(null);
  const [pendingRegionStarter, setPendingRegionStarter] = useState<RegionId | null>(null);
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('pokeclicker_kanto_welcome_v2');
    } catch {
      return true;
    }
  });
  const [showTour, setShowTour] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('arena');

  const handleCloseWelcome = () => {
    const firstTime = !localStorage.getItem('pokeclicker_kanto_welcome_v2');
    setShowWelcome(false);
    try {
      localStorage.setItem('pokeclicker_kanto_welcome_v2', '1');
    } catch {
      // ignore storage errors
    }
    if (firstTime) {
      setShowTour(true);
    }
  };

  useEffect(() => {
    if (!state.starter || pendingRegionStarter !== null) return;
    const claimed = state.claimedRegionStarters || ['kanto'];
    if (state.unlockedRouteIndex >= 27 && !claimed.includes('johto')) {
      setPendingRegionStarter('johto');
    } else if (state.unlockedRouteIndex >= 45 && !claimed.includes('hoenn')) {
      setPendingRegionStarter('hoenn');
    }
  }, [state.starter, state.unlockedRouteIndex, state.claimedRegionStarters, pendingRegionStarter]);

  const fxIdRef = useRef(1);
  const hitTimeoutRef = useRef<number | null>(null);
  const shakeTimeoutRef = useRef<number | null>(null);
  const bannerTimeoutRef = useRef<number | null>(null);

  const partnerId =
    state.activePartnerId ||
    (state.starter ? getStarterEvolutionId(state.starter, state.starterLevel) : 4);
  const partnerInfo = getPokemonById(partnerId);
  const partnerColor = TYPE_COLORS[partnerInfo.types[0]] || '#EF4444';
  const enemyInfo = getPokemonById(spawnEntry.pokemonId);
  const isSuperEffective = hasTypeAdvantage(partnerInfo.types, enemyInfo.types);

  const pushCombatLog = useCallback(
    (text: string, tone: CombatLogEntry['tone'] = 'info') => {
      const id = fxIdRef.current++;
      setCombatLogs((prev) => [{ id, text, tone }, ...prev.slice(0, 1)]);
    },
    []
  );

  const showToast = useCallback((text: string, shinyToast = false) => {
    setCaptureBanner({ text, isShiny: shinyToast });
    if (bannerTimeoutRef.current) window.clearTimeout(bannerTimeoutRef.current);
    bannerTimeoutRef.current = window.setTimeout(() => {
      setCaptureBanner(null);
    }, 2800);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.setAttribute(
      'data-high-contrast',
      state.settings.highContrastText ? 'true' : 'false'
    );
    document.documentElement.setAttribute(
      'data-reduced-motion',
      state.settings.reducedMotion ? 'true' : 'false'
    );
  }, [state.settings.theme, state.settings.highContrastText, state.settings.reducedMotion]);

  // Combo decay: drops faster after 0.9s idle
  useEffect(() => {
    const id = window.setInterval(() => {
      const elapsed = Date.now() - lastClickAtRef.current;
      if (elapsed > 900) {
        setComboMult((prev) => (prev > 1 ? Math.max(1, +(prev - 0.35).toFixed(2)) : 1));
      }
    }, 220);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!state.starter) return;
    setState((prev) => {
      if ((prev.seenSpecies[spawnEntry.pokemonId] || 0) > 0) return prev;
      return {
        ...prev,
        seenSpecies: { ...prev.seenSpecies, [spawnEntry.pokemonId]: 1 },
      };
    });
  }, [spawnEntry.pokemonId, state.starter]);

  const offlineAppliedRef = useRef(false);

  useEffect(() => {
    if (offlineAppliedRef.current) return;
    offlineAppliedRef.current = true;
    const report = calculateOfflineProgress(stateRef.current);
    if (report) {
      setOfflineReport(report);
      setState((prev) => {
        const xpRes = applyXpToPartner(prev.starterLevel, prev.starterXp, report.xpEarned);
        return {
          ...prev,
          money: prev.money + report.moneyEarned,
          starterLevel: xpRes.level,
          starterXp: xpRes.xp,
          stats: {
            ...prev.stats,
            totalKills: prev.stats.totalKills + report.kills,
            totalMoneyEarned: prev.stats.totalMoneyEarned + report.moneyEarned,
            runMoneyEarned: prev.stats.runMoneyEarned + report.moneyEarned,
          },
        };
      });
    }
  }, []);

  useEffect(() => {
    const flushSave = () => saveGameState(stateRef.current);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushSave();
    };
    const interval = window.setInterval(flushSave, 5000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushSave);
    window.addEventListener('beforeunload', flushSave);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushSave);
      window.removeEventListener('beforeunload', flushSave);
      flushSave();
    };
  }, []);

  useEffect(() => {
    if (!state.starter) return;
    const unlockedNow = evaluateAchievements(state);
    if (unlockedNow.length > 0) {
      setState((prev) => ({
        ...prev,
        achievements: [...prev.achievements, ...unlockedNow],
      }));
      const first = ACHIEVEMENTS.find((a) => a.id === unlockedNow[0]);
      if (first) {
        showToast(`Conquista: ${first.icon} ${first.name} (+2% Dano!)`, false);
      }
    }
  }, [
    state.stats.totalClicks,
    state.stats.totalKills,
    state.stats.totalShiniesCaught,
    state.stats.totalEggsHatched,
    state.badges.length,
    state.totalRebirths,
    Object.keys(state.capturedSpecies).length,
    state.starter,
    showToast,
  ]);

  const spawnEnemyForRoute = useCallback((routeIndex: number, stageIdx = 0) => {
    const route = KANTO_ROUTES[routeIndex] || KANTO_ROUTES[0];
    setSpawnKey((k) => k + 1);
    if (route.isGym) {
      const boss = route.spawns[Math.min(stageIdx, route.spawns.length - 1)];
      setSpawnEntry(boss);
      setEnemyHp(boss.hp);
      setIsShiny(false);
      setGymStageIndex(stageIdx);
      if (stageIdx === 0) setGymTimer(route.timerSeconds || 30);
    } else {
      const next = route.spawns[Math.floor(Math.random() * route.spawns.length)];
      const shinyRoll = Math.random() < combatRef.current.shinyChance;
      setSpawnEntry(next);
      setEnemyHp(next.hp);
      setIsShiny(shinyRoll);
      setGymStageIndex(0);
      setGymTimer(null);
      if (shinyRoll) {
        pushCombatLog(`✨ ${getPokemonById(next.pokemonId).name} Shiny avistado!`, 'shiny');
      }
    }
  }, [pushCombatLog]);

  // Derrota no ginásio (timer ou parceiro desmaiado): volta para a rota
  // anterior sem punição destrutiva, parceiro recupera metade do HP e,
  // após derrotas repetidas, surge a dica de Rebirth em diálogo Pokémon.
  const handleGymDefeat = useCallback(
    (route: (typeof KANTO_ROUTES)[number], reason: 'timer' | 'faint') => {
      gymTimerRef.current = null;
      setGymTimer(null);
      const cur = stateRef.current;
      const defeats = ((cur.gymDefeats || {})[route.id] || 0) + 1;
      const nowMs = Date.now();
      const showHint = shouldShowRebirthHint({
        gymDefeats: defeats,
        canRebirthNow: canRebirth(cur),
        lastHintAt: cur.rebirthHintLastShownAt || 0,
        nowMs,
      });
      const fallbackIdx = Math.max(0, cur.currentRouteIndex - 1);
      setState((s) => ({
        ...s,
        currentRouteIndex: fallbackIdx,
        partnerHpFraction: PARTNER_DEFEAT_RECOVERY_FRACTION,
        gymDefeats: { ...(s.gymDefeats || {}), [route.id]: defeats },
        rebirthHintLastShownAt: showHint ? nowMs : s.rebirthHintLastShownAt || 0,
      }));
      spawnEnemyForRoute(fallbackIdx, 0);
      if (showHint) setRebirthHintGym(route.gymLeader || route.name);
      showToast(
        reason === 'faint'
          ? `💫 Seu parceiro desmaiou contra ${route.gymLeader}! Recupere o HP e treine mais.`
          : `Tempo esgotado contra ${route.gymLeader}! Treine mais.`,
        false
      );
    },
    [showToast, spawnEnemyForRoute]
  );

  const handleSelectRoute = useCallback(
    (index: number) => {
      if (index < 0 || index >= KANTO_ROUTES.length) return;
      if (index > stateRef.current.unlockedRouteIndex) return;
      setCaptureAnim(null);
      const targetRoute = KANTO_ROUTES[index];
      if (targetRoute?.isGym) {
        setPendingGymIndex(index);
        return;
      }
      setPendingGymIndex(null);
      setGymIntroBanner(null);
      setState((prev) => ({ ...prev, currentRouteIndex: index }));
      spawnEnemyForRoute(index, 0);
    },
    [spawnEnemyForRoute]
  );

  // Avanço automático como reação a transições de estado, não só ao abate
  // que liberou a rota: ligar o Auto já pronto para avançar também avança.
  // O snapshot anterior garante um único passo por ativação/desbloqueio.
  const autoAdvanceSnapshotRef = useRef({
    autoAdvanceRoute: state.settings.autoAdvanceRoute,
    currentRouteIndex: state.currentRouteIndex,
    unlockedRouteIndex: state.unlockedRouteIndex,
  });
  useEffect(() => {
    const previous = autoAdvanceSnapshotRef.current;
    const target = getAutoAdvanceRouteTarget({
      autoAdvanceRoute: state.settings.autoAdvanceRoute,
      wasAutoAdvanceRoute: previous.autoAdvanceRoute,
      currentRouteIndex: state.currentRouteIndex,
      unlockedRouteIndex: state.unlockedRouteIndex,
      previousCurrentRouteIndex: previous.currentRouteIndex,
      previousUnlockedRouteIndex: previous.unlockedRouteIndex,
      totalRoutes: KANTO_ROUTES.length,
    });
    autoAdvanceSnapshotRef.current = {
      autoAdvanceRoute: state.settings.autoAdvanceRoute,
      currentRouteIndex: state.currentRouteIndex,
      unlockedRouteIndex: state.unlockedRouteIndex,
    };

    if (target === null || !state.starter) return;
    setCaptureAnim(null);
    setPendingGymIndex(null);
    setGymIntroBanner(null);
    setState((prev) =>
      prev.currentRouteIndex === state.currentRouteIndex &&
      prev.unlockedRouteIndex >= target &&
      prev.settings.autoAdvanceRoute
        ? { ...prev, currentRouteIndex: target }
        : prev
    );
    spawnEnemyForRoute(target, 0);
  }, [
    state.starter,
    state.settings.autoAdvanceRoute,
    state.currentRouteIndex,
    state.unlockedRouteIndex,
    spawnEnemyForRoute,
  ]);

  const handleStartGymBattle = useCallback(() => {
    if (pendingGymIndex === null) return;
    const idx = pendingGymIndex;
    const targetRoute = KANTO_ROUTES[idx];
    setPendingGymIndex(null);
    setState((prev) => ({ ...prev, currentRouteIndex: idx }));
    spawnEnemyForRoute(idx, 0);
    if (targetRoute?.gymLeader) {
      setGymIntroBanner(`LÍDER ${targetRoute.gymLeader.toUpperCase()} DESAFIA VOCÊ!`);
      if (gymIntroTimeoutRef.current) window.clearTimeout(gymIntroTimeoutRef.current);
      gymIntroTimeoutRef.current = window.setTimeout(() => {
        setGymIntroBanner(null);
      }, 1500);
    }
  }, [pendingGymIndex, spawnEnemyForRoute]);

  const handleEnemyDefeated = useCallback(
    (defeated: RouteSpawnEntry, wasShiny: boolean, curGymStage: number) => {
      const curState = stateRef.current;
      const curCombat = combatRef.current;
      const curSkills = activeSkillsRef.current;
      const route = KANTO_ROUTES[curState.currentRouteIndex] || KANTO_ROUTES[0];
      const defInfo = getPokemonById(defeated.pokemonId);

      const behind = curState.unlockedRouteIndex - curState.currentRouteIndex;
      const rFactor = route.isGym ? 1 : behind >= 2 ? 0.25 : behind === 1 ? 0.5 : 1;

      const ballBonus = getBallContextBonus(
        curState.equippedPokeball,
        defInfo,
        route.theme,
        curState.capturedSpecies,
        curState.settings.timeOfDay
      );

      let didCatch = false;
      let usedMasterBall = false;
      let usedTacticalBall = false;

      if (!route.isGym) {
        if (curState.masterBallCharges > 0) {
          didCatch = true;
          usedMasterBall = true;
        } else {
          const tacticalBonus = curSkills.tacticalBallArmed ? 0.4 : 0;
          if (curSkills.tacticalBallArmed) usedTacticalBall = true;
          const catchChance = Math.min(
            0.98,
            defInfo.baseCatchRate + curCombat.catchBonus + ballBonus.extraCatch + tacticalBonus
          );
          didCatch = Math.random() < catchChance;
        }
      }

      const curChain = catchChainRef.current;
      const chainActive = curChain.pokemonId === defeated.pokemonId ? curChain.count : 0;
      const chainMoneyBonus = 1 + Math.min(10, chainActive) * 0.1;
      const earnedMoney = Math.max(
        1,
        Math.round(
          defeated.rewardMoney *
            curCombat.moneyMultiplier *
            rFactor *
            chainMoneyBonus *
            (didCatch ? ballBonus.moneyMult : 1)
        )
      );
      const gainedXp = Math.max(
        1,
        Math.round(
          defeated.rewardXp *
            curCombat.xpMultiplier *
            rFactor *
            (didCatch ? ballBonus.xpMult : 1)
        )
      );

      if (usedTacticalBall) {
        setActiveSkills((s) => ({ ...s, tacticalBallArmed: false }));
      }

      let evolvedNow = false;
      let evoCeleb: EvolutionCelebration | null = null;
      // Decida o avanço antes do setState: atribuir dentro do updater e ler
      // logo depois é frágil, porque o React pode adiar a execução dele.
      const willUnlockNextRoute =
        !route.isGym &&
        (curState.routeKills[route.id] || 0) + 1 >=
          route.requiredKillsToUnlockNext &&
        curState.unlockedRouteIndex === curState.currentRouteIndex &&
        curState.currentRouteIndex < KANTO_ROUTES.length - 1;
      const autoAdvanceTo = getAutoAdvanceRouteTarget({
        autoAdvanceRoute: curState.settings.autoAdvanceRoute,
        wasAutoAdvanceRoute: curState.settings.autoAdvanceRoute,
        currentRouteIndex: curState.currentRouteIndex,
        unlockedRouteIndex: willUnlockNextRoute
          ? curState.currentRouteIndex + 1
          : curState.unlockedRouteIndex,
        previousCurrentRouteIndex: curState.currentRouteIndex,
        previousUnlockedRouteIndex: curState.unlockedRouteIndex,
        totalRoutes: KANTO_ROUTES.length,
      });
      const gymWonFinal = route.isGym && curGymStage >= route.spawns.length - 1;

      const droppedCandy = gymWonFinal || (!route.isGym && Math.random() < 0.04);
      const droppedShardType = mapTypeToShard(defInfo.types[0]);
      const shardGain = gymWonFinal ? 5 : !route.isGym && Math.random() < 0.25 ? 1 : 0;
      const randomStoneId: EvolutionStoneId | null =
        gymWonFinal && Math.random() < 0.55
          ? EVOLUTION_STONES[Math.floor(Math.random() * EVOLUTION_STONES.length)].id
          : null;

      if (didCatch) {
        setCatchChain((prev) =>
          prev.pokemonId === defeated.pokemonId
            ? { pokemonId: defeated.pokemonId, count: Math.min(10, prev.count + 1) }
            : { pokemonId: defeated.pokemonId, count: 1 }
        );
      }

      setState((prev) => {
        const xpRes = applyXpToPartner(prev.starterLevel, prev.starterXp, gainedXp);
        const curPartnerId =
          prev.activePartnerId ||
          (prev.starter ? getStarterEvolutionId(prev.starter, prev.starterLevel) : 4);
        const partnerEvo = resolvePartnerEvolution(curPartnerId, xpRes.level);
        evolvedNow = partnerEvo.evolved;

        const nextRouteKills = {
          ...prev.routeKills,
          [route.id]: (prev.routeKills[route.id] || 0) + 1,
        };

        let nextUnlocked = prev.unlockedRouteIndex;
        let nextBadges = prev.badges;

        if (!route.isGym) {
          if (
            nextRouteKills[route.id] >= route.requiredKillsToUnlockNext &&
            prev.unlockedRouteIndex === prev.currentRouteIndex &&
            prev.currentRouteIndex < KANTO_ROUTES.length - 1
          ) {
            nextUnlocked = prev.currentRouteIndex + 1;
          }
        } else if (gymWonFinal) {
          if (!prev.badges.includes(route.id)) {
            nextBadges = [...prev.badges, route.id];
          }
          if (
            prev.unlockedRouteIndex === prev.currentRouteIndex &&
            prev.currentRouteIndex < KANTO_ROUTES.length - 1
          ) {
            nextUnlocked = prev.currentRouteIndex + 1;
          }
        }

        const nextCaptured = { ...prev.capturedSpecies };
        const nextShinies = { ...prev.shinySpecies };
        let shinyCountAdd = 0;
        let capturedAdd = 0;

        if (didCatch) {
          capturedAdd = 1;
          nextCaptured[defeated.pokemonId] = (nextCaptured[defeated.pokemonId] || 0) + 1;
          if (wasShiny) {
            shinyCountAdd = 1;
            nextShinies[defeated.pokemonId] = (nextShinies[defeated.pokemonId] || 0) + 1;
          }
        }

        let nextActivePartner = prev.activePartnerId ?? curPartnerId;
        if (partnerEvo.evolved) {
          evoCeleb = {
            fromName: getPokemonById(partnerEvo.fromId).name,
            toName: getPokemonById(partnerEvo.toId).name,
            toId: partnerEvo.toId,
          };
          nextActivePartner = partnerEvo.toId;
        }

        const eggStep = Math.max(1, Math.round(1 * curCombat.eggSpeedMult));
        let nextEggs = prev.incubatingEggs.map((egg) => ({
          ...egg,
          progress: Math.min(egg.requiredKills, egg.progress + eggStep),
        }));

        if (gymWonFinal && nextEggs.length < prev.eggSlots) {
          nextEggs = [...nextEggs, createEgg(route.order >= 11 ? 'raro' : 'comum')];
        }

        const nextQuests = prev.activeQuests.map((q) => {
          if (q.progress >= q.target) return q;
          if (q.type === 'route_kills') return { ...q, progress: q.progress + 1 };
          if (
            q.type === 'catch_type' &&
            didCatch &&
            q.targetType &&
            defInfo.types.includes(q.targetType)
          ) {
            return { ...q, progress: q.progress + 1 };
          }
          if (q.type === 'gym_wins' && gymWonFinal) {
            return { ...q, progress: q.progress + 1 };
          }
          return q;
        });

        // Advance Active Squad XP & Auto-Evolutions
        let nextSquad = [...prev.squad];
        const nextSquadLevels = { ...prev.squadLevels };
        const nextSquadXp = { ...(prev.squadXp || {}) };
        const nextEvolvedIds = [...(prev.evolvedSquadIds || [])];
        const nextHeld = { ...(prev.equippedHeldItems || {}) };
        const nextSeen = { ...prev.seenSpecies };

        for (let i = 0; i < nextSquad.length; i++) {
          const pid = nextSquad[i];
          if (pid === curPartnerId || (nextActivePartner !== null && pid === nextActivePartner)) {
            if (
              partnerEvo.evolved &&
              nextActivePartner !== null &&
              pid !== nextActivePartner &&
              !nextSquad.includes(nextActivePartner)
            ) {
              nextSquad[i] = nextActivePartner;
              nextSquadLevels[nextActivePartner] = xpRes.level;
              nextSquadXp[nextActivePartner] = xpRes.xp;
              nextHeld[nextActivePartner] = nextHeld[pid] || null;
              if (!nextEvolvedIds.includes(nextActivePartner)) nextEvolvedIds.push(nextActivePartner);
              nextCaptured[nextActivePartner] = (nextCaptured[nextActivePartner] || 0) + 1;
              nextSeen[nextActivePartner] = 1;
            } else {
              nextSquadLevels[pid] = xpRes.level;
              nextSquadXp[pid] = xpRes.xp;
            }
            continue;
          }
          const heldLucky = nextHeld[pid] === 'lucky-egg' ? 1.5 : 1;
          let sLvl = nextSquadLevels[pid] || 1;
          let sXp = (nextSquadXp[pid] || 0) + Math.round(gainedXp * heldLucky * 0.5);
          while (sXp >= getSquadXpForNextLevel(sLvl)) {
            sXp -= getSquadXpForNextLevel(sLvl);
            sLvl += 1;
          }
          const evo = SQUAD_EVOLUTIONS[pid];
          if (evo && sLvl >= evo.level && !nextSquad.includes(evo.toId)) {
            nextSquad[i] = evo.toId;
            nextSquadLevels[evo.toId] = sLvl;
            nextSquadXp[evo.toId] = sXp;
            nextHeld[evo.toId] = nextHeld[pid] || null;
            if (!nextEvolvedIds.includes(evo.toId)) nextEvolvedIds.push(evo.toId);
            nextCaptured[evo.toId] = (nextCaptured[evo.toId] || 0) + 1;
            nextSeen[evo.toId] = 1;
            if (nextActivePartner === pid) {
              nextActivePartner = evo.toId;
            }
            if (!evoCeleb) {
              evoCeleb = {
                fromName: getPokemonById(pid).name,
                toName: getPokemonById(evo.toId).name,
                toId: evo.toId,
              };
            }
          } else {
            nextSquadLevels[pid] = sLvl;
            nextSquadXp[pid] = sXp;
          }
        }

        // Advance Active Research
        let nextActiveRes = prev.activeResearch;
        const nextCompletedRes = [...prev.completedResearch];
        if (nextActiveRes) {
          const rDef = RESEARCH_PROJECTS.find((r) => r.id === nextActiveRes!.id);
          if (rDef) {
            const inc =
              rDef.goalType === 'kills' ? 1 : didCatch ? 1 : 0;
            const nextProg = nextActiveRes.progress + inc;
            if (nextProg >= rDef.target) {
              if (!nextCompletedRes.includes(rDef.id)) nextCompletedRes.push(rDef.id);
              nextActiveRes = null;
            } else {
              nextActiveRes = { ...nextActiveRes, progress: nextProg };
            }
          }
        }

        return {
          ...prev,
          money: prev.money + earnedMoney,
          rareCandies: (prev.rareCandies || 0) + (droppedCandy ? 1 : 0),
          shards:
            shardGain > 0
              ? {
                  ...prev.shards,
                  [droppedShardType]: (prev.shards?.[droppedShardType] || 0) + shardGain,
                }
              : prev.shards,
          stones: randomStoneId
            ? {
                ...prev.stones,
                [randomStoneId]: (prev.stones?.[randomStoneId] || 0) + 1,
              }
            : prev.stones,
          masterBallCharges: usedMasterBall
            ? Math.max(0, prev.masterBallCharges - 1)
            : prev.masterBallCharges,
          starterLevel: xpRes.level,
          starterXp: xpRes.xp,
          activePartnerId: nextActivePartner,
          routeKills: nextRouteKills,
          unlockedRouteIndex: nextUnlocked,
          badges: nextBadges,
          seenSpecies: nextSeen,
          capturedSpecies: nextCaptured,
          defeatedSpecies: {
            ...(prev.defeatedSpecies || {}),
            [defeated.pokemonId]:
              ((prev.defeatedSpecies || {})[defeated.pokemonId] || 0) + 1,
          },
          shinySpecies: nextShinies,
          squad: nextSquad,
          squadLevels: nextSquadLevels,
          squadXp: nextSquadXp,
          evolvedSquadIds: nextEvolvedIds,
          equippedHeldItems: nextHeld,
          activeResearch: nextActiveRes,
          completedResearch: nextCompletedRes,
          partnerHpFraction: route.isGym
            ? healPartnerFraction(
                prev.partnerHpFraction ?? 1,
                gymWonFinal ? 0.5 : GYM_STAGE_HEAL_FRACTION
              )
            : prev.partnerHpFraction ?? 1,
          gymDefeats:
            gymWonFinal && prev.gymDefeats
              ? { ...prev.gymDefeats, [route.id]: 0 }
              : prev.gymDefeats || {},
          incubatingEggs: nextEggs,
          activeQuests: nextQuests,
          stats: {
            ...prev.stats,
            totalKills: prev.stats.totalKills + 1,
            totalMoneyEarned: prev.stats.totalMoneyEarned + earnedMoney,
            runMoneyEarned: prev.stats.runMoneyEarned + earnedMoney,
            totalCaptured: prev.stats.totalCaptured + capturedAdd,
            totalShiniesCaught: prev.stats.totalShiniesCaught + shinyCountAdd,
          },
        };
      });

      pushCombatLog(`+₽ ${formatNumber(earnedMoney)}`, 'money');

      // Charge Fever & chance for Mystery Gift (deduplicated + ref-guarded)
      if (Date.now() > feverActiveUntilRef.current) {
        setFeverPct((prev) => {
          const next = prev + 4;
          if (next >= 100 && Date.now() > feverActiveUntilRef.current) {
            const now = Date.now();
            feverActiveUntilRef.current = now + 15000;
            setFeverActiveUntil(now + 15000);
            setActiveBuffs((b) => [
              ...b.filter((x) => !x.id.startsWith('fever-')),
              {
                id: `fever-${now}`,
                label: '🔥 FEVER 3x',
                type: 'frenzy',
                multiplier: 3,
                expiresAt: now + 15000,
              },
              {
                id: `fever-m-${now}`,
                label: '💰 FEVER 2x ₽',
                type: 'money',
                multiplier: 2,
                expiresAt: now + 15000,
              },
            ]);
            setMysteryGiftReady(true);
            showToast('🔥 FEVER TIME ATIVADO! 3x Dano & 2x ₽ por 15s!', true);
            return 0;
          }
          return next;
        });
      }
      if (!mysteryGiftReady && Math.random() < 0.05) {
        setMysteryGiftReady(true);
      }

      if (evolvedNow || evoCeleb) {
        playEvolveSound(curState.settings.soundEnabled, curState.settings.volume);
        if (evoCeleb) {
          setEvolutionCelebration(evoCeleb);
          if (evoCelebrationTimeoutRef.current) {
            window.clearTimeout(evoCelebrationTimeoutRef.current);
          }
          evoCelebrationTimeoutRef.current = window.setTimeout(() => {
            setEvolutionCelebration(null);
          }, 2600);
        }
        showToast('Evolução concluída! Poder aumentado!', false);
      }

      if (route.isGym) {
        if (curGymStage < route.spawns.length - 1) {
          playCoinSound(curState.settings.soundEnabled, curState.settings.volume);
          spawnEnemyForRoute(curState.currentRouteIndex, curGymStage + 1);
        } else {
          playBadgeFanfare(curState.settings.soundEnabled, curState.settings.volume);
          showToast(
            `Vitória contra ${route.gymLeader}! ${route.badgeName || 'Área liberada'}!`,
            true
          );

          if (route.id === 'champion-blue') {
            const hofEntry: HallOfFameEntry = {
              id: `hof-${Date.now()}`,
              completedAt: Date.now(),
              rebirthsCount: curState.totalRebirths,
              partnerId:
                curState.activePartnerId ||
                (curState.starter
                  ? getStarterEvolutionId(curState.starter, curState.starterLevel)
                  : 4),
              squadIds: [...curState.squad],
              badgesCount: curState.badges.filter((b) => !b.includes('champion')).length,
            };
            setState((prev) => ({
              ...prev,
              hallOfFame: [hofEntry, ...(prev.hallOfFame || [])],
            }));
            setHallOfFameView(hofEntry);
          }

          const nextIdx = Math.min(
            KANTO_ROUTES.length - 1,
            curState.currentRouteIndex + 1
          );
          setState((prev) => ({ ...prev, currentRouteIndex: nextIdx }));
          spawnEnemyForRoute(nextIdx, 0);
        }
      } else {
        // Trigger Pokéball Capture Wobble Animation on catch!
        if (didCatch) {
          playCatchSound(curState.settings.soundEnabled, curState.settings.volume);
          const equippedDef = POKEBALL_TIERS.find((b) => b.id === curState.equippedPokeball);
          const ballVar: PokeballVariant = usedMasterBall
            ? 'master'
            : equippedDef?.variant || 'poke';

          setCaptureAnim({
            variant: ballVar,
            caught: true,
            isShiny: wasShiny,
            name: defInfo.name,
          });
          if (captureAnimTimeoutRef.current) window.clearTimeout(captureAnimTimeoutRef.current);
          captureAnimTimeoutRef.current = window.setTimeout(() => {
            setCaptureAnim(null);
          }, 750);

          showToast(
            `Capturado! +1 ${defInfo.name}${wasShiny ? ' (Shiny ✨ +10% Dano!)' : ''}`,
            wasShiny
          );
        } else {
          playCoinSound(curState.settings.soundEnabled, curState.settings.volume);
        }

        if (autoAdvanceTo !== null) {
          setState((prev) => ({ ...prev, currentRouteIndex: autoAdvanceTo! }));
          spawnEnemyForRoute(autoAdvanceTo, 0);
        } else {
          spawnEnemyForRoute(curState.currentRouteIndex, 0);
        }
      }
    },
    [showToast, spawnEnemyForRoute]
  );

  const enemyRef = useRef({ spawnEntry, enemyHp, isShiny, gymStageIndex });
  enemyRef.current = { spawnEntry, enemyHp, isShiny, gymStageIndex };

  const playSecondAccRef = useRef(0);
  const regenAccRef = useRef(0);
  const paraTimerRef = useRef(0);
  const enemyAttackAccRef = useRef(0);
  const lastTickPerfRef = useRef(0);

  useEffect(() => {
    if (!state.starter) return;
    const tickMs = 250;
    lastTickPerfRef.current = performance.now();

    const runGameTick = () => {
      const nowPerf = performance.now();
      const dtSec = Math.min(300, Math.max(0.05, (nowPerf - lastTickPerfRef.current) / 1000));
      lastTickPerfRef.current = nowPerf;

      const curCombat = combatRef.current;
      const curRoute = KANTO_ROUTES[stateRef.current.currentRouteIndex] || KANTO_ROUTES[0];

      const now = Date.now();
      setActiveBuffs((prev) =>
        prev.some((b) => b.expiresAt <= now) ? prev.filter((b) => b.expiresAt > now) : prev
      );

      if (curRoute.isGym && gymTimerRef.current !== null) {
        const nextTimer = gymTimerRef.current - dtSec;
        if (nextTimer <= 0) {
          handleGymDefeat(curRoute, 'timer');
          return;
        }
        gymTimerRef.current = nextTimer;
        setGymTimer(nextTimer);

        // O Pokémon do ginásio bate de volta a cada 2,5s.
        enemyAttackAccRef.current += dtSec;
        if (enemyAttackAccRef.current >= ENEMY_ATTACK_INTERVAL_SEC) {
          enemyAttackAccRef.current = 0;
          const cur = stateRef.current;
          const curPartnerId =
            cur.activePartnerId ||
            (cur.starter ? getStarterEvolutionId(cur.starter, cur.starterLevel) : 4);
          const variance = 0.85 + Math.random() * 0.3;
          const damageFraction =
            getEnemyAttackDamageFraction({
              route: curRoute,
              partnerLevel: cur.starterLevel,
              enemyLevel:
                enemyRef.current.spawnEntry.levelLabel || curRoute.order * 3 + 2,
              typeAdvantage: hasTypeAdvantage(
                getPokemonById(curPartnerId).types,
                getPokemonById(enemyRef.current.spawnEntry.pokemonId).types
              ),
              megaActive: isMegaActiveRef.current,
              adminMode: adminModeRef.current,
              dtSec: ENEMY_ATTACK_INTERVAL_SEC,
            }) * variance;
          if (damageFraction > 0) {
            const result = applyPartnerDamage(cur.partnerHpFraction ?? 1, damageFraction);
            if (result.fainted) {
              handleGymDefeat(curRoute, 'faint');
              return;
            }
            setState((s) => ({ ...s, partnerHpFraction: result.fraction }));
            setPartnerHitFx({
              id: fxIdRef.current++,
              amount: Math.max(
                1,
                Math.round(damageFraction * getPartnerMaxHp(cur, curPartnerId))
              ),
            });
          }
        }
      } else {
        enemyAttackAccRef.current = 0;
        // Regen fora de ginásio: rotas normais nunca punem o parceiro.
        const frac = stateRef.current.partnerHpFraction ?? 1;
        if (frac < 1) {
          const healed = healPartnerFraction(frac, PARTNER_REGEN_PCT_PER_SEC * dtSec);
          setState((s) => ({ ...s, partnerHpFraction: healed }));
        }
      }

      const fieldEffect = curRoute.isGym ? GYM_FIELD_EFFECTS[curRoute.id] : null;
      const autoClickDmg = curCombat.autoClicksPerSec * curCombat.clickDamage;
      const rawTickDps = curCombat.totalDps + autoClickDmg;
      const dpsAfterField =
        fieldEffect?.kind === 'psychic_wall' ? rawTickDps * 0.8 : rawTickDps;
      const totalTickDmg = dpsAfterField * dtSec;

      // Gym Field Effects: Misty/Erika heal every 3s, Lt. Surge paralyze slot
      regenAccRef.current += dtSec;
      if (fieldEffect?.kind === 'rain_heal' || fieldEffect?.kind === 'solar_regen') {
        if (regenAccRef.current >= 3 && enemyRef.current.enemyHp > 0) {
          regenAccRef.current -= 3;
          const heal = Math.round(enemyRef.current.spawnEntry.hp * 0.01);
          setEnemyHp((hp) => Math.min(enemyRef.current.spawnEntry.hp, hp + heal));
        }
      } else {
        regenAccRef.current = 0;
      }

      if (fieldEffect?.kind === 'electric_para' && stateRef.current.squad.length > 0) {
        paraTimerRef.current = (paraTimerRef.current + dtSec) % 6;
        const slotIdx = Math.floor(now / 6000) % stateRef.current.squad.length;
        const nextPara = paraTimerRef.current < 3 ? slotIdx : null;
        if (paralyzedSlotRef.current !== nextPara) {
          setParalyzedSlotIndex(nextPara);
        }
      } else if (paralyzedSlotRef.current !== null) {
        paraTimerRef.current = 0;
        setParalyzedSlotIndex(null);
      }

      playSecondAccRef.current += dtSec;
      if (playSecondAccRef.current >= 5) {
        const wholeSecs = Math.floor(playSecondAccRef.current);
        playSecondAccRef.current -= wholeSecs;
        setState((s) => ({
          ...s,
          stats: { ...s.stats, totalPlaySeconds: (s.stats.totalPlaySeconds || 0) + wholeSecs },
        }));
      }

      if (totalTickDmg > 0) {
        const {
          spawnEntry: curSpawn,
          enemyHp: curHp,
          isShiny: curShiny,
          gymStageIndex: curStage,
        } = enemyRef.current;
        const nextHp = curHp - totalTickDmg;
        if (nextHp <= 0) {
          handleEnemyDefeated(curSpawn, curShiny, curStage);
        } else {
          setEnemyHp(nextHp);
        }
      }
    };

    const interval = window.setInterval(runGameTick, tickMs);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runGameTick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [state.starter, handleEnemyDefeated, handleGymDefeat]);

  useEffect(() => {
    if (!state.starter) return;
    const id = window.setInterval(() => {
      setDpsPulseTick((t) => t + 1);
      if (combatRef.current.passiveMoneyPerSec > 0) {
        const gain = combatRef.current.passiveMoneyPerSec;
        setState((prev) => ({
          ...prev,
          money: prev.money + gain,
          stats: {
            ...prev.stats,
            totalMoneyEarned: prev.stats.totalMoneyEarned + gain,
            runMoneyEarned: prev.stats.runMoneyEarned + gain,
          },
        }));
      }
      const activeHelpers = TEAM_HELPERS.filter(
        (h) => (stateRef.current.helpers[h.id] || 0) > 0
      );
      if (activeHelpers.length > 0) {
        const picked = activeHelpers[Math.floor(Math.random() * activeHelpers.length)];
        const projId = fxIdRef.current++;
        setProjectiles((prev) => [
          ...prev.slice(-4),
          {
            id: projId,
            pokemonId: picked.pokemonId,
            type: picked.type,
            startX: 12 + Math.random() * 14,
            startY: 35 + Math.random() * 35,
          },
        ]);
        window.setTimeout(() => {
          setProjectiles((prev) => prev.filter((p) => p.id !== projId));
        }, 420);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.starter]);

  useEffect(() => {
    if (!state.starter) return;
    const spawnTimer = window.setInterval(() => {
      if (Math.random() < 0.75) {
        const kinds: Array<'rocket' | 'pidgey'> = ['rocket', 'pidgey'];
        const buffs: Array<'frenzy' | 'click_frenzy' | 'money'> = [
          'frenzy',
          'click_frenzy',
          'money',
        ];
        const ev: SkyEvent = {
          id: fxIdRef.current++,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
          yPct: 22 + Math.random() * 24,
          buffType: buffs[Math.floor(Math.random() * buffs.length)],
          expiresAt: Date.now() + 9400,
        };
        setSkyEvent(ev);
        window.setTimeout(() => {
          setSkyEvent((cur) => (cur && cur.id === ev.id ? null : cur));
        }, 9500);
      }
    }, 120000);
    return () => window.clearInterval(spawnTimer);
  }, [state.starter]);

  const handleClickSkyEvent = (efficiency = 1) => {
    if (!skyEvent) return;
    const now = Date.now();
    if (skyEvent.expiresAt && now > skyEvent.expiresAt) {
      setSkyEvent(null);
      return;
    }
    playEventSound(state.settings.soundEnabled, state.settings.volume);
    if (skyEvent.buffType === 'frenzy') {
      const dur = Math.round(20000 * efficiency);
      const buff: ActiveBuff = {
        id: `buff-${now}`,
        label: '🔥 Frenesi 7x DPS',
        type: 'frenzy',
        multiplier: 7,
        expiresAt: now + dur,
      };
      setActiveBuffs((prev) => [...prev, buff]);
      showToast(`Frenesi de Batalha: 7x DPS por ${Math.round(dur / 1000)}s!`, true);
    } else if (skyEvent.buffType === 'click_frenzy') {
      const dur = Math.round(12000 * efficiency);
      const buff: ActiveBuff = {
        id: `buff-${now}`,
        label: '⚡ Clique Extremo 77x',
        type: 'click_frenzy',
        multiplier: 77,
        expiresAt: now + dur,
      };
      setActiveBuffs((prev) => [...prev, buff]);
      showToast(`Poder de Clique Extremo: 77x por ${Math.round(dur / 1000)}s!`, true);
    } else {
      const instantGold = Math.max(500, Math.round(combat.totalDps * 900 * 0.15 * efficiency));
      setState((prev) => ({
        ...prev,
        money: prev.money + instantGold,
        stats: {
          ...prev.stats,
          totalMoneyEarned: prev.stats.totalMoneyEarned + instantGold,
          runMoneyEarned: prev.stats.runMoneyEarned + instantGold,
        },
      }));
      showToast(`Pay Day Dourado! Ganhou +₽ ${formatNumber(instantGold)}!`, true);
    }
    setSkyEvent(null);
  };

  const handleTriggerXAttack = () => {
    const now = Date.now();
    if (activeSkills.xAttackCdUntil > now) return;
    playEventSound(state.settings.soundEnabled, state.settings.volume);
    const cdMs = Math.round(45000 / Math.max(1, combat.skillCooldownSpeed));
    setActiveSkills((s) => ({
      ...s,
      xAttackUntil: now + 12000,
      xAttackCdUntil: now + cdMs,
    }));
    showToast('X-Attack ativado! Dano dobrado por 12s!', false);
  };

  const handleTriggerTacticalBall = () => {
    const now = Date.now();
    if (activeSkills.tacticalBallCdUntil > now || activeSkills.tacticalBallArmed) return;
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    const cdMs = Math.round(60000 / Math.max(1, combat.skillCooldownSpeed));
    setActiveSkills((s) => ({
      ...s,
      tacticalBallArmed: true,
      tacticalBallCdUntil: now + cdMs,
    }));
    showToast('Ultra Bola Tática armada (+40% captura no próximo Pokémon)!', false);
  };

  const handleTriggerPayDay = () => {
    const now = Date.now();
    if (activeSkills.payDayCdUntil > now) return;
    playCoinSound(state.settings.soundEnabled, state.settings.volume);
    const cdMs = Math.round(90000 / Math.max(1, combat.skillCooldownSpeed));
    setActiveSkills((s) => ({
      ...s,
      payDayUntil: now + 15000,
      payDayCdUntil: now + cdMs,
    }));
    showToast('Pay Day ativado! 3x Pokédollars por 15s!', false);
  };

  // Click Attack with Combo Multiplier (supports both mouse click and keyboard)
  const triggerClickAttack = useCallback(
    (xPct = 50, yPct = 48, assistMode = false) => {
      if (!stateRef.current.starter) return;
      const curCombat = combatRef.current;
      const curState = stateRef.current;
      const curEnemy = enemyRef.current;

      const now = Date.now();
      lastClickAtRef.current = now;
      const comboCap = assistMode ? Math.max(comboMult, 1.4) : 5.0;
      const nextCombo = Math.min(
        comboCap,
        +(comboMult + (assistMode ? 0.015 : 0.03) * curCombat.comboChargeMult).toFixed(2)
      );
      setComboMult(nextCombo);

      const isCrit = Math.random() < curCombat.critChance;
      const typeMult = isSuperEffective ? curCombat.superEffectiveMult : 1;
      const curRoute = KANTO_ROUTES[curState.currentRouteIndex] || KANTO_ROUTES[0];
      const fieldEff = curRoute.isGym ? GYM_FIELD_EFFECTS[curRoute.id] : null;
      let fieldClickMult = 1;
      if (fieldEff?.kind === 'rock_skin') {
        fieldClickMult = isSuperEffective ? 1.8 : 0.8;
      } else if (fieldEff?.kind === 'sandstorm' && !isCrit) {
        fieldClickMult = 0.85;
      }
      const assistPenalty = assistMode ? 0.85 : 1;
      const dmg = Math.max(
        1,
        Math.round(
          curCombat.clickDamage *
            assistPenalty *
            nextCombo *
            typeMult *
            fieldClickMult *
            (isCrit ? curCombat.critMultiplier : 1)
        )
      );

      if (!assistMode) {
        playHitSound(curState.settings.soundEnabled, curState.settings.volume, isCrit);
      }

      setIsHit(false);
      window.requestAnimationFrame(() => setIsHit(true));
      if (hitTimeoutRef.current) window.clearTimeout(hitTimeoutRef.current);
      hitTimeoutRef.current = window.setTimeout(() => setIsHit(false), 230);

      if (isCrit && !curState.settings.reducedMotion) {
        setScreenShake(true);
        if (shakeTimeoutRef.current) window.clearTimeout(shakeTimeoutRef.current);
        shakeTimeoutRef.current = window.setTimeout(() => setScreenShake(false), 200);
      }

      const dmgId = fxIdRef.current++;
      setFloatingDamages((prev) => [
        ...prev.slice(-6),
        { id: dmgId, x: xPct, y: yPct, amount: dmg, isCrit, isSuperEffective },
      ]);
      window.setTimeout(() => {
        setFloatingDamages((prev) => prev.filter((item) => item.id !== dmgId));
      }, 800);

      if (!curState.settings.reducedMotion) {
        const pCount = assistMode ? 2 : isCrit ? 7 : 4;
        const newParticles: HitParticle[] = Array.from({ length: pCount }).map(
          (_, i) => {
            const angle = (Math.PI * 2 * i) / pCount + Math.random() * 0.5;
            const dist = (isCrit ? 58 : 38) + Math.random() * 20;
            return {
              id: fxIdRef.current++,
              x: xPct,
              y: yPct,
              tx: Math.cos(angle) * dist,
              ty: Math.sin(angle) * dist,
              color: isCrit ? '#EF4444' : partnerColor,
            };
          }
        );
        setParticles((prev) => [...prev.slice(-12), ...newParticles]);
        const pIds = new Set(newParticles.map((p) => p.id));
        window.setTimeout(() => {
          setParticles((prev) => prev.filter((p) => !pIds.has(p.id)));
        }, 500);
      }

      setState((prev) => ({
        ...prev,
        activeQuests: isCrit
          ? prev.activeQuests.map((q) =>
              q.type === 'crit_clicks' && q.progress < q.target
                ? { ...q, progress: q.progress + 1 }
                : q
            )
          : prev.activeQuests,
        stats: {
          ...prev.stats,
          totalClicks: prev.stats.totalClicks + 1,
          highestCrit:
            isCrit && dmg > (prev.stats.highestCrit || 0)
              ? dmg
              : prev.stats.highestCrit || 0,
        },
      }));

      setSignatureCharge((prev) => Math.min(100, prev + 8));
      if (canMegaEvolve && now > (megaActivationRef.current?.activeUntil ?? 0)) {
        const chargeStep = 3.5 + (combatRef.current.megaDurationBonusSec > 0 ? 1 : 0);
        setMegaGauge((prev) => Math.min(100, prev + chargeStep));
      }

      if (now > feverActiveUntilRef.current) {
        setFeverPct((prev) => {
          const next = prev + 2.5;
          if (next >= 100 && Date.now() > feverActiveUntilRef.current) {
            feverActiveUntilRef.current = now + 15000;
            setFeverActiveUntil(now + 15000);
            setActiveBuffs((b) => [
              ...b.filter((x) => !x.id.startsWith('fever-')),
              {
                id: `fever-${now}`,
                label: '🔥 FEVER 3x',
                type: 'frenzy',
                multiplier: 3,
                expiresAt: now + 15000,
              },
              {
                id: `fever-m-${now}`,
                label: '💰 FEVER 2x ₽',
                type: 'money',
                multiplier: 2,
                expiresAt: now + 15000,
              },
            ]);
            setMysteryGiftReady(true);
            showToast('🔥 FEVER TIME ATIVADO! 3x Dano & 2x ₽ por 15s!', true);
            return 0;
          }
          return next;
        });
      }

      const nextHp = curEnemy.enemyHp - dmg;
      if (nextHp <= 0) {
        handleEnemyDefeated(curEnemy.spawnEntry, curEnemy.isShiny, curEnemy.gymStageIndex);
      } else {
        setEnemyHp(nextHp);
      }
    },
    [comboMult, handleEnemyDefeated, isSuperEffective, partnerColor]
  );

  const handleTriggerSignatureMove = useCallback(() => {
    if (signatureChargeRef.current < 100) return;
    const curCombat = combatRef.current;
    const curEnemy = enemyRef.current;
    const typeMult = isSuperEffective ? curCombat.superEffectiveMult : 1;
    const dmg = Math.max(10, Math.round(curCombat.clickDamage * 8 * typeMult));

    setSignatureCharge(0);
    playEvolveSound(stateRef.current.settings.soundEnabled, stateRef.current.settings.volume);
    setScreenShake(true);
    if (shakeTimeoutRef.current) window.clearTimeout(shakeTimeoutRef.current);
    shakeTimeoutRef.current = window.setTimeout(() => setScreenShake(false), 260);

    const dmgId = fxIdRef.current++;
    setFloatingDamages((prev) => [
      ...prev.slice(-6),
      { id: dmgId, x: 64, y: 42, amount: dmg, isCrit: true, isSuperEffective },
    ]);
    window.setTimeout(() => {
      setFloatingDamages((prev) => prev.filter((item) => item.id !== dmgId));
    }, 800);

    pushCombatLog(`${partnerInfo.name} usou Golpe Assinatura! -${formatNumber(dmg)}`, 'evo');

    const nextHp = curEnemy.enemyHp - dmg;
    if (nextHp <= 0) {
      handleEnemyDefeated(curEnemy.spawnEntry, curEnemy.isShiny, curEnemy.gymStageIndex);
    } else {
      setEnemyHp(nextHp);
    }
  }, [handleEnemyDefeated, isSuperEffective, partnerInfo.name, pushCombatLog]);

  const handlePetPartner = useCallback(() => {
    const curHearts = stateRef.current.affectionHearts || 0;
    if (curHearts >= 5) {
      showToast(`${partnerInfo.name} está com Afeto Máximo (5/5 ♥)! +25% XP & +15% Crítico`, false);
      return;
    }
    playCatchSound(stateRef.current.settings.soundEnabled, stateRef.current.settings.volume);
    const nextH = curHearts + 1;
    setState((prev) => ({ ...prev, affectionHearts: nextH }));
    showToast(`♥ Afeto de ${partnerInfo.name}: ${nextH}/5! (+${nextH * 5}% XP, +${nextH * 3}% Crítico)`, false);
  }, [partnerInfo.name, showToast]);

  const handleAttackClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
    const xPct = rect
      ? Math.max(15, Math.min(85, ((e.clientX - rect.left) / rect.width) * 100))
      : 50;
    const yPct = rect
      ? Math.max(20, Math.min(75, ((e.clientY - rect.top) / rect.height) * 100))
      : 48;
    triggerClickAttack(xPct, yPct);
  };

  // "Segurar para atacar": mouse/toque e teclado compartilham a MESMA
  // cadência (HOLD_ATTACK_INTERVAL_MS). O teclado ignora os repeats do
  // sistema operacional; o primeiro keydown ataca uma vez e o intervalo
  // cuida do resto, igual ao mouse segurado.
  const holdAttackStopRef = useRef<(() => void) | null>(null);
  const mouseHoldActiveRef = useRef(false);
  const keyboardHoldTrackerRef = useRef(createKeyboardHoldTracker());

  const startHoldAttack = useCallback(
    (source: 'mouse' | 'keyboard') => {
      if (holdAttackStopRef.current) return;
      holdAttackStopRef.current = startHoldAttackTimer(() => {
        if (source === 'keyboard') {
          triggerClickAttack(46 + Math.random() * 8, 44 + Math.random() * 8);
        } else {
          triggerClickAttack(66 + Math.random() * 10, 40 + Math.random() * 10, false);
        }
      });
    },
    [triggerClickAttack]
  );

  const stopHoldAttackIfIdle = useCallback(() => {
    if (mouseHoldActiveRef.current || keyboardHoldTrackerRef.current.isHolding()) return;
    holdAttackStopRef.current?.();
    holdAttackStopRef.current = null;
  }, []);

  const handleEnemyHoldStart = useCallback(() => {
    if (!(stateRef.current.settings.holdToAttack ?? true)) return;
    mouseHoldActiveRef.current = true;
    startHoldAttack('mouse');
  }, [startHoldAttack]);

  const handleEnemyHoldEnd = useCallback(() => {
    mouseHoldActiveRef.current = false;
    stopHoldAttackIfIdle();
  }, [stopHoldAttackIfIdle]);

  useEffect(() => {
    return () => {
      holdAttackStopRef.current?.();
      holdAttackStopRef.current = null;
    };
  }, []);

  const anyModalOpen =
    showPokedex ||
    showMap ||
    showWheel ||
    showTower ||
    showSkillTree ||
    showAchievements ||
    showSettings ||
    showWelcome ||
    showTour ||
    showBag ||
    hallOfFameView !== null ||
    summaryPokemonId !== null ||
    pendingGymIndex !== null;

  // Abrir modal/tour encerra o hold do teclado (nada atacando escondido).
  useEffect(() => {
    if (!anyModalOpen) return;
    keyboardHoldTrackerRef.current.clear();
    stopHoldAttackIfIdle();
  }, [anyModalOpen, stopHoldAttackIfIdle]);

  // PC Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!stateRef.current.starter) return;
      if (anyModalOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        const action = keyboardHoldTrackerRef.current.press(
          e.code,
          e.repeat,
          stateRef.current.settings.holdToAttack ?? true
        );
        if (action === 'ignore') return;
        triggerClickAttack(46 + Math.random() * 8, 44 + Math.random() * 8);
        if (action === 'attack-and-hold') startHoldAttack('keyboard');
      } else if (e.key === '1') {
        handleTriggerXAttack();
      } else if (e.key === '2') {
        handleTriggerTacticalBall();
      } else if (e.key === '3') {
        handleTriggerPayDay();
      } else if (e.key === 'q' || e.key === 'Q') {
        handleTriggerSignatureMove();
      } else if (e.key === 'e' || e.key === 'E') {
        handleActivateMega();
      } else if (e.key === 'ArrowLeft') {
        handleSelectRoute(stateRef.current.currentRouteIndex - 1);
      } else if (e.key === 'ArrowRight') {
        handleSelectRoute(stateRef.current.currentRouteIndex + 1);
      } else if (e.key === 'p' || e.key === 'P') {
        setShowPokedex(true);
      } else if (e.key === 'm' || e.key === 'M') {
        setShowMap(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      if (keyboardHoldTrackerRef.current.release(e.code)) stopHoldAttackIfIdle();
    };
    const onBlur = () => {
      keyboardHoldTrackerRef.current.clear();
      mouseHoldActiveRef.current = false;
      stopHoldAttackIfIdle();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [anyModalOpen, triggerClickAttack, handleSelectRoute, startHoldAttack, stopHoldAttackIfIdle]);

  // Accessibility Auto-Click (2 clicks/s, balanced 85% dmg, combo up to 1.4x)
  useEffect(() => {
    if (!state.starter || !state.settings.assistAutoClick) return;
    if (pendingGymIndex !== null || pendingRegionStarter !== null) return;
    const id = window.setInterval(() => {
      triggerClickAttack(66 + Math.random() * 8, 40 + Math.random() * 8, true);
    }, 500);
    return () => window.clearInterval(id);
  }, [state.starter, state.settings.assistAutoClick, pendingGymIndex, pendingRegionStarter, triggerClickAttack]);

  // Accessibility Auto-Collect Sky Bonus & Mystery Gift (after 2.5s at 75% efficiency)
  useEffect(() => {
    if (!state.settings.assistAutoCollect) return;
    if (!skyEvent && !mysteryGiftReady) return;
    const t = window.setTimeout(() => {
      if (skyEvent) handleClickSkyEvent(0.75);
      if (mysteryGiftReady) handleClaimMysteryGift();
    }, 2500);
    return () => window.clearTimeout(t);
  }, [state.settings.assistAutoCollect, skyEvent, mysteryGiftReady]);

  // Squad Handlers
  const handleClaimMysteryGift = () => {
    if (!mysteryGiftReady) return;
    setMysteryGiftReady(false);
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    const roll = Math.random();
    if (roll < 0.45) {
      const bonusMoney = Math.max(300, Math.round(combat.totalDps * 45));
      setState((prev) => ({
        ...prev,
        money: prev.money + bonusMoney,
        stats: {
          ...prev.stats,
          totalMoneyEarned: prev.stats.totalMoneyEarned + bonusMoney,
          runMoneyEarned: prev.stats.runMoneyEarned + bonusMoney,
        },
      }));
      showToast(`🎁 Presente Misterioso: +₽ ${formatNumber(bonusMoney)}!`, true);
    } else if (roll < 0.8) {
      setState((prev) => ({ ...prev, questPoints: prev.questPoints + 12 }));
      showToast('🎁 Presente Misterioso: +12 Quest Points!', true);
    } else {
      const items: HeldItemId[] = ['charcoal', 'mystic-water', 'magnet', 'lucky-egg'];
      const picked = items[Math.floor(Math.random() * items.length)];
      setState((prev) => ({
        ...prev,
        ownedHeldItems: {
          ...prev.ownedHeldItems,
          [picked]: (prev.ownedHeldItems?.[picked] || 0) + 1,
        },
      }));
      showToast(`🎁 Presente Misterioso: +1 Item (${picked})!`, true);
    }
  };

  // Base em ₽ dos prêmios de dinheiro da roleta (a UI usa o mesmo valor
  // para mostrar o total do lote no resumo).
  const wheelMoneyBase = Math.max(250, Math.round(combat.totalDps * 120));

  const handleWheelResult = (
    reward: WheelReward,
    usedQp: boolean,
    opts?: { alreadyCharged?: boolean; silent?: boolean; skipBuff?: boolean }
  ) => {
    const now = Date.now();
    const charge = (prev: GameState): GameState =>
      opts?.alreadyCharged
        ? prev
        : usedQp
          ? { ...prev, questPoints: Math.max(0, prev.questPoints - WHEEL_QP_COST) }
          : { ...prev, freeSpinReadyAt: now + 120000 };
    const playSound = (fn: (enabled: boolean, volume: number) => void) => {
      if (!opts?.silent) fn(state.settings.soundEnabled, state.settings.volume);
    };

    switch (reward.type) {
      case 'frenzy':
        playSound(playEventSound);
        setState(charge);
        if (!opts?.skipBuff) {
          setActiveBuffs((prev) => [
            ...prev,
            { id: `wheel-${now}`, label: '🔥 Roleta 3x Dano', type: 'frenzy', multiplier: 3, expiresAt: now + 30000 },
          ]);
        }
        break;
      case 'money':
      case 'money_jackpot': {
        playSound(playCoinSound);
        const base = wheelMoneyBase;
        const gain = reward.type === 'money_jackpot' ? base * 3 : base;
        setState((prev) => {
          const charged = charge(prev);
          return {
            ...charged,
            money: charged.money + gain,
            stats: {
              ...charged.stats,
              totalMoneyEarned: charged.stats.totalMoneyEarned + gain,
              runMoneyEarned: charged.stats.runMoneyEarned + gain,
            },
          };
        });
        break;
      }
      case 'qp':
        playSound(playCoinSound);
        setState((prev) => {
          const charged = charge(prev);
          return { ...charged, questPoints: charged.questPoints + 25 };
        });
        break;
      case 'egg':
        playSound(playCatchSound);
        setState((prev) => {
          const charged = charge(prev);
          const full = charged.incubatingEggs.length >= charged.eggSlots;
          return {
            ...charged,
            incubatingEggs: full ? charged.incubatingEggs : [...charged.incubatingEggs, createEgg('raro')],
            questPoints: full ? charged.questPoints + 30 : charged.questPoints,
          };
        });
        break;
      case 'shiny_boost':
        // Agora é sorte shiny de verdade: 8x chance por 60s.
        playSound(playEvolveSound);
        setState(charge);
        if (!opts?.skipBuff) {
          setActiveBuffs((prev) => [
            ...prev,
            { id: `wheel-shiny-${now}`, label: '✨ Sorte Shiny 8x', type: 'shiny', multiplier: 8, expiresAt: now + 60000 },
          ]);
        }
        break;
      case 'rare_candy':
        playSound(playEventSound);
        setState((prev) => {
          const charged = charge(prev);
          return { ...charged, rareCandies: (charged.rareCandies || 0) + 2 };
        });
        break;
      case 'shards': {
        playSound(playCoinSound);
        const shardTypes = ['fogo', 'agua', 'planta', 'eletrico', 'psiquico', 'pedra'] as const;
        const picked = shardTypes[Math.floor(Math.random() * shardTypes.length)];
        setState((prev) => {
          const charged = charge(prev);
          return {
            ...charged,
            shards: { ...charged.shards, [picked]: (charged.shards?.[picked] || 0) + 5 },
          };
        });
        break;
      }
      case 'master_ball':
        playSound(playBadgeFanfare);
        setState((prev) => {
          const charged = charge(prev);
          return { ...charged, masterBallCharges: charged.masterBallCharges + 1 };
        });
        break;
      case 'heal':
        playSound(playEvolveSound);
        setState((prev) => ({ ...charge(prev), partnerHpFraction: 1 }));
        break;
      case 'rayquaza_shiny': {
        playSound(playBadgeFanfare);
        const alreadyShiny = (stateRef.current.shinySpecies[384] || 0) > 0;
        setState((prev) => grantShinyRayquaza(charge(prev)).state);
        if (!opts?.silent) {
          showToast(
            alreadyShiny
              ? '🐉✨ Rayquaza Shiny repetido! Convertido em +150 QP, +3 Rare Candies e +1 Master Ball!'
              : '🐉✨ JACKPOT! Você ganhou um RAYQUAZA SHINY! Equipe-o no time/parceiro!',
            true
          );
        }
        return;
      }
    }
    if (!opts?.silent) showToast(`Roleta: ${reward.label}!`, true);
  };

  // Giros múltiplos: o lote inteiro é cobrado no início (QP ganhos no meio
  // do lote não financiam giros do próprio lote) e os prêmios são aplicados
  // ao final da animação rápida, reaproveitando handleWheelResult.
  const handleWheelBatchStart = (count: number): boolean => {
    const spins = clampWheelBatchCount(count, state.questPoints);
    if (spins !== count || spins < 1) return false;
    const cost = spins * WHEEL_QP_COST;
    setState((prev) => ({ ...prev, questPoints: Math.max(0, prev.questPoints - cost) }));
    return true;
  };

  const handleWheelBatchResult = (rewards: WheelReward[]) => {
    if (rewards.length === 0) return;
    const now = Date.now();
    // Buffs temporários repetidos viram DURAÇÃO somada num buff só
    // (Frenesi 3x por 30s x N; Sorte Shiny 8x por 60s x N). No giro avulso
    // cada buff empilha multiplicando, mas num lote de até 100 isso viraria
    // 3^16 de dano — duração somada preserva o valor sem quebrar o jogo.
    const frenzyCount = rewards.filter((r) => r.type === 'frenzy').length;
    const shinyCount = rewards.filter((r) => r.type === 'shiny_boost').length;
    for (const reward of rewards) {
      if (reward.type === 'frenzy' || reward.type === 'shiny_boost') continue;
      handleWheelResult(reward, true, { alreadyCharged: true, silent: true });
    }
    if (frenzyCount > 0 || shinyCount > 0) {
      setActiveBuffs((prev) => [
        ...prev,
        ...(frenzyCount > 0
          ? [{
              id: `wheel-batch-${now}`,
              label: `🔥 Roleta 3x Dano (${30 * frenzyCount}s)`,
              type: 'frenzy' as const,
              multiplier: 3,
              expiresAt: now + 30000 * frenzyCount,
            }]
          : []),
        ...(shinyCount > 0
          ? [{
              id: `wheel-batch-shiny-${now}`,
              label: `✨ Sorte Shiny 8x (${60 * shinyCount}s)`,
              type: 'shiny' as const,
              multiplier: 8,
              expiresAt: now + 60000 * shinyCount,
            }]
          : []),
      ]);
    }
    const hasJackpot = rewards.some((r) => r.jackpot);
    if (hasJackpot) {
      playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
      showToast('🐉✨ JACKPOT no lote! RAYQUAZA SHINY entre os prêmios!', true);
    } else {
      playCoinSound(state.settings.soundEnabled, state.settings.volume);
      showToast(`🎡 Roleta x${rewards.length}: prêmios aplicados! Veja o resumo.`, true);
    }
  };

  const handleEquipBestSquad = () => {
    const caughtIds = Object.keys(state.capturedSpecies)
      .map(Number)
      .filter((id) => state.capturedSpecies[id] > 0);
    const ranked = caughtIds
      .map((id) => ({
        id,
        power: getSquadMemberPower(
          id,
          state.squadLevels[id] || 1,
          state.evolvedSquadIds || [],
          state.equippedHeldItems,
          (state.shinySpecies[id] || 0) > 0
        ),
      }))
      .sort((a, b) => b.power - a.power)
      .slice(0, combat.maxSquadSlots)
      .map((x) => x.id);
    setState((prev) => ({ ...prev, squad: ranked }));
    showToast(`Melhor time (${ranked.length} Pokémon) equipado!`, false);
  };

  const handleToggleSquadMember = (pokemonId: number) => {
    setState((prev) => {
      if (prev.squad.includes(pokemonId)) {
        return { ...prev, squad: prev.squad.filter((id) => id !== pokemonId) };
      }
      if (prev.squad.length >= combat.maxSquadSlots) return prev;
      return {
        ...prev,
        squad: [...prev.squad, pokemonId],
        squadLevels: {
          ...prev.squadLevels,
          [pokemonId]: prev.squadLevels[pokemonId] || 1,
        },
      };
    });
  };

  const handleEquipHeldItem = (pokemonId: number, itemId: HeldItemId | null) => {
    setState((prev) => equipHeldItem(prev, pokemonId, itemId));
  };

  const handleStartResearch = (researchId: string) => {
    setState((prev) => ({
      ...prev,
      activeResearch: { id: researchId, progress: 0 },
    }));
  };

  const handleWinTowerFloor = (bpEarned: number) => {
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      battlePoints: prev.battlePoints + bpEarned,
      towerFloor: (prev.towerFloor || 1) + 1,
    }));
    showToast(`Andar da Torre vencido! +${bpEarned} BP!`, true);
  };

  const handleBuyHeldItem = (itemId: HeldItemId, cost: number) => {
    if (state.battlePoints < cost) return;
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      battlePoints: prev.battlePoints - cost,
      ownedHeldItems: {
        ...prev.ownedHeldItems,
        [itemId]: (prev.ownedHeldItems?.[itemId] || 0) + 1,
      },
    }));
  };

  const handleBuyVitamin = (kind: 'protein' | 'carbos', cost: number) => {
    if (state.battlePoints < cost) return;
    playEvolveSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      battlePoints: prev.battlePoints - cost,
      vitamins: {
        ...prev.vitamins,
        [kind]: (prev.vitamins?.[kind] || 0) + 1,
      },
    }));
  };

  const handleUseRareCandy = () => {
    if ((state.rareCandies || 0) < 1 || !state.starter) return;
    const curPreviewPid =
      state.activePartnerId ||
      getStarterEvolutionId(state.starter, state.starterLevel);
    const nextLvl = state.starterLevel + 1;
    const previewEvo = resolvePartnerEvolution(curPreviewPid, nextLvl);

    setState((prev) => {
      const curPid =
        prev.activePartnerId ||
        (prev.starter ? getStarterEvolutionId(prev.starter, prev.starterLevel) : 4);
      const evo = resolvePartnerEvolution(curPid, nextLvl);
      const nextPartner = evo.toId;
      const nextSquad =
        evo.evolved && curPid !== nextPartner && prev.squad.includes(curPid)
          ? prev.squad.map((id) => (id === curPid ? nextPartner : id))
          : prev.squad;
      const nextCaptured = evo.evolved
        ? { ...prev.capturedSpecies, [nextPartner]: (prev.capturedSpecies[nextPartner] || 0) + 1 }
        : prev.capturedSpecies;
      const nextSeen = evo.evolved
        ? { ...prev.seenSpecies, [nextPartner]: 1 }
        : prev.seenSpecies;
      return {
        ...prev,
        rareCandies: Math.max(0, (prev.rareCandies || 0) - 1),
        starterLevel: nextLvl,
        activePartnerId: nextPartner,
        squad: nextSquad,
        capturedSpecies: nextCaptured,
        seenSpecies: nextSeen,
        squadLevels: { ...prev.squadLevels, [nextPartner]: nextLvl },
        squadXp: { ...(prev.squadXp || {}), [nextPartner]: prev.starterXp },
      };
    });

    if (previewEvo.evolved) {
      playEvolveSound(state.settings.soundEnabled, state.settings.volume);
      const fromName = getPokemonById(previewEvo.fromId).name;
      const toName = getPokemonById(previewEvo.toId).name;
      setEvolutionCelebration({ fromName, toName, toId: previewEvo.toId });
      window.setTimeout(() => setEvolutionCelebration(null), 2800);
      showToast(`🍬 Rare Candy! ${fromName} evoluiu para ${toName} no Nv.${nextLvl}!`, true);
    } else {
      playEventSound(state.settings.soundEnabled, state.settings.volume);
      showToast(`🍬 Rare Candy usado! Parceiro subiu para Nv.${nextLvl}!`, false);
    }
  };

  const handleUpgradeSquadMember = (pokemonId: number) => {
    const curLvl = state.squadLevels[pokemonId] || 1;
    const cost = getSquadUpgradeCost(curLvl, combat.shopDiscount);
    if (state.money < cost) return;
    const nextLvl = curLvl + 1;
    const evo = SQUAD_EVOLUTIONS[pokemonId];
    const willEvolve = evo && nextLvl >= evo.level && !state.squad.includes(evo.toId);

    if (willEvolve) {
      playEvolveSound(state.settings.soundEnabled, state.settings.volume);
      const fromName = getPokemonById(pokemonId).name;
      const toName = getPokemonById(evo.toId).name;
      setEvolutionCelebration({ fromName, toName, toId: evo.toId });
      window.setTimeout(() => setEvolutionCelebration(null), 2800);
      showToast(`Parabéns! Seu ${fromName} evoluiu para ${toName}!`, true);
    } else {
      playCoinSound(state.settings.soundEnabled, state.settings.volume);
    }

    setState((prev) => {
      const isPartner = prev.activePartnerId === pokemonId;
      if (!willEvolve) {
        return {
          ...prev,
          money: prev.money - cost,
          squadLevels: { ...prev.squadLevels, [pokemonId]: nextLvl },
          starterLevel: isPartner ? nextLvl : prev.starterLevel,
          starterXp: isPartner ? 0 : prev.starterXp,
        };
      }
      const nextSquad = prev.squad.map((id) => (id === pokemonId ? evo.toId : id));
      const nextLevels = { ...prev.squadLevels, [evo.toId]: nextLvl };
      const nextXp = { ...(prev.squadXp || {}), [evo.toId]: prev.squadXp?.[pokemonId] || 0 };
      const nextHeld = { ...(prev.equippedHeldItems || {}), [evo.toId]: prev.equippedHeldItems?.[pokemonId] || null };
      const nextEvolved = prev.evolvedSquadIds.includes(evo.toId)
        ? prev.evolvedSquadIds
        : [...prev.evolvedSquadIds, evo.toId];
      return {
        ...prev,
        money: prev.money - cost,
        squad: nextSquad,
        squadLevels: nextLevels,
        squadXp: nextXp,
        equippedHeldItems: nextHeld,
        evolvedSquadIds: nextEvolved,
        activePartnerId: isPartner ? evo.toId : prev.activePartnerId,
        starterLevel: isPartner ? nextLvl : prev.starterLevel,
        starterXp: isPartner ? 0 : prev.starterXp,
        seenSpecies: { ...prev.seenSpecies, [evo.toId]: 1 },
        capturedSpecies: {
          ...prev.capturedSpecies,
          [evo.toId]: (prev.capturedSpecies[evo.toId] || 0) + 1,
        },
      };
    });
  };

  const handleUpgradeAutoClicker = () => {
    const curLvl = state.autoClickerLevel || 0;
    const cost = getAutoClickerUpgradeCost(curLvl, combat.shopDiscount);
    if (state.money < cost) return;
    playEventSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - cost,
      autoClickerLevel: (prev.autoClickerLevel || 0) + 1,
    }));
    showToast(
      curLvl === 0
        ? '⚡ Auto-Ataque do Time desbloqueado! Seus Pokémon agora atacam sozinhos!'
        : `⚡ Auto-Ataque aprimorado para Nv.${curLvl + 1}!`,
      true
    );
  };

  const handleUnlockSquadSlot = (nextSlotNumber: number) => {
    const cost = getSquadSlotUnlockCost(nextSlotNumber);
    if (!cost || state.money < cost || (state.unlockedSquadSlots || 2) >= nextSlotNumber) return;
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - cost,
      unlockedSquadSlots: nextSlotNumber,
    }));
    showToast(`🎉 ${nextSlotNumber}º Slot do Time Ativo desbloqueado!`, true);
  };

  // Egg & Quest Handlers
  const handleBuyEgg = (rarity: EggRarity) => {
    const tpl = EGG_TEMPLATES[rarity];
    if (
      state.questPoints < tpl.qpCost ||
      state.incubatingEggs.length >= state.eggSlots
    ) {
      return;
    }
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      questPoints: prev.questPoints - tpl.qpCost,
      incubatingEggs: [...prev.incubatingEggs, createEgg(rarity)],
    }));
  };

  const handleHatchEgg = (uid: string) => {
    const egg = state.incubatingEggs.find((e) => e.uid === uid);
    if (!egg || egg.progress < egg.requiredKills) return;
    const hatchedId = egg.pool[Math.floor(Math.random() * egg.pool.length)];
    const hatchedShiny = Math.random() < combat.shinyChance * 5;
    const info = getPokemonById(hatchedId);

    playEvolveSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      incubatingEggs: prev.incubatingEggs.filter((e) => e.uid !== uid),
      hatchedAttackBonus: prev.hatchedAttackBonus + 0.02,
      seenSpecies: { ...prev.seenSpecies, [hatchedId]: 1 },
      capturedSpecies: {
        ...prev.capturedSpecies,
        [hatchedId]: (prev.capturedSpecies[hatchedId] || 0) + 1,
      },
      shinySpecies: hatchedShiny
        ? { ...prev.shinySpecies, [hatchedId]: (prev.shinySpecies[hatchedId] || 0) + 1 }
        : prev.shinySpecies,
      stats: {
        ...prev.stats,
        totalEggsHatched: prev.stats.totalEggsHatched + 1,
        totalCaptured: prev.stats.totalCaptured + 1,
        totalShiniesCaught: prev.stats.totalShiniesCaught + (hatchedShiny ? 1 : 0),
      },
    }));
    showToast(
      `Ovo chocou! Nasceu ${info.name}${hatchedShiny ? ' SHINY ✨' : ''} (+2% Ataque!)`,
      hatchedShiny
    );
  };

  const handleClaimQuest = (uid: string) => {
    const q = state.activeQuests.find((item) => item.uid === uid);
    if (!q || q.progress < q.target) return;
    const gainedQp = Math.round(q.rewardQp * combat.qpMultiplier);
    playCoinSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      questPoints: prev.questPoints + gainedQp,
      activeQuests: prev.activeQuests.map((item) =>
        item.uid === uid ? generateQuest(prev.unlockedRouteIndex) : item
      ),
      stats: {
        ...prev.stats,
        totalQuestsCompleted: prev.stats.totalQuestsCompleted + 1,
      },
    }));
    showToast(`Missão concluída! +${gainedQp} QP recebidos!`, false);
  };

  const handleBuyMasterBall = () => {
    if (state.questPoints < 80) return;
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      questPoints: prev.questPoints - 80,
      masterBallCharges: prev.masterBallCharges + 1,
    }));
    showToast('Master Ball adquirida! Próximo Pokémon selvagem = 100% captura!', true);
  };

  const handleBuyEggSlot = () => {
    const cost = 100 * state.eggSlots;
    if (state.eggSlots >= 3 || state.questPoints < cost) return;
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      questPoints: prev.questPoints - cost,
      eggSlots: prev.eggSlots + 1,
    }));
  };

  const handleUseEvolutionStone = (fromId: number, toId: number) => {
    if (state.questPoints < 45 || (state.capturedSpecies[fromId] || 0) === 0) return;
    const toInfo = getPokemonById(toId);
    playEvolveSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => applySquadEvolution(prev, fromId, toId, { questPointsCost: 45 }));
    showToast(`${toInfo.name} evoluído e registrado na Pokédex!`, false);
  };

  const handleTrainPartnerBulk = (count: number, totalCost: number) => {
    if (count <= 0 || state.money < totalCost) return;
    const xpPreview = applyXpToPartner(state.starterLevel, state.starterXp, 20 * count);
    const curPreviewPid =
      state.activePartnerId ||
      (state.starter ? getStarterEvolutionId(state.starter, state.starterLevel) : 4);
    const previewEvo = resolvePartnerEvolution(curPreviewPid, xpPreview.level);

    setState((prev) => {
      const xpRes = applyXpToPartner(prev.starterLevel, prev.starterXp, 20 * count);
      const curPid =
        prev.activePartnerId ||
        (prev.starter ? getStarterEvolutionId(prev.starter, prev.starterLevel) : 4);
      const evo = resolvePartnerEvolution(curPid, xpRes.level);
      const nextPid = evo.toId;
      const nextSquad =
        evo.evolved && curPid !== nextPid && prev.squad.includes(curPid)
          ? prev.squad.map((id) => (id === curPid ? nextPid : id))
          : prev.squad;
      const nextCaptured = evo.evolved
        ? { ...prev.capturedSpecies, [nextPid]: (prev.capturedSpecies[nextPid] || 0) + 1 }
        : prev.capturedSpecies;
      const nextSeen = evo.evolved
        ? { ...prev.seenSpecies, [nextPid]: 1 }
        : prev.seenSpecies;
      return {
        ...prev,
        money: prev.money - totalCost,
        partnerTrainLevel: prev.partnerTrainLevel + count,
        starterLevel: xpRes.level,
        starterXp: xpRes.xp,
        activePartnerId: nextPid,
        squad: nextSquad,
        capturedSpecies: nextCaptured,
        seenSpecies: nextSeen,
        squadLevels: { ...prev.squadLevels, [nextPid]: xpRes.level },
        squadXp: { ...(prev.squadXp || {}), [nextPid]: xpRes.xp },
      };
    });
    if (previewEvo.evolved) {
      playEvolveSound(state.settings.soundEnabled, state.settings.volume);
      const fromName = getPokemonById(previewEvo.fromId).name;
      const toName = getPokemonById(previewEvo.toId).name;
      setEvolutionCelebration({ fromName, toName, toId: previewEvo.toId });
      window.setTimeout(() => setEvolutionCelebration(null), 2800);
      showToast(`Parabéns! Seu ${fromName} evoluiu para ${toName}!`, true);
    } else {
      playCoinSound(state.settings.soundEnabled, state.settings.volume);
    }
  };

  const handleBuyHelperBulk = (helperId: string, count: number, totalCost: number) => {
    if (count <= 0 || state.money < totalCost) return;
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - totalCost,
      helpers: { ...prev.helpers, [helperId]: (prev.helpers[helperId] || 0) + count },
    }));
  };

  const handleBuyOrEquipPokeball = (ball: PokeballTier) => {
    if (state.ownedPokeballs.includes(ball.id)) {
      setState((prev) => ({ ...prev, equippedPokeball: ball.id }));
      return;
    }
    if (state.money < ball.cost) return;
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - ball.cost,
      ownedPokeballs: [...prev.ownedPokeballs, ball.id],
      equippedPokeball: ball.id,
    }));
  };

  const handleBuyUpgrade = (upgradeId: string) => {
    const upg = SPECIAL_UPGRADES.find((u) => u.id === upgradeId);
    if (!upg || state.purchasedUpgrades.includes(upgradeId)) return;
    if (state.money < upg.cost) return;
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - upg.cost,
      purchasedUpgrades: [...prev.purchasedUpgrades, upgradeId],
    }));
  };

  const handleBuySkillNode = (nodeId: string) => {
    const node = SKILL_TREE_NODES.find((n) => n.id === nodeId);
    if (!node || !canBuySkillNode(state, nodeId)) return;
    const rank = state.skillTree[nodeId] || 0;
    playEvolveSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      masterPoints: prev.masterPoints - node.cost,
      skillTree: { ...prev.skillTree, [nodeId]: rank + 1 },
    }));
  };

  const resetTransientCombatState = () => {
    gymTimerRef.current = null;
    setGymTimer(null);
    setParalyzedSlotIndex(null);
    setActiveBuffs([]);
    setActiveSkills({
      xAttackUntil: 0,
      xAttackCdUntil: 0,
      tacticalBallArmed: false,
      tacticalBallCdUntil: 0,
      payDayUntil: 0,
      payDayCdUntil: 0,
    });
    setComboMult(1.0);
    megaTransformTokenRef.current += 1;
    megaTransformingPartnerIdRef.current = null;
    setMegaTransforming(false);
    setMegaActivation(null);
    setMegaGauge(0);
    setFeverPct(0);
    feverActiveUntilRef.current = 0;
    setFeverActiveUntil(0);
    setSkyEvent(null);
    setFloatingDamages([]);
    setParticles([]);
    setProjectiles([]);
  };

  const handleConfirmRebirth = () => {
    const gainedMp = calculateRebirthPoints(state);
    if (gainedMp <= 0) return;
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    resetTransientCombatState();
    setState((prev) => createStateAfterRebirth(prev, gainedMp));
    spawnEnemyForRoute(0, 0);
    showToast(`Rebirth concluído! +${gainedMp} Pontos de Mestre ganhos!`, true);
  };

  // Bag / Crafting / Berry Farm / Expedition Handlers
  const handleBuyEvolutionStone = (stoneId: EvolutionStoneId) => {
    const def = EVOLUTION_STONES.find((s) => s.id === stoneId);
    if (!def || state.questPoints < def.qpCost) return;
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      questPoints: prev.questPoints - def.qpCost,
      stones: { ...prev.stones, [stoneId]: (prev.stones?.[stoneId] || 0) + 1 },
    }));
    showToast(`Comprou 1x ${def.name}!`, false);
  };

  const handleUseEvolutionStoneWithStock = (
    stoneId: EvolutionStoneId,
    fromId: number,
    toId: number
  ) => {
    if ((state.stones?.[stoneId] || 0) < 1) return;
    playEvolveSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => applySquadEvolution(prev, fromId, toId, { stoneId }));
    showToast(`${getPokemonById(fromId).name} evoluiu para ${getPokemonById(toId).name}!`, true);
  };

  const handleBuyMegaStone = (stoneId: string) => {
    const stone = MEGA_STONES.find((m) => m.id === stoneId);
    if (!stone || stone.stoneFree) return;
    if ((state.ownedMegaStones || []).includes(stoneId)) return;
    if (state.money < stone.cost || state.questPoints < stone.qpCost) return;
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - stone.cost,
      questPoints: prev.questPoints - stone.qpCost,
      ownedMegaStones: [...(prev.ownedMegaStones || []), stoneId],
    }));
    showToast(`🧬 ${stone.name} adquirida! Equipe ${getPokemonById(stone.basePokemonId).name} como Parceiro para Mega Evoluir!`, true);
  };

  const handleActivateMega = () => {
    if (!previewMegaStone || !canMegaEvolve) return;
    if (megaTransforming) return;
    const partnerAtActivation = previewPartnerId;
    const stoneAtActivation = previewMegaStone;
    const now = Date.now();
    const currentActiveStone = getActiveMegaStone(
      megaActivationRef.current,
      partnerAtActivation,
      state.ownedMegaStones || [],
      state.capturedSpecies,
      now
    );
    if (adminMode && currentActiveStone) {
      setMegaActivation(null);
      setMegaGauge(100);
      setMegaDetransforming(true);
      window.setTimeout(() => setMegaDetransforming(false), 750);
      showToast(`🧬 ${currentActiveStone.megaName} desativado (Modo ADM).`, false);
      return;
    }
    if (!adminMode && (megaGauge < 100 || currentActiveStone)) return;
    if (!adminMode) setMegaGauge(0);
    const token = megaTransformTokenRef.current + 1;
    megaTransformTokenRef.current = token;
    megaTransformingPartnerIdRef.current = partnerAtActivation;
    setMegaTransforming(true);
    playEvolveSound(state.settings.soundEnabled, state.settings.volume);
    const durationMs = adminMode
      ? 365 * 86_400_000
      : (30 + (combat.megaDurationBonusSec || 0)) * 1000;
    const reducedMotion =
      state.settings.reducedMotion ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const transformMs = reducedMotion ? 260 : 1800;
    const revealMs = reducedMotion ? 40 : 680;
    const stillSamePartner = () => {
      if (megaTransformTokenRef.current !== token) return false;
      const cur = stateRef.current;
      const curPartnerId =
        cur.activePartnerId ||
        (cur.starter ? getStarterEvolutionId(cur.starter, cur.starterLevel) : 4);
      return curPartnerId === partnerAtActivation;
    };
    // Troca o sprite enquanto a esfera opaca cobre o Pokémon; a quebra revela a mega forma.
    window.setTimeout(() => {
      if (!stillSamePartner()) return;
      const endAt = Date.now() + durationMs;
      setMegaActivation(createMegaActivation(partnerAtActivation, stoneAtActivation, endAt));
      if (adminMode) setMegaGauge(100);
      setState((prev) => ({
        ...prev,
        achievements: prev.achievements.includes('mega-evolve-1')
          ? prev.achievements
          : [...prev.achievements, 'mega-evolve-1'],
      }));
    }, revealMs);
    window.setTimeout(() => {
      if (megaTransformTokenRef.current !== token) return;
      megaTransformingPartnerIdRef.current = null;
      setMegaTransforming(false);
      if (!stillSamePartner()) return;
      showToast(
        adminMode
          ? `🧬 ${stoneAtActivation.megaName} ativado em Modo Infinito (ADM)!`
          : `🧬 ${stoneAtActivation.megaName} despertou! (${stoneAtActivation.damageMult}x Dano por ${Math.round(durationMs / 1000)}s)`,
        true
      );
    }, transformMs);
  };

  // Troca de parceiro centralizada: bloqueada durante a mega evolução
  // (inclusive no ADM), com feedback claro ao jogador.
  const handleSelectPartner = (id: number): boolean => {
    if (id === previewPartnerId) return true;
    if (
      isPartnerSwitchBlockedByMega({
        activation: megaActivationRef.current,
        transformingPartnerId: megaTransformingPartnerIdRef.current,
        currentPartnerId: previewPartnerId,
        nextPartnerId: id,
      })
    ) {
      showToast('🧬 Não é possível trocar de parceiro durante a Mega Evolução!', false);
      return false;
    }
    setState((prev) => syncPartnerSquadState({ ...prev, activePartnerId: id }));
    showToast(`${getPokemonById(id).name} definido como Parceiro ativo!`, false);
    return true;
  };

  const handleSelectRegionalStarter = (region: RegionId, pokemonId: number) => {
    const info = getPokemonById(pokemonId);
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => {
      const nextClaimed = prev.claimedRegionStarters?.includes(region)
        ? prev.claimedRegionStarters
        : [...(prev.claimedRegionStarters || ['kanto']), region];
      const maxSlots = Math.min(7, Math.max(2, prev.unlockedSquadSlots || 2) + ((prev.skillTree['e-3'] || 0) > 0 ? 1 : 0));
      const nextSquad =
        !prev.squad.includes(pokemonId) && prev.squad.length < maxSlots
          ? [...prev.squad, pokemonId]
          : prev.squad;
      return {
        ...prev,
        claimedRegionStarters: nextClaimed,
        seenSpecies: { ...prev.seenSpecies, [pokemonId]: 1 },
        capturedSpecies: {
          ...prev.capturedSpecies,
          [pokemonId]: (prev.capturedSpecies[pokemonId] || 0) + 1,
        },
        squad: nextSquad,
        squadLevels: { ...prev.squadLevels, [pokemonId]: Math.max(5, prev.squadLevels[pokemonId] || 1) },
      };
    });
    setPendingRegionStarter(null);
    showToast(`🌟 ${info.name} juntou-se à sua jornada em ${region === 'johto' ? 'Johto' : 'Hoenn'}!`, true);
  };

  const handleActivateAdminMode = () => {
    setState((prev) => {
      const allCaptured: Record<number, number> = { ...prev.capturedSpecies };
      const allSeen: Record<number, number> = { ...prev.seenSpecies };
      for (const p of KANTO_POKEDEX) {
        allSeen[p.id] = 1;
        allCaptured[p.id] = Math.max(1, allCaptured[p.id] || 0);
      }
      const allBadges = KANTO_ROUTES.filter((r) => r.isGym).map((r) => r.id);
      return {
        ...prev,
        starter: prev.starter ?? 'charmander',
        activePartnerId: prev.activePartnerId ?? 6,
        starterLevel: Math.max(prev.starterLevel, 50),
        money: 1e30,
        questPoints: 999999,
        battlePoints: 99999,
        masterPoints: 999,
        rareCandies: 999,
        masterBallCharges: 99,
        unlockedSquadSlots: 6,
        autoClickerLevel: Math.max(prev.autoClickerLevel || 0, 10),
        unlockedRouteIndex: KANTO_ROUTES.length - 1,
        badges: allBadges,
        ownedPokeballs: POKEBALL_TIERS.map((b) => b.id),
        purchasedUpgrades: SPECIAL_UPGRADES.map((u) => u.id),
        ownedMegaStones: MEGA_STONES.map((m) => m.id),
        seenSpecies: allSeen,
        capturedSpecies: allCaptured,
        claimedRegionStarters: ['kanto', 'johto', 'hoenn'],
      };
    });
    setAdminMode(true);
    setMegaGauge(100);
  };

  const handleCraftHeldItem = (
    itemId: HeldItemId,
    shardId: ElementShardId,
    shardCost: number,
    moneyCost: number
  ) => {
    if ((state.shards?.[shardId] || 0) < shardCost || state.money < moneyCost) return;
    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - moneyCost,
      shards: { ...prev.shards, [shardId]: Math.max(0, (prev.shards?.[shardId] || 0) - shardCost) },
      ownedHeldItems: {
        ...prev.ownedHeldItems,
        [itemId]: (prev.ownedHeldItems?.[itemId] || 0) + 1,
      },
    }));
    showToast(`🔨 Item forjado com sucesso!`, true);
  };

  const handleBuyBerrySeed = (berryId: BerryId) => {
    const def = BERRIES[berryId];
    if (state.money < def.seedCost) return;
    playCoinSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      money: prev.money - def.seedCost,
      berrySeeds: { ...prev.berrySeeds, [berryId]: (prev.berrySeeds?.[berryId] || 0) + 1 },
    }));
  };

  const handlePlantBerry = (plotIndex: number, berryId: BerryId) => {
    if ((state.berrySeeds?.[berryId] || 0) < 1) return;
    const def = BERRIES[berryId];
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      berrySeeds: {
        ...prev.berrySeeds,
        [berryId]: Math.max(0, (prev.berrySeeds?.[berryId] || 0) - 1),
      },
      berryPlots: (prev.berryPlots || []).map((pl) =>
        pl.plotIndex === plotIndex
          ? { ...pl, berryId, plantedAt: Date.now(), growSeconds: def.growSeconds }
          : pl
      ),
    }));
  };

  const handleHarvestBerry = (plotIndex: number) => {
    const plot = (state.berryPlots || []).find((p) => p.plotIndex === plotIndex);
    if (!plot || !plot.berryId) return;
    const berryId = plot.berryId;
    const mutation = Math.random() < 0.15;
    playEventSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      berrySeeds: {
        ...prev.berrySeeds,
        [berryId]: (prev.berrySeeds?.[berryId] || 0) + 2,
        ...(mutation ? { starf: (prev.berrySeeds?.starf || 0) + 1 } : {}),
      },
      berryPlots: (prev.berryPlots || []).map((pl) =>
        pl.plotIndex === plotIndex ? { ...pl, berryId: null, plantedAt: 0 } : pl
      ),
    }));
    showToast(
      mutation
        ? `🌱 Colheu ${BERRIES[berryId].name} (+2 sementes) + Mutação Starf Berry!`
        : `🌱 Colheu ${BERRIES[berryId].name} (+2 sementes)!`,
      mutation
    );
  };

  const handleStartExpedition = (missionId: string, pokemonId: number) => {
    const mission = EXPEDITION_MISSIONS.find((m) => m.id === missionId);
    if (!mission || (state.activeExpeditions || []).length >= 3) return;
    const now = Date.now();
    playEventSound(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      activeExpeditions: [
        ...(prev.activeExpeditions || []),
        {
          uid: `exp-${now}-${pokemonId}`,
          missionId,
          pokemonId,
          startedAt: now,
          endsAt: now + mission.durationSeconds * 1000,
        },
      ],
    }));
    showToast(`🧭 ${getPokemonById(pokemonId).name} partiu em expedição!`, false);
  };

  const handleClaimExpedition = (uid: string) => {
    const exp = (state.activeExpeditions || []).find((e) => e.uid === uid);
    if (!exp || Date.now() < exp.endsAt) return;
    const qpGain = exp.missionId === 'exp-mansion' ? 55 : exp.missionId === 'exp-seafoam' ? 28 : 12;
    const shardGain = exp.missionId === 'exp-mansion' ? 12 : exp.missionId === 'exp-seafoam' ? 7 : 4;
    const shardKey: ElementShardId =
      exp.missionId === 'exp-seafoam' ? 'agua' : exp.missionId === 'exp-mansion' ? 'psiquico' : 'pedra';
    const stoneDrop =
      exp.missionId === 'exp-mansion' || Math.random() < 0.45
        ? EVOLUTION_STONES[Math.floor(Math.random() * EVOLUTION_STONES.length)].id
        : null;

    playBadgeFanfare(state.settings.soundEnabled, state.settings.volume);
    setState((prev) => ({
      ...prev,
      questPoints: prev.questPoints + qpGain,
      shards: { ...prev.shards, [shardKey]: (prev.shards?.[shardKey] || 0) + shardGain },
      stones: stoneDrop
        ? { ...prev.stones, [stoneDrop]: (prev.stones?.[stoneDrop] || 0) + 1 }
        : prev.stones,
      activeExpeditions: (prev.activeExpeditions || []).filter((e) => e.uid !== uid),
    }));
    showToast(
      `🧭 Expedição concluída! +${qpGain} QP, +${shardGain} Fragmentos${stoneDrop ? ' + 1 Pedra Evolutiva!' : '!'}`,
      true
    );
  };

  const handleSelectStarter = (starter: StarterId) => {
    playCatchSound(state.settings.soundEnabled, state.settings.volume);
    const starterIdNum = STARTERS[starter].stages[0];
    setState((prev) => ({
      ...prev,
      starter,
      activePartnerId: starterIdNum,
      squad: [starterIdNum],
      squadLevels: { [starterIdNum]: 1 },
      capturedSpecies: { ...prev.capturedSpecies, [starterIdNum]: 1 },
      seenSpecies: { ...prev.seenSpecies, [starterIdNum]: 1 },
    }));
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleResetSave = () => {
    resetTransientCombatState();
    const fresh = createInitialState();
    saveGameState(fresh);
    setState(fresh);
    setShowSettings(false);
    spawnEnemyForRoute(0, 0);
  };

  const uniqueDexCount = Object.keys(state.capturedSpecies).filter(
    (id) => state.capturedSpecies[Number(id)] > 0
  ).length;

  return (
    <div
      className="app-shell"
      style={{ '--partner-glow': partnerColor } as React.CSSProperties}
    >
      <HeaderBar
        money={state.money}
        clickDamage={combat.clickDamage}
        totalDps={combat.totalDps}
        badgesCount={state.badges.filter((b) => !b.includes('champion')).length}
        questPoints={state.questPoints}
        pokedexCount={uniqueDexCount}
        totalPokedexCount={KANTO_POKEDEX.length}
        activeRegion={
          currentRoute.region === 'hoenn'
            ? 'HOENN'
            : currentRoute.region === 'johto'
            ? 'JOHTO'
            : 'KANTO'
        }
        masterPoints={state.masterPoints}
        freeSpinReady={nowClock >= freeSpinReadyAt}
        soundEnabled={state.settings.soundEnabled}
        onToggleSound={() =>
          handleUpdateSettings({ soundEnabled: !state.settings.soundEnabled })
        }
        onOpenPokedex={() => setShowPokedex(true)}
        onOpenBag={() => setShowBag(true)}
        onOpenWheel={() => setShowWheel(true)}
        onOpenSkillTree={() => setShowSkillTree(true)}
        onOpenAchievements={() => setShowAchievements(true)}
        towerUnlocked={isBattleTowerUnlocked(state)}
        onOpenTower={() => setShowTower(true)}
        onOpenSettings={() => setShowSettings(true)}
        onActivateAdminMode={handleActivateAdminMode}
      />

      <main className="main-grid">
        <div className={`col-slot ${mobileTab === 'team' ? 'mobile-active' : ''}`} data-tour-target="team">
          <TeamColumn
            state={state}
            combat={combat}
            paralyzedSlotIndex={paralyzedSlotIndex}
            activeMegaPokemonId={activeMegaStone?.megaPokemonId}
            activeMegaName={activeMegaStone?.megaName}
            onOpenPokedex={() => setShowPokedex(true)}
            onOpenSummary={(pid) => setSummaryPokemonId(pid)}
            onPetPartner={handlePetPartner}
            onUseRareCandy={handleUseRareCandy}
            onUnlockSquadSlot={handleUnlockSquadSlot}
            onEquipHeldItem={handleEquipHeldItem}
            onBuyEgg={handleBuyEgg}
            onHatchEgg={handleHatchEgg}
            onClaimQuest={handleClaimQuest}
            onBuyMasterBall={handleBuyMasterBall}
            onBuyEggSlot={handleBuyEggSlot}
            onUseEvolutionStone={handleUseEvolutionStone}
            onStartResearch={handleStartResearch}
            onBuyBerrySeed={handleBuyBerrySeed}
            onPlantBerry={handlePlantBerry}
            onHarvestBerry={handleHarvestBerry}
            onStartExpedition={handleStartExpedition}
            onClaimExpedition={handleClaimExpedition}
          />
        </div>

        <div className={`col-slot ${mobileTab === 'arena' ? 'mobile-active' : ''}`} data-tour-target="arena">
          <BattleArena
            state={state}
            combat={combat}
            currentRoute={currentRoute}
            spawnEntry={spawnEntry}
            enemyHp={enemyHp}
            isShiny={isShiny}
            isHit={isHit}
            screenShake={screenShake}
            partnerId={partnerId}
            partnerTypes={partnerInfo.types}
            isSuperEffective={isSuperEffective}
            comboMult={comboMult}
            catchChainCount={
              catchChain.pokemonId === spawnEntry.pokemonId ? catchChain.count : 0
            }
            captureAnim={captureAnim}
            evolutionCelebration={evolutionCelebration}
            pendingGymPreBattle={
              pendingGymIndex !== null ? KANTO_ROUTES[pendingGymIndex] : null
            }
            routeRewardFactor={routeRewardFactor}
            gymIntroBanner={gymIntroBanner}
            gymTimer={gymTimer}
            gymStageIndex={gymStageIndex}
            floatingDamages={floatingDamages}
            particles={particles}
            projectiles={projectiles}
            skyEvent={skyEvent}
            activeBuffs={activeBuffs}
            activeSkills={activeSkills}
            captureBanner={captureBanner}
            combatLogs={combatLogs}
            feverPct={feverPct}
            feverActiveUntil={feverActiveUntil}
            signatureCharge={signatureCharge}
            mysteryGiftReady={mysteryGiftReady}
            spawnKey={spawnKey}
            dpsPulseTick={dpsPulseTick}
            megaCharge={megaGauge}
            megaActiveUntil={megaActiveUntil}
            megaTransforming={megaTransforming}
            megaDetransforming={megaDetransforming}
            adminMode={adminMode}
            activeMegaName={(activeMegaStone ?? previewMegaStone)?.megaName}
            activeMegaPokemonId={(activeMegaStone ?? previewMegaStone)?.megaPokemonId}
            partnerCanMegaEvolve={canMegaEvolve}
            partnerIsFinalEvo={isFinalEvolution(partnerId)}
            onTriggerMegaEvolution={handleActivateMega}
            onAttackClick={handleAttackClick}
            onSelectRoute={handleSelectRoute}
            onOpenMap={() => setShowMap(true)}
            onClaimMysteryGift={handleClaimMysteryGift}
            onStartGymBattle={handleStartGymBattle}
            onCancelGymPreBattle={() => setPendingGymIndex(null)}
            onToggleAutoAdvance={() =>
              handleUpdateSettings({
                autoAdvanceRoute: !state.settings.autoAdvanceRoute,
              })
            }
            onClickSkyEvent={() => handleClickSkyEvent(1)}
            onDismissSkyEvent={() => setSkyEvent(null)}
            onEnemyHoldStart={handleEnemyHoldStart}
            onEnemyHoldEnd={handleEnemyHoldEnd}
            onTriggerXAttack={handleTriggerXAttack}
            onTriggerTacticalBall={handleTriggerTacticalBall}
            onTriggerPayDay={handleTriggerPayDay}
            onTriggerSignatureMove={handleTriggerSignatureMove}
            partnerMaxHp={getPartnerMaxHp(state, partnerId)}
            partnerHpFraction={state.partnerHpFraction ?? 1}
            partnerHitFx={partnerHitFx}
            rebirthHintGym={rebirthHintGym}
            onDismissRebirthHint={() => setRebirthHintGym(null)}
            onOpenRebirth={() => {
              setRebirthHintGym(null);
              setShowSkillTree(true);
            }}
          />
        </div>

        <div className={`col-slot ${mobileTab === 'mart' ? 'mobile-active' : ''}`} data-tour-target="mart">
          <PokeMartColumn
            state={state}
            combat={combat}
            onOpenBag={() => setShowBag(true)}
            onTrainPartnerBulk={handleTrainPartnerBulk}
            onUpgradeAutoClicker={handleUpgradeAutoClicker}
            onBuyHelperBulk={handleBuyHelperBulk}
            onBuyOrEquipPokeball={handleBuyOrEquipPokeball}
            onBuyUpgrade={handleBuyUpgrade}
          />
        </div>
      </main>

      <nav className="mobile-bottom-nav">
        <button
          className={`mobile-tab-btn ${mobileTab === 'team' ? 'active' : ''}`}
          data-tour-target="team"
          onClick={() => setMobileTab('team')}
        >
          <Users className="icon-sm" />
          <span>Meu Time</span>
        </button>
        <button
          className={`mobile-tab-btn ${mobileTab === 'arena' ? 'active' : ''}`}
          data-tour-target="arena"
          onClick={() => setMobileTab('arena')}
        >
          <Swords className="icon-sm" />
          <span>Arena</span>
        </button>
        <button
          className={`mobile-tab-btn ${mobileTab === 'mart' ? 'active' : ''}`}
          data-tour-target="mart"
          onClick={() => setMobileTab('mart')}
        >
          <ShoppingBag className="icon-sm" />
          <span>PokéMart</span>
        </button>
      </nav>

      {state.starter === null && (
        <StarterModal onSelectStarter={handleSelectStarter} />
      )}

      {pendingRegionStarter !== null && pendingRegionStarter !== 'kanto' && (
        <RegionStarterModal
          region={pendingRegionStarter}
          onSelectRegionStarter={(id) => handleSelectRegionalStarter(pendingRegionStarter, id)}
        />
      )}

      {offlineReport && state.starter !== null && (
        <OfflineModal
          report={offlineReport}
          onClose={() => setOfflineReport(null)}
        />
      )}

      <Suspense fallback={null}>
        {showWelcome && state.starter !== null && !offlineReport && (
          <WelcomeModal onClose={handleCloseWelcome} />
        )}

      {showTour && state.starter !== null && (
        <TourOverlay onFinish={() => setShowTour(false)} />
      )}

      {showPokedex && (
        <PokedexModal
          state={state}
          onClose={() => setShowPokedex(false)}
          onSelectPartner={(id) => {
            handleSelectPartner(id);
            setShowPokedex(false);
          }}
          onToggleSquadMember={handleToggleSquadMember}
          onEquipBestSquad={handleEquipBestSquad}
        />
      )}

      {showMap && (
        <MapModal
          currentRouteIndex={state.currentRouteIndex}
          unlockedRouteIndex={state.unlockedRouteIndex}
          badges={state.badges}
          capturedSpecies={state.capturedSpecies}
          onSelectRoute={handleSelectRoute}
          onClose={() => setShowMap(false)}
        />
      )}

      {showWheel && (
        <LuckyWheelModal
          state={state}
          freeSpinReadyAt={freeSpinReadyAt}
          onSpinResult={handleWheelResult}
          onBatchSpinStart={handleWheelBatchStart}
          onBatchSpinResult={handleWheelBatchResult}
          wheelMoneyBase={wheelMoneyBase}
          onClose={() => setShowWheel(false)}
        />
      )}

      {showTower && (
        <BattleTowerModal
          state={state}
          combat={combat}
          onClose={() => setShowTower(false)}
          onWinTowerFloor={handleWinTowerFloor}
          onBuyHeldItem={handleBuyHeldItem}
          onBuyVitamin={handleBuyVitamin}
        />
      )}

      {showSkillTree && (
        <SkillTreeModal
          state={state}
          onClose={() => setShowSkillTree(false)}
          onBuySkillNode={handleBuySkillNode}
          onConfirmRebirth={handleConfirmRebirth}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          state={state}
          onClose={() => setShowAchievements(false)}
        />
      )}

      </Suspense>

      {/* Console Switch Button Prompts Footer: fora do Suspense dos modais,
          senão abrir um modal lazy fazia a barrinha sumir enquanto o chunk
          carregava (o fallback substituía tudo dentro do boundary). */}
      <footer className="switch-footer-bar font-mono">
        <span className="switch-prompt">
          <kbd>ESPAÇO</kbd> Atacar
        </span>
        <span className="switch-prompt">
          <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Skills
        </span>
        <span className="switch-prompt">
          <kbd>←</kbd><kbd>→</kbd> Rotas
        </span>
        <button type="button" className="switch-prompt switch-prompt-btn" onClick={() => setShowPokedex(true)}>
          <kbd>P</kbd> Pokédex
        </button>
        <button type="button" className="switch-prompt switch-prompt-btn" onClick={() => setShowMap(true)}>
          <kbd>M</kbd> Mapa
        </button>
        {state.settings.assistAutoClick && (
          <button
            type="button"
            className="switch-prompt switch-prompt-btn"
            style={{ color: '#4ADE80', borderColor: '#22C55E' }}
            onClick={() => handleUpdateSettings({ assistAutoClick: false })}
            title="Auto-Clique de Acessibilidade ativo (2/s). Clique para pausar."
          >
            ♿ Auto 2/s ON
          </button>
        )}
      </footer>

      <Suspense fallback={null}>
      {summaryPokemonId !== null && (
        <PokemonSummaryModal
          state={state}
          combat={combat}
          initialPokemonId={summaryPokemonId}
          onClose={() => setSummaryPokemonId(null)}
          onUpgradeMember={handleUpgradeSquadMember}
          onEquipHeldItem={handleEquipHeldItem}
          onRemoveFromSquad={handleToggleSquadMember}
          onSetPartner={(id) => {
            if (!handleSelectPartner(id)) setSummaryPokemonId(null);
          }}
        />
      )}

      {showBag && (
        <BagModal
          state={state}
          onClose={() => setShowBag(false)}
          onUseEvolutionStoneWithStock={handleUseEvolutionStoneWithStock}
          onBuyEvolutionStone={handleBuyEvolutionStone}
          onCraftHeldItem={handleCraftHeldItem}
          onUseRareCandy={handleUseRareCandy}
          onBuyMegaStone={handleBuyMegaStone}
        />
      )}

      {hallOfFameView && (
        <HallOfFameModal
          entry={hallOfFameView}
          historyCount={(state.hallOfFame || []).length}
          onClose={() => setHallOfFameView(null)}
          onOpenSkillTree={() => setShowSkillTree(true)}
        />
      )}

      {showSettings && (
        <SettingsModal
          state={state}
          onUpdateSettings={handleUpdateSettings}
          onImportState={(imported) => {
            saveGameState(imported);
            setState(imported);
            spawnEnemyForRoute(imported.currentRouteIndex, 0);
          }}
          onResetSave={handleResetSave}
          onOpenWelcome={() => {
            setShowSettings(false);
            setShowWelcome(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
      </Suspense>
    </div>
  );
}

export default App;
