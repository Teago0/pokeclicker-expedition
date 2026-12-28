import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { BALANCE, memberDps, partnerMaxHp, xpForNextLevel } from './config/balance';
import { currentGoal } from './core/goals';
import { activeBuff, clickDamageNow, partner, teamAutoDamageUnlocked, teamDps } from './core/engine';
import { rouletteFreeReady, rouletteUnlocked as isRouletteUnlocked } from './core/economy';
import { prestigeAvailable, prestigeReward } from './core/prestige';
import { canActivateMega, megaActive, partnerMegaStone, synchronyActive } from './core/talents';
import { isLevitating } from './data/levitation';
import type { GameEvent, GameState } from './core/types';
import { BALL_IDS, itemById } from './data/items';
import { IMPROVEMENTS } from './data/improvements';
import { STARTER_IDS, TYPE_COLORS, speciesById, typeMatchup } from './data/pokemon';
import { stageByIndex } from './data/routes';
import { ParticleEngine } from './fx/particles';
import {
  animateCaptureTada,
  animateEnemyImpact,
  animatePartnerLunge,
  celebrateWithConfetti,
  floaterSlotForSequence,
  prefersReducedMotion,
  shouldConfettiCapture,
} from './fx/juice';
import { audio } from './platform/audio';
import { startLoop, useGameStore } from './store/gameStore';
import {
  AngularTab,
  CommandButton,
  DialogueBox,
  HpPlate,
  ItemIcon,
  Modal,
  PokemonSprite,
  SegmentedBar,
  TabIcon,
  TypeChip,
} from './ui/components';
import { formatDecimal, formatMoney } from './ui/format';
import { RollingMoney } from './ui/rollingMoney';
import { useOverlayFailsafe } from './ui/useOverlayFailsafe';
import { HoldAttackController } from './ui/holdAttack';
import { useNowMs } from './ui/useNow';
import { BagPanel, DexDetailScreen, DexPanel, JourneyPanel, MenuPanel, RoulettePanel, TeamPanel } from './ui/panels';
import { MegaCinematic, ProgressPanel, RebirthScene } from './ui/progression';
import './styles/app.css';

type Tab = 'batalha' | 'equipe' | 'mochila' | 'pokedex' | 'roleta' | 'jornada' | 'progresso' | 'menu';

interface FloatingNumber {
  id: number;
  slot: number;
  text: string;
  crit: boolean;
  superEffective: boolean;
  x: number;
  y: number;
  drift: number;
  kind: 'damage' | 'money';
  /** Cor do tipo primário do parceiro (juice fase 1); money ignora. */
  color?: string;
}

interface Celebration {
  id: number;
  title: string;
  detail: string;
  speciesId?: number;
  fromId?: number;
}

/** Dica contextual dos primeiros minutos (onboarding sem parede de texto). */
function onboardingHint(state: GameState): string | null {
  if (!state.started) return null;
  if (state.totalKos === 0) return 'Clique ou segure no Pokémon selvagem para atacar (Espaço também funciona).';
  if (state.totalCaptures === 0 && state.totalKos >= 1)
    return 'Use Capturar (ou a tecla C): a primeira captura desbloqueia o dano automático do time!';
  if (state.maxStageUnlocked <= 2 && (state.inventory['poke-ball'] ?? 0) <= 5 && state.money >= BALANCE.balls['poke-ball'].price)
    return 'Suas Pokébolas estão acabando: a PokéMart na aba Mochila vende mais, desde a Rota 1.';
  if (state.totalKos >= 10 && state.clickUpgradeLevel === 0)
    return 'Na aba Mochila, a PokéMart vende bolas e treino de clique com o ₽ das batalhas.';
  if (state.stage === 3 && !state.clearedStages.includes(3) && !state.boss)
    return 'Brock espera no ginásio! O timer é a pressão: se estourar, farme um pouco e tente de novo.';
  if (state.badges.length >= 4 && !state.fujiClaimed)
    return 'O Sr. Fuji te espera no botão Progresso, no topo: Key Stone e a pedra do seu inicial!';
  if (isRouletteUnlocked(state) && rouletteFreeReady(state, Date.now()))
    return 'A Poké-Roleta desbloqueou: um giro grátis te espera!';
  return null;
}


const TUTORIAL_STEPS = [
  { icon: '⚔️', title: 'Clique para atacar', text: 'Segure o botão Atacar, o Pokémon selvagem ou Espaço — tudo ataca na mesma cadência e enche a Sincronia.' },
  { icon: '◎', title: 'Capture manualmente', text: 'Use o botão Capturar (tecla C) a qualquer momento. A bola também é arremessada ao derrotar um selvagem.' },
  { icon: '👥', title: 'Seu time ataca sozinho', text: 'A primeira captura desbloqueia o dano automático do time. Monte a equipe dos seus favoritos!' },
  { icon: '✦', title: 'Sincronia e Mega', text: `Segurar o ataque enche a Sincronia; cheia, ela ativa sozinha por ${BALANCE.synchrony.activeSeconds}s com dano ${formatDecimal(BALANCE.synchrony.damageMultiplier)}× e ₽ ${formatDecimal(BALANCE.synchrony.moneyMultiplier)}×. Com a Key Stone do Sr. Fuji (4ª insígnia), o medidor Mega em 100% libera a Mega Evolução.` },
  { icon: '⏱️', title: 'Ginásio tem timer', text: 'Ginásio e Liga têm tempo: se estourar, farme a rota e tente de novo, sem punição.' },
  { icon: '🔥', title: 'Rebirth pós-Liga', text: 'Após vencer a Liga, o Rebirth opcional rende PM para talentos — sua coleção nunca é apagada.' },
  { icon: '💾', title: 'Save e offline', text: 'O jogo salva sozinho e rende ₽, XP e capturas enquanto você está fora. Boa jornada!' },
];


/** Alterna uma regra; saindo de sempre/nunca, começa só com ela. */
function toggleAutoRule(
  config: GameState['autoCapture'],
  key: 'shiny' | 'newSpecies' | 'rare',
): GameState['autoCapture'] {
  if (config.mode !== 'rules') {
    return { ...config, mode: 'rules', shiny: false, newSpecies: false, rare: false, [key]: true };
  }
  return { ...config, [key]: !config[key] };
}

/** Rótulo curto do modo ativo da autobola (indicador junto do Capturar). */
function autoCaptureLabel(config: GameState['autoCapture']): string {
  if (!config || config.mode === 'always') return 'sempre';
  if (config.mode === 'never') return 'nunca';
  const parts: string[] = [];
  if (config.shiny) parts.push('shiny');
  if (config.newSpecies) parts.push('nova');
  if (config.rare) {
    parts.push(config.rareTier === 'legendary' ? 'lendário' : config.rareTier === 'rare' ? 'rara+' : 'muito rara+');
  }
  return parts.length > 0 ? parts.join(' ou ') : 'nunca (sem regra)';
}

export default function App() {
  const state = useGameStore((s) => s.state);
  const events = useGameStore((s) => s.events);
  const offlineReport = useGameStore((s) => s.offlineReport);
  const legacyOffer = useGameStore((s) => s.legacyOffer);
  const adm = useGameStore((s) => s.adm);
  const toast = useGameStore((s) => s.toast);
  const settings = useGameStore((s) => s.settings);
  const click = useGameStore((s) => s.click);
  const chooseStarter = useGameStore((s) => s.chooseStarter);
  const startBoss = useGameStore((s) => s.startBoss);
  const fleeBoss = useGameStore((s) => s.fleeBoss);
  const travel = useGameStore((s) => s.travel);
  const throwBall = useGameStore((s) => s.throwBall);
  const setAutoCapture = useGameStore((s) => s.setAutoCapture);
  const [autoCaptureOpen, setAutoCaptureOpen] = useState(false);
  const applyItem = useGameStore((s) => s.useItem);
  const dismissOffline = useGameStore((s) => s.dismissOffline);
  const acceptLegacy = useGameStore((s) => s.acceptLegacy);
  const declineLegacy = useGameStore((s) => s.declineLegacy);
  const setMuted = useGameStore((s) => s.setMuted);
  const toggleAdm = useGameStore((s) => s.toggleAdm);
  const showToast = useGameStore((s) => s.showToast);
  const activateMegaAction = useGameStore((s) => s.activateMega);
  const rebirthAction = useGameStore((s) => s.rebirth);
  const markAnimationSeen = useGameStore((s) => s.markAnimationSeen);
  const tutorialOpen = useGameStore((s) => s.tutorialOpen);
  const acquireUiPause = useGameStore((s) => s.acquireUiPause);
  const releaseUiPause = useGameStore((s) => s.releaseUiPause);
  const markTutorialSeen = useGameStore((s) => s.markTutorialSeen);
  const [tutorialStep, setTutorialStep] = useState(0);

  // Boot direto na batalha com o painel na Equipe — nunca no Menu/configuração.
  const [tab, setTab] = useState<Tab>(() =>
    typeof window !== 'undefined' && window.innerWidth < 761 ? 'batalha' : 'equipe',
  );
  // continua montada ao lado, preservando o scroll dela.
  const [dexDetailId, setDexDetailId] = useState<number | null>(null);
  // Navegação única: sair da Pokédex fecha o detalhe (ele não pode prender
  // o palco atrás de outro painel) e, no mobile, leva a tela ao destino.
  const selectTab = (next: Tab) => {
    if (next !== 'pokedex') setDexDetailId(null);
    setTab(next);
    if (typeof window !== 'undefined' && window.innerWidth <= 760) {
      requestAnimationFrame(() => {
        const target = next === 'batalha'
          ? document.querySelector('.center-column')
          : document.querySelector('.side-column');
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };
  const [ballClicks, setBallClicks] = useState(0);
  const [floaters, setFloaters] = useState<FloatingNumber[]>([]);
  const [impact, setImpact] = useState<{ id: number; crit: boolean; superEffective: boolean } | null>(null);
  const enemyImpactRef = useRef<HTMLSpanElement>(null);
  const partnerLungeRef = useRef<HTMLSpanElement>(null);
  const captureLabelRef = useRef<HTMLSpanElement>(null);
  const floaterTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const confettiCaptureId = useRef<number | null>(null);
  const [captureFx, setCaptureFx] = useState<{ id: number; speciesId: number; ball: string; success: boolean; shiny: boolean; revealed: boolean } | null>(null);
  const noBallsToastShown = useRef(false);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  const [evolutionFx, setEvolutionFx] = useState<{ id: number; fromId: number; toId: number; phase: 'alternando' | 'revelado'; showNew: boolean } | null>(null);
  const [megaScene, setMegaScene] = useState<{ speciesId: number; megaSpriteId: number; megaName: string; shiny: boolean } | null>(null);
  const [goalSeal, setGoalSeal] = useState<{ id: number; text: string; reward: number } | null>(null);
  const [rebirthConfirm, setRebirthConfirm] = useState(false);
  const [rebirthScene, setRebirthScene] = useState<{ pmGained: number; runNumber: number } | null>(null);
  const now = useNowMs();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<ParticleEngine | null>(null);
  const [hold] = useState(
    () => new HoldAttackController(() => useGameStore.getState().click(), BALANCE.holdAttackMs),
  );
  const lastEventSeq = useRef(0);
  const floaterId = useRef(0);
  const lastDamageFloaterAt = useRef(0);

  // Pool fixo de nós: rajada de cliques reutiliza 6 slots em rodízio,
  // sem crescer a árvore nem acumular timers órfãos.
  const pushFloater = useCallback(
    (input: Omit<FloatingNumber, 'id' | 'slot'>, durationMs: number) => {
      const id = ++floaterId.current;
      const slot = floaterSlotForSequence(id);
      const previousTimer = floaterTimers.current.get(slot);
      if (previousTimer) clearTimeout(previousTimer);
      setFloaters((current) => [
        ...current.filter((floater) => floater.slot !== slot),
        { ...input, id, slot },
      ]);
      const timer = setTimeout(() => {
        floaterTimers.current.delete(slot);
        setFloaters((current) => current.filter((floater) => floater.id !== id));
      }, durationMs);
      floaterTimers.current.set(slot, timer);
    },
    [],
  );

  useEffect(() => startLoop(), []);
  useEffect(() => () => {
    for (const timer of floaterTimers.current.values()) clearTimeout(timer);
    floaterTimers.current.clear();
  }, []);

  // Detalhe da Pokédex é leitura: pausa DPS/consumo de bolas atrás dele.
  useEffect(() => {
    if (dexDetailId === null) return;
    acquireUiPause('pokedex-detail');
    return () => releaseUiPause('pokedex-detail');
  }, [dexDetailId, acquireUiPause, releaseUiPause]);

  // Progresso/talentos também é leitura: sem pausa, o timer de chefe
  // corria (e a auto-captura gastava bola) enquanto o jogador lia a
  // árvore. Mesmo mecanismo da Pokédex; sair da aba retoma a batalha.
  useEffect(() => {
    if (tab !== 'progresso') return;
    acquireUiPause('progresso');
    return () => releaseUiPause('progresso');
  }, [tab, acquireUiPause, releaseUiPause]);

  // “Sem bolas” avisa uma vez por período sem estoque. Repor bola comum
  // rearma o aviso; fechar o toast não faz ele voltar no próximo KO.
  const commonBalls = (state.inventory['poke-ball'] ?? 0) + (state.inventory['great-ball'] ?? 0) + (state.inventory['ultra-ball'] ?? 0);
  useEffect(() => {
    if (commonBalls > 0) noBallsToastShown.current = false;
  }, [commonBalls]);

  useEffect(() => {
    if (!canvasRef.current) return;
    particlesRef.current = new ParticleEngine(canvasRef.current);
    particlesRef.current.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => showToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast, showToast]);

  // Fase 5: meta cumprida vira selo transitório no card Próxima Meta —
  // nunca uma segunda faixa fixa de objetivo no topo.
  useEffect(() => {
    if (!goalSeal) return;
    const timer = setTimeout(
      () => setGoalSeal((seal) => (seal?.id === goalSeal.id ? null : seal)),
      3500,
    );
    return () => clearTimeout(timer);
  }, [goalSeal]);

  // Tada da captura só quando o resultado revela; confetti apenas para
  // shiny/lendário, uma vez por tentativa.
  useEffect(() => {
    if (!captureFx?.revealed || !captureFx.success) return;
    const frame = requestAnimationFrame(() => {
      animateCaptureTada(captureLabelRef.current, prefersReducedMotion());
    });
    if (
      confettiCaptureId.current !== captureFx.id
      && shouldConfettiCapture({
        success: captureFx.success,
        shiny: captureFx.shiny,
        legendary: Boolean(speciesById(captureFx.speciesId).legendary),
      })
    ) {
      confettiCaptureId.current = captureFx.id;
      void celebrateWithConfetti('capture');
    }
    return () => cancelAnimationFrame(frame);
  }, [captureFx]);

  // FX a partir dos eventos do core (números flutuantes, shake, captura, festa).
  useEffect(() => {
    const fresh = events.filter((e) => e.seq > lastEventSeq.current);
    if (fresh.length === 0) return;
    lastEventSeq.current = fresh[fresh.length - 1].seq;
    const canvas = canvasRef.current;
    for (const { event } of fresh) {
      handleFx(event);
    }
    function handleFx(event: GameEvent) {
      if (event.type === 'enemyHit') {
        const superEffective = event.matchup === 'super';
        const reducedMotion = prefersReducedMotion();
        setImpact({ id: ++floaterId.current, crit: event.crit, superEffective });
        animateEnemyImpact(enemyImpactRef.current, {
          crit: event.crit,
          superEffective,
          reducedMotion,
        });
        animatePartnerLunge(partnerLungeRef.current, reducedMotion);
        const nowMs = Date.now();
        if (event.crit || nowMs - lastDamageFloaterAt.current >= 150) {
          lastDamageFloaterAt.current = nowMs;
          const partnerNow = partner(useGameStore.getState().state);
          pushFloater(
          {
            color: partnerNow ? TYPE_COLORS[speciesById(partnerNow.speciesId).types[0]] : undefined,
            text: `${Math.max(1, Math.round(event.damage))}${event.crit ? '!' : ''}`,
            crit: event.crit,
            superEffective,
            x: 65 + Math.random() * 8,
            y: 30 + Math.random() * 6,
            drift: Math.round((Math.random() - 0.5) * 16),
            kind: 'damage',
          },
          620,
          );
        }
        if (canvas && particlesRef.current) {
          const px = canvas.clientWidth * 0.69;
          const py = canvas.clientHeight * 0.42;
          if (event.crit) {
            particlesRef.current.ring(px, py, '#ffcb05', 9, 150);
            particlesRef.current.burst(px, py, '#fff3b0', 8, 'star', 0.85);
          } else if (superEffective) {
            particlesRef.current.burst(px, py, '#ffb703', 7, 'star', 0.8);
          } else {
            particlesRef.current.burst(px, py, '#ffffff', 3, 'pixel', 0.6);
          }
        }
      }
      if (event.type === 'enemyDefeated') {
        if (canvas && particlesRef.current) {
          const px = canvas.clientWidth * 0.69;
          const py = canvas.clientHeight * 0.42;
          particlesRef.current.ring(px, py, '#ffffff', 11, 170);
          particlesRef.current.burst(px, py, '#ffe45e', 10, 'star', 0.9);
        }
        // Revisão 5: sobre o sprite do inimigo, longe das placas de HP
        // (em x66/y20 o +₽ nascia sobre os números do databox no mobile).
        pushFloater(
          {
            text: `+₽ ${formatMoney(event.money)}`,
            crit: false,
            superEffective: false,
            drift: -8,
            x: 74, y: 44, kind: 'money',
          },
          760,
        );
      }
      if (event.type === 'captureAttempt') {
        // Marco 2.5: a Pokébola lançada mata o hold na hora — o overlay
        // de captura cobre o palco e o pointerup pode nunca chegar.
        hold.stop();
        const fxId = ++floaterId.current;
        setCaptureFx({
          id: fxId,
          speciesId: event.speciesId,
          ball: event.ball,
          success: event.success,
          shiny: event.shiny,
          revealed: false,
        });
        // Resultado só depois que a bola pousa e balança (~950ms).
        setTimeout(
          () => setCaptureFx((fx) => (fx?.id === fxId ? { ...fx, revealed: true } : fx)),
          950,
        );
        if (canvas && particlesRef.current) {
          const px = canvas.clientWidth * 0.5;
          const py = canvas.clientHeight * 0.52;
          if (event.success) {
            setTimeout(() => {
              particlesRef.current?.burst(px, py, '#ffcb05', 13, 'star', 0.85);
              particlesRef.current?.ring(px, py, '#ffffff', 10, 140);
            }, 650);
          } else {
            setTimeout(
              () => particlesRef.current?.burst(px, py, '#9fb3c8', 6, 'circle', 0.55),
              650,
            );
          }
        }
        // Toast/celebração esperam a animação: nada de spoiler com a bola no ar.
        setTimeout(() => {
          // Um toast só: motivo + fallback + resultado (antes o "escapou"
          // sobrescrevia o motivo no mesmo tick e o fallback sumia).
          const parts: string[] = [];
          if (event.autoReason) parts.push(`Pokébola automática: ${event.autoReason}`);
          if (event.fallbackBall) {
            parts.push(`Bola escolhida zerada — usei ${itemById(event.fallbackBall).name}.`);
          }
          if (!event.success) {
            parts.push(`${speciesById(event.speciesId).name} escapou da bola!`);
          }
          if (event.success && useGameStore.getState().state.totalCaptures === 1) {
            parts.push('Dano automático do time desbloqueado! Agora seus Pokémon atacam junto.');
          }
          if (parts.length > 0) showToast(parts.join(' '));
          if (event.success && event.isNew) {
            pushCelebration({
              title: 'Nova espécie!',
              detail: `${speciesById(event.speciesId).name} entrou para a Pokédex${event.toBox ? ' (foi para a Caixa)' : ' e para o time'}!${useGameStore.getState().state.totalCaptures === 1 ? ' Dano automático do time desbloqueado!' : ''}`,
              speciesId: event.speciesId,
            });
          }
        }, 950);
      }
      if (event.type === 'evolved') {
        if (canvas && particlesRef.current) {
          particlesRef.current.fountain(canvas.clientWidth * 0.5, canvas.clientHeight * 0.62, '#e9d5ff', 17);
          particlesRef.current.fountain(canvas.clientWidth * 0.5, canvas.clientHeight * 0.62, '#ffcb05', 11);
        }
        setEvolutionFx({
          id: ++floaterId.current,
          fromId: event.fromId,
          toId: event.toId,
          phase: prefersReducedMotion() ? 'revelado' : 'alternando',
          showNew: prefersReducedMotion(),
        });
      }
      if (event.type === 'bossWon') {
        void celebrateWithConfetti('boss');
        pushCelebration({
          title: event.badge ? `Insígnia conquistada!` : `${event.leader} derrotado!`,
          detail: `${event.badge ? `${event.badge} · ` : ''}Prêmio de ₽ ${formatMoney(event.prize)}.`,
        });
        if (canvas && particlesRef.current) {
          particlesRef.current.burst(canvas.clientWidth * 0.5, canvas.clientHeight * 0.35, '#ffcb05', 20);
          particlesRef.current.burst(canvas.clientWidth * 0.3, canvas.clientHeight * 0.3, '#e3350d', 13);
          particlesRef.current.burst(canvas.clientWidth * 0.7, canvas.clientHeight * 0.3, '#2a75bb', 13);
        }
      }
      if (event.type === 'bossLost') {
        // Derrota nunca silenciosa: diálogo visível com a dica, sem punição.
        pushCelebration({
          title: event.reason === 'timer' ? 'Tempo esgotado!' : 'Seu parceiro caiu!',
          detail:
            event.reason === 'timer'
              ? `O tempo acabou contra ${event.leader}. Farme a rota, melhore o time e tente de novo — sem punição.`
              : `${event.leader} venceu desta vez. Cure, farme um pouco e tente de novo — sem punição.`,
        });
      }
      if (event.type === 'captureSkipped' && !noBallsToastShown.current) {
        noBallsToastShown.current = true;
        showToast(
          event.masterOnly
            ? 'Sem bolas comuns: a Master Ball ficou guardada (ela nunca sai sozinha). Compre bolas na Mochila.'
            : 'Sem Pokébolas para capturar! Compre na Mochila.',
        );
      }
      if (event.type === 'stageCleared' && event.eventText) {
        pushCelebration({ title: stageByIndex(event.stage).name, detail: event.eventText });
      }
      if (event.type === 'eggHatched') {
        if (event.shiny) void celebrateWithConfetti('capture');
        pushCelebration({
          title: 'O ovo chocou!',
          detail: `Nasceu um ${speciesById(event.speciesId).name}${event.shiny ? ' SHINY ✦' : ''}!`,
          speciesId: event.speciesId,
        });
      }
      if (event.type === 'goalCompleted') {
        setGoalSeal({ id: ++floaterId.current, text: event.text, reward: event.reward });
      }
      if (event.type === 'megaActivated') {
        hold.stop();
        // Marco 3.1: Menu/ADM aberto cede prioridade à cinemática.
        selectTab('batalha');
        const currentState = useGameStore.getState().state;
        const stone = partnerMegaStone(currentState);
        setMegaScene({
          speciesId: event.speciesId,
          megaSpriteId: stone?.megaSpriteId ?? event.speciesId,
          megaName: event.megaName,
          // O evento megaActivated não carrega shiny; a fonte é o
          // parceiro que ativou (mesmo campo do sprite de costas).
          shiny: partner(currentState)?.shiny ?? false,
        });
      }
      if (event.type === 'megaStoneObtained') {
        pushCelebration({
          title: event.keyStone ? 'Key Stone!' : 'Mega Stone!',
          detail: event.keyStone
            ? `O Sr. Fuji entregou a Key Stone e a ${event.stoneName}. Mega Evolução liberada!`
            : `Você obteve a ${event.stoneName}!`,
        });
      }
      if (event.type === 'synchronyStarted') {
        showToast('Sincronia! Dano e ₽ ampliados por alguns segundos.');
        if (canvas && particlesRef.current) {
          particlesRef.current.fountain(canvas.clientWidth * 0.2, canvas.clientHeight * 0.78, '#7ec8f7', 14);
          particlesRef.current.fountain(canvas.clientWidth * 0.2, canvas.clientHeight * 0.78, '#ffcb05', 8);
        }
      }
      if (event.type === 'levelUp' && event.isPartner && canvas && particlesRef.current) {
        particlesRef.current.fountain(canvas.clientWidth * 0.2, canvas.clientHeight * 0.78, '#a7f3d0', 8);
      }
      if (event.type === 'leagueWon') {
        void celebrateWithConfetti('league');
        pushCelebration({
          title: 'CAMPEÃO DE KANTO!',
          detail: 'Você venceu a Liga Pokémon! O pós-jogo (aves lendárias, Caverna de Cerulean) e o Rebirth estão desbloqueados.',
        });
      }
    }
    function pushCelebration(c: Omit<Celebration, 'id'>) {
      const id = ++floaterId.current;
      setCelebrations((list) => [...list.slice(-1), { ...c, id }]);
    }
  }, [events, showToast, hold, pushFloater]);

  // Hold-to-attack: mouse/toque/teclado na mesma cadência, sem key-repeat.
  // Limpeza determinística (Marco 2.5): captura, pointerup/cancel/leave,
  // blur/ocultar a janela e qualquer modal/overlay encerram o hold.
  const startHold = () => hold.start();
  const stopHold = () => hold.stop();
  // Identidade estável: sem isto, o DexPanel memoizado re-renderizaria a
  // cada tick só porque o App criou um callback novo.
  const onDexSelect = useCallback(
    (id: number) => {
      hold.stop();
      setDexDetailId(id);
      if (window.innerWidth < 761) {
        requestAnimationFrame(() =>
          document
            .querySelector('.dex-detail-screen')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        );
      }
    },
    [hold],
  );
  useEffect(() => {
    const stop = () => hold.stop();
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', stop);
    document.addEventListener('visibilitychange', stop);
    return () => {
      stop();
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
      document.removeEventListener('visibilitychange', stop);
    };
  }, [hold]);
  // Modal/overlay aberto (inicial, legado, offline) ou troca de aba: sem hold.
  const modalOpen = !state.started || Boolean(legacyOffer) || Boolean(offlineReport);
  useEffect(() => {
    // Modal aberto ou troca de aba/painel: hold nunca sobrevive.
    hold.stop();
  }, [modalOpen, tab, hold]);

  // Marco 3.1: failsafe dos overlays não-bloqueantes (captura e
  // celebrações/eventos de Mega Stone) — deadline duro + Esc.
  useOverlayFailsafe(captureFx?.id ?? null, 2400, () => setCaptureFx(null));
  useOverlayFailsafe(evolutionFx?.id ?? null, 6000, () => setEvolutionFx(null));
  useEffect(() => {
    if (!evolutionFx || evolutionFx.phase !== 'alternando') return;
    let delay = 420;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();
    const tick = () => {
      if (Date.now() - startedAt > 2600) {
        setEvolutionFx((fx) => (fx?.id === evolutionFx.id ? { ...fx, phase: 'revelado', showNew: true } : fx));
        return;
      }
      setEvolutionFx((fx) => (fx?.id === evolutionFx.id ? { ...fx, showNew: !fx.showNew } : fx));
      delay = Math.max(90, delay * 0.78);
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, delay);
    return () => clearTimeout(timer);
    // Só a entrada na cena agenda a alternância; showNew não reagenda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evolutionFx?.id, evolutionFx?.phase]);
  useEffect(() => {
    if (!evolutionFx || evolutionFx.phase !== 'revelado') return;
    const timer = setTimeout(() => setEvolutionFx(null), 2200);
    return () => clearTimeout(timer);
  }, [evolutionFx?.id, evolutionFx?.phase]);
  useOverlayFailsafe(
    celebrations.length > 0 ? celebrations[celebrations.length - 1].id : null,
    6000,
    () => setCelebrations([]),
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON') return;
      e.preventDefault();
      if (!e.repeat) startHold();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') stopHold();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [click]);

  // Fase 4 — teclado consistente: C captura, M Mega, [ ] trocam de aba.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'c') {
        hold.stop();
        throwBall();
      } else if (key === 'm') {
        const s = useGameStore.getState();
        if (canActivateMega(s.state, Date.now())) {
          hold.stop();
          s.activateMega();
        } else if (!s.state.keyStone) {
          s.showToast('Mega Evolução: o Sr. Fuji entrega a Key Stone na 4ª insígnia.');
        } else if (!partnerMegaStone(s.state)) {
          s.showToast('Mega Evolução: equipe a Mega Stone do parceiro no botão Progresso, no topo.');
        } else if (s.state.megaUsedBattleId === s.state.battleId) {
          s.showToast('Mega Evolução já usada nesta batalha.');
        } else {
          s.showToast(`Mega Evolução: medidor em ${Math.floor(s.state.megaMeter)}% — clique para carregar.`);
        }
      } else if (key === 'p' || key === 'b' || key === 'd' || key === 'j' || key === 'n') {
        const st = useGameStore.getState().state;
        if (key === 'p') selectTab('equipe');
        else if (key === 'b') selectTab('mochila');
        else if (key === 'd') selectTab('pokedex');
        else if (key === 'n') selectTab('menu');
        else if (st.maxStageUnlocked >= BALANCE.unlocks.journeyStage) selectTab('jornada');
      } else if (key === '[' || key === ']') {
        // Só abas desbloqueadas: cair numa travada deixava o painel vazio.
        const st = useGameStore.getState().state;
        const order: Tab[] = ['equipe', 'mochila', 'pokedex'];
        if (isRouletteUnlocked(st)) order.push('roleta');
        if (st.maxStageUnlocked >= BALANCE.unlocks.journeyStage) order.push('jornada');
        if (
          st.badges.length >= 1 || st.megaStones.length > 0 || st.masterPoints > 0 ||
          st.talents.length > 0 || st.leagueWins > 0
        ) order.push('progresso');
        order.push('menu');
        const idx = order.indexOf(tab);
        const next = key === ']' ? idx + 1 : idx - 1;
        selectTab(order[(next + order.length) % order.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hold, throwBall, tab]);

  const stage = stageByIndex(state.stage);
  const enemy = speciesById(state.enemy.speciesId);
  const partnerMember = partner(state);
  const partnerSpecies = partnerMember ? speciesById(partnerMember.speciesId) : null;
  const goal = currentGoal(state);
  const hint = onboardingHint(state);
  const megaFormEarly = megaActive(state, now);
  const matchupTypes = megaFormEarly ? megaFormEarly.megaTypes : partnerSpecies?.types;
  const matchup = matchupTypes ? typeMatchup(matchupTypes, enemy.types) : 'neutral';
  const damageNow = clickDamageNow(state, now).damage;
  const dpsNow = teamDps(state, now);
  const dpsBase = teamAutoDamageUnlocked(state)
    ? state.team.reduce(
        (sum, m) => sum + memberDps(speciesById(m.speciesId).power, m.level, m.shiny),
        0,
      )
    : 0;
  const buffChips = useMemo(() => {
    const chips: { label: string; seconds: number }[] = [];
    const kinds = [
      ['damage', 'Dano'],
      ['money', '₽'],
      ['xp', 'XP'],
      ['shiny', 'Shiny'],
    ] as const;
    for (const [kind, label] of kinds) {
      const mult = activeBuff(state, kind, now);
      if (mult > 1) {
        chips.push({
          label: `${label} ${formatDecimal(mult)}×`,
          seconds: Math.max(0, Math.ceil((state.buffs[`${kind}Until`] - now) / 1000)),
        });
      }
    }
    return chips;
  }, [state, now]);

  const onBallClick = () => {
    const next = ballClicks + 1;
    setBallClicks(next >= 5 ? 0 : next);
    if (next >= 5) toggleAdm();
  };

  // Marco 2.5.1: o comando da bola LANÇA a Pokébola (antes só trocava a
  // bola selecionada, inclusive para bolas sem estoque, e a captura no
  // KO silenciava). Trocar de bola continua na Mochila. Lançar mata o
  // hold na hora, sem reintroduzir o auto-clicker do Marco 2.5.
  const onThrowBall = () => {
    stopHold();
    throwBall();
  };

  const isBossStage = stage.kind === 'gym' || stage.kind === 'elite' || stage.kind === 'champion';
  const [routeMain, routePlace] = stage.name.split(' & ');
  const routeSubtitle = routePlace ? `${routePlace} — ${stage.subtitle}` : stage.subtitle;
  const rouletteUnlocked = isRouletteUnlocked(state);
  const journeyUnlocked = state.maxStageUnlocked >= BALANCE.unlocks.journeyStage;
  const progressUnlocked =
    state.badges.length >= 1 || state.megaStones.length > 0 || state.masterPoints > 0 ||
    state.talents.length > 0 || state.leagueWins > 0;
  const rouletteFree = rouletteUnlocked && rouletteFreeReady(state, now);
  const rouletteCooldownSec = Math.max(0, Math.ceil((state.roulette.freeReadyAt - now) / 1000));
  const rebirthReady = prestigeAvailable(state);
  // Bola que o lançamento manual realmente usa (mesma regra do engine):
  // selecionada com estoque; Master só se selecionada de propósito;
  // senão fallback para a primeira bola comum em estoque. O botão
  // Capturar mostra ESSA bola — antes dizia "sem bolas" com a
  // selecionada zerada mesmo havendo Great/Ultra no estoque.
  const effectiveBall =
    state.selectedBall === 'master-ball' && (state.inventory['master-ball'] ?? 0) > 0
      ? 'master-ball'
      : state.selectedBall !== 'master-ball' && (state.inventory[state.selectedBall] ?? 0) > 0
        ? state.selectedBall
        : BALL_IDS.find((id) => id !== 'master-ball' && (state.inventory[id] ?? 0) > 0) ?? null;
  const captureBall = effectiveBall ?? state.selectedBall;
  const megaStone = partnerMegaStone(state);
  const megaForm = megaActive(state, now);
  const syncOn = synchronyActive(state, now);
  // Placa do parceiro no ginásio mesmo antes de desafiar: HP cheio que ele
  // terá ao entrar (mesma fórmula do chefe, sem tocar em balance.ts).
  const partnerPlateMaxHp = partnerMember && partnerSpecies
    ? partnerMaxHp(
        partnerMember.level,
        partnerSpecies.power,
        state.improvements.includes('centro-pokemon')
          ? (BALANCE.improvements['centro-pokemon'].partnerHpBonus ?? 0)
          : 0,
      )
    : 100;

  return (
    <main className="game-shell" data-tab={tab}>
      <header className="hud">
        <button
          type="button"
          className={`pokeball-button ${ballClicks > 0 ? 'is-wiggling' : ''}`}
          aria-label="Pokébola"
          title="Pokébola"
          onClick={onBallClick}
        >
          <span key={ballClicks} className="pokeball" aria-hidden="true" />
        </button>
        <div className="hud-title title-font">PokéClicker</div>
        <div className="hud-badges" aria-label={`${state.badges.length} insígnias`}>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={i < state.badges.length ? 'badge-dot is-earned' : 'badge-dot'} />
          ))}
        </div>
        <nav className="hud-features" aria-label="Roleta e Progresso">
          <button
            type="button"
            className={`hud-feature is-roulette ${tab === 'roleta' ? 'is-selected' : ''} ${rouletteFree ? 'is-ready' : ''} ${rouletteUnlocked ? '' : 'is-locked'}`}
            aria-pressed={tab === 'roleta'}
            onClick={() => {
              if (rouletteUnlocked) selectTab('roleta');
              else showToast(`A Poké-Roleta desbloqueia ao chegar em ${stageByIndex(BALANCE.unlocks.rouletteStage).name} — siga a Próxima Meta!`);
            }}
          >
            <span className="hud-feature-icon" aria-hidden="true">🎡</span>
            <span className="hud-feature-text">
              <strong>Roleta</strong>
              <small>{rouletteUnlocked ? (rouletteFree ? 'giro grátis pronto!' : `grátis em ${Math.floor(rouletteCooldownSec / 60)}:${String(rouletteCooldownSec % 60).padStart(2, '0')}`) : `${stageByIndex(BALANCE.unlocks.rouletteStage).name.split(' & ')[1] ?? stageByIndex(BALANCE.unlocks.rouletteStage).name} abre`}</small>
            </span>
          </button>
          <button
            type="button"
            className={`hud-feature is-progress ${tab === 'progresso' ? 'is-selected' : ''} ${rebirthReady ? 'is-ready' : ''} ${progressUnlocked ? '' : 'is-locked'}`}
            aria-pressed={tab === 'progresso'}
            onClick={() => {
              if (progressUnlocked) selectTab('progresso');
              else showToast('Progresso (Mega Stones, talentos e Rebirth) abre com a 1ª insígnia.');
            }}
          >
            <span className="hud-feature-icon" aria-hidden="true">✦</span>
            <span className="hud-feature-text">
              <strong>Progresso</strong>
              <small>{progressUnlocked ? `${state.masterPoints} PM · ${state.badges.length}/8 insígnias` : '1ª insígnia abre'}</small>
            </span>
            {rebirthReady && <span className="hud-feature-badge">REBIRTH</span>}
          </button>
        </nav>
        <div className="hud-money tabular">
          <RollingMoney value={state.money} />
        </div>
        <button
          type="button"
          className="hud-icon-button"
          aria-label={settings.muted ? 'Ativar som' : 'Silenciar'}
          onClick={() => {
            audio.unlock();
            setMuted(!settings.muted);
          }}
        >
          {settings.muted ? '🔇' : '🔊'}
        </button>
        {adm && <div className="adm-badge">ADM</div>}
      </header>

      <div className="layout">
        {/* Unslop item 2: sem coluna lateral do time. Ela era uma cópia
            read-only do painel Equipe (nome/nível/tipos/XP) e fazia o time
            aparecer 3x no desktop (coluna + dock + painel). Rev34: o dock
            sob o palco também saiu (apertava a gameplay — feedback do Thiago);
            fica só o TeamPanel canônico à direita, com botão Parceiro; os ovos,
            único dado exclusivo da coluna, vivem no TeamPanel. */}
        <section className="center-column">
          {dexDetailId !== null ? (
            <DexDetailScreen
              state={state}
              speciesId={dexDetailId}
              onClose={() => setDexDetailId(null)}
              onNavigate={setDexDetailId}
            />
          ) : (
            <>
          <section className={`stage theme-${stage.theme} ${isBossStage ? 'is-boss' : ''} ${syncOn ? 'is-synchrony-active' : ''} ${megaForm ? 'is-mega-active' : ''}`} aria-label={`Batalha em ${stage.name}`}>
            <div key={stage.index} className="stage-scenery" aria-hidden="true">
              <span className="scenery-far" />
              <span className="scenery-mid" />
              <span className="scenery-near" />
              <span className="scenery-ground-lines" />
              <span className="scenery-foreground" />
              <span className="ambient-motes">
                {Array.from({ length: 16 }, (_, i) => (
                  <i key={i} className={`mote mote-${i}`} />
                ))}
              </span>
            </div>
            <canvas ref={canvasRef} className="fx-canvas" aria-hidden="true" />
            <div className="stage-route-card">
              <div className="stage-route title-font">{routeMain}</div>
              <div className="stage-subtitle">{routeSubtitle}</div>
            </div>
            {state.improvements.length > 0 && (
              <div className="improvement-row" aria-hidden="true">
                {IMPROVEMENTS.filter((i) => state.improvements.includes(i.id)).map((i) => (
                  <span key={i.id} className="improvement-building">
                    {i.sign}
                  </span>
                ))}
              </div>
            )}
            <div className="enemy-plate">
              <HpPlate
                name={enemy.name}
                level={state.enemy.level}
                hp={state.enemy.hp}
                maxHp={state.enemy.maxHp}
                shiny={state.enemy.shiny}
                caught={state.dexCaught.includes(enemy.id)}
                side="foe"
              />
              {matchup === 'super' && state.started && (
                <div className="matchup-tag is-super">Super efetivo!</div>
              )}
              {matchup === 'weak' && state.started && (
                <div className="matchup-tag is-weak">Pouco efetivo…</div>
              )}
              <span className="enemy-type-chips" aria-label={`Tipos: ${enemy.types.join(', ')}`}>
                {enemy.types.map((t) => <TypeChip key={t} type={t} />)}
              </span>
            </div>
            {state.boss && (
              <div className="boss-timer" aria-label="Tempo restante">
                <span className="tabular">{Math.ceil(state.boss.timerMs / 1000)}s</span>
                <SegmentedBar
                  fraction={state.boss.timerMs / state.boss.timerTotalMs}
                  color={state.boss.timerMs < 8000 ? 'var(--hp-red)' : 'var(--yellow)'}
                />
              </div>
            )}
            {isBossStage && partnerSpecies && partnerMember && (
              <div className="partner-plate">
                <HpPlate
                  name={megaForm ? megaForm.megaName : partnerSpecies.name}
                  level={partnerMember.level}
                  hp={state.boss ? state.boss.partnerHp : partnerPlateMaxHp}
                  maxHp={state.boss ? state.boss.partnerMaxHp : partnerPlateMaxHp}
                  visible
                  side="partner"
                  expFraction={partnerMember.xp / xpForNextLevel(partnerMember.level)}
                />
              </div>
            )}
            {state.started && (
            <button
              type="button"
              className="enemy-sprite"
              aria-label={`Atacar ${enemy.name}`}
              onClick={(e) => { if (e.detail === 0) click(); }}
              onKeyDown={(e) => {
                // Enter segurado gera click repetido (detail 0) na taxa do
                // key-repeat do SO, furando a cadência do hold (240ms).
                // Bloqueia só o repeat: cada aperto físico continua valendo.
                if (e.key === 'Enter' && e.repeat) e.preventDefault();
              }}
              onPointerDown={(e) => {
                e.preventDefault();
                startHold();
              }}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onContextMenu={(e) => e.preventDefault()}
            >
              <span key={`${stage.index}-${state.totalKos}-${state.totalCaptures}-${enemy.id}-${state.boss ? 'boss' : 'route'}`} ref={enemyImpactRef} className="enemy-shake enemy-enter">
                <PokemonSprite speciesId={enemy.id} shiny={state.enemy.shiny} size={168} alt={enemy.name} anchored animated className={isLevitating(enemy.id) ? 'is-levitating' : 'is-grounded'} />
                {impact && (
                  <span
                    key={impact.id}
                    className={`enemy-impact-flash ${impact.crit ? 'is-crit' : ''} ${impact.superEffective ? 'is-super' : ''}`}
                    aria-hidden="true"
                  />
                )}
              </span>
              {state.enemy.shiny && <span className="shiny-sparkle" aria-hidden="true">✦</span>}
              <span className="enemy-platform" aria-hidden="true" />
            </button>
            )}
            {partnerSpecies && partnerMember && (
              <div className={`partner-stand ${megaForm ? 'is-mega' : ''} ${megaScene ? 'is-hidden-by-mega' : ''}`}>
                <span ref={partnerLungeRef} className="partner-lunge">
                  <PokemonSprite
                    speciesId={megaForm ? megaForm.megaSpriteId : partnerSpecies.id}
                    shiny={partnerMember.shiny}
                    back
                    anchored
                    animated
                    size={156}
                    className={`partner-sprite partner-back ${megaForm ? 'mega-contour-glow' : ''} ${isLevitating(megaForm ? megaForm.megaSpriteId : partnerSpecies.id) ? 'is-levitating' : 'is-grounded'}`}
                    alt={megaForm ? megaForm.megaName : partnerSpecies.name}
                  />
                </span>
                <span className="partner-platform" aria-hidden="true" />
                <span className="partner-label">
                  {megaForm ? megaForm.megaName : partnerMember.nickname || partnerSpecies.name} · Nv {partnerMember.level}
                </span>
              </div>
            )}
            {floaters.map((floater) => (
              <span
                key={floater.id}
                className={`floating-number ${floater.crit ? 'is-crit' : ''} ${floater.superEffective ? 'is-super' : ''} ${floater.kind === 'money' ? 'is-money' : ''}`}
                style={{
                  left: `${floater.x}%`,
                  top: `${floater.y}%`,
                  '--floater-drift': `${floater.drift}px`,
                  '--floater-color': floater.color ?? '#fff7ae',
                } as CSSProperties}
                aria-hidden="true"
              >
                {floater.text}
                {floater.superEffective && floater.kind === 'damage' && (
                  <span className="floating-tag">SUPER!</span>
                )}
                {floater.crit && floater.kind === 'damage' && (
                  <span className="floating-tag is-crit-tag">CRÍTICO!</span>
                )}
              </span>
            ))}
            {captureFx && (
              <div
                className="capture-fx"
                aria-hidden="true"
                onClick={() => setCaptureFx((fx) => (fx && !fx.revealed ? { ...fx, revealed: true } : fx))}
              >
                <PokemonSprite speciesId={captureFx.speciesId} shiny={captureFx.shiny} size={120} animated />
                <span className={`capture-ball ${captureFx.success ? 'is-success' : 'is-fail'}`}>
                  <ItemIcon itemId={captureFx.ball} size={44} />
                </span>
                {captureFx.revealed && (
                <span ref={captureLabelRef} className={`capture-label ${captureFx.success ? 'is-success is-tada' : 'is-fail'}`}>
                  {captureFx.success
                    ? `Gotcha! ${speciesById(captureFx.speciesId).name} foi capturado!`
                    : `${speciesById(captureFx.speciesId).name} escapou da bola!`}
                </span>
                )}
              </div>
            )}
            {evolutionFx && (
              <button
                type="button"
                className="evolution-scene"
                aria-label={`${speciesById(evolutionFx.fromId).name} evoluiu para ${speciesById(evolutionFx.toId).name}!`}
                onClick={() => setEvolutionFx((fx) => (fx && fx.phase === 'alternando'
                  ? { ...fx, phase: 'revelado', showNew: true }
                  : null))}
              >
                <span className="evolution-stage">
                  <span className="evolution-sprite" aria-hidden="true">
                    <PokemonSprite
                      speciesId={evolutionFx.showNew ? evolutionFx.toId : evolutionFx.fromId}
                      size={168}
                      animated={evolutionFx.phase === 'revelado'}
                      className={evolutionFx.phase === 'alternando' ? 'is-silhouette-white' : ''}
                    />
                  </span>
                  <span className="dialogue-box evolution-dialogue">
                    {evolutionFx.phase === 'alternando'
                      ? `O quê? ${speciesById(evolutionFx.fromId).name} está evoluindo!`
                      : `Parabéns! ${speciesById(evolutionFx.fromId).name} evoluiu para ${speciesById(evolutionFx.toId).name}!`}
                    <span className="cursor-blink" aria-hidden="true">▼</span>
                  </span>
                </span>
              </button>
            )}
            {buffChips.length > 0 && (
              <div className="buff-row" aria-label="Buffs ativos">
                {buffChips.map((chip) => (
                  <span key={chip.label} className="buff-chip">
                    {chip.label} · {chip.seconds}s
                  </span>
                ))}
              </div>
            )}
          </section>
          <div className="goal-strip">
            <DialogueBox>
              <strong>Próxima Meta:</strong>{' '}
              {hint ?? (
                <>
                  {goal.text}
                  {goal.reward > 0 && <span className="goal-reward"> (+₽ {formatMoney(goal.reward)})</span>}
                </>
              )}
              <SegmentedBar fraction={goal.target > 0 ? goal.current / goal.target : 0} color="var(--blue)" />
              <span className="goal-progress tabular">
                <span className="sr-only">
                  {`Progresso da meta: ${goal.current} de ${goal.target}${!state.boss && stage.kind === 'route' && !state.clearedStages.includes(stage.index) ? `. Rota: ${Math.min(state.stageKos, BALANCE.enemy.kosToAdvance)} de ${BALANCE.enemy.kosToAdvance} KOs` : ''}`}
                </span>
                <span aria-hidden="true">
                  {goal.current}/{goal.target}
                  {!state.boss && stage.kind === 'route' && !state.clearedStages.includes(stage.index) &&
                    ` · rota ${Math.min(state.stageKos, BALANCE.enemy.kosToAdvance)}/${BALANCE.enemy.kosToAdvance} KOs`}
                </span>
              </span>
            </DialogueBox>
            {goalSeal && (
              <div key={goalSeal.id} className="goal-seal" role="status" aria-label={`Meta cumprida: ${goalSeal.text}`}>
                ✓ Meta cumprida!
                {goalSeal.reward > 0 && <> +₽ {formatMoney(goalSeal.reward)} resgatado!</>}
              </div>
            )}
          </div>

          {state.started && (
            <div className="meter-strip" aria-label="Medidores">
              <div
                className={`meter-row ${syncOn ? 'is-active' : ''}`}
                title={`Clique para encher. Cheia, ativa por ${BALANCE.synchrony.activeSeconds}s: dano ${formatDecimal(BALANCE.synchrony.damageMultiplier)}× e ₽ ${formatDecimal(BALANCE.synchrony.moneyMultiplier)}×.`}
              >
                <span>Sincronia{syncOn ? ' ativa!' : ''}</span>
                <SegmentedBar
                  fraction={syncOn ? Math.max(0, (state.synchronyUntil - now) / (BALANCE.synchrony.activeSeconds * 1000)) : state.synchronyMeter / 100}
                  color="var(--blue)"
                />
                <span className="tabular">{syncOn ? `${Math.ceil((state.synchronyUntil - now) / 1000)}s` : `${Math.floor(state.synchronyMeter)}%`}</span>
              </div>
              <p className="meter-hint">
                {syncOn
                  ? `Sincronia ativa: dano ${formatDecimal(BALANCE.synchrony.damageMultiplier)}× e ₽ ${formatDecimal(BALANCE.synchrony.moneyMultiplier)}×!`
                  : `Segure Atacar, o selvagem ou Espaço para encher a Sincronia: cheia, dano ${formatDecimal(BALANCE.synchrony.damageMultiplier)}× e ₽ ${formatDecimal(BALANCE.synchrony.moneyMultiplier)}× por ${BALANCE.synchrony.activeSeconds}s.`}
              </p>
              {(state.keyStone || state.megaStones.length > 0) && (
                <div className={`meter-row ${state.megaMeter >= 100 && megaStone ? 'is-mega-ready' : ''}`}>
                  <span>Mega{megaForm ? ' ativa!' : megaStone ? ` · ${megaStone.name}` : ' · sem pedra do parceiro'}</span>
                  <SegmentedBar
                    fraction={megaForm ? Math.max(0, (state.megaActiveUntil - now) / (BALANCE.mega.durationSeconds * 1000)) : state.megaMeter / 100}
                    color="var(--red)"
                  />
                  <span className="tabular">{megaForm ? `${Math.ceil((state.megaActiveUntil - now) / 1000)}s` : `${Math.floor(state.megaMeter)}%`}</span>
                </div>
              )}
              {state.betweenRuns && (
                <DialogueBox>
                  <strong>Entre jornadas:</strong> ajuste talentos/Keystone no botão Progresso, no topo, e
                  comece quando estiver pronto.
                </DialogueBox>
              )}
            </div>
          )}

          <div className="command-grid" aria-label="Comandos de batalha">
            <CommandButton
              className="command-attack"
              aria-label={`Atacar, ${formatDecimal(damageNow)} de dano. Segure para atacar continuamente.`}
              onClick={(e) => { if (e.detail === 0) click(); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.repeat) e.preventDefault();
              }}
              onPointerDown={(e) => { e.preventDefault(); startHold(); }}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onContextMenu={(e) => e.preventDefault()}
            >
              Atacar
              <span className="command-sub tabular">{formatDecimal(damageNow)} de dano · segure</span>
            </CommandButton>
            {state.boss ? (
              <CommandButton className="command-flee" onClick={fleeBoss}>
                Fugir do chefe
                <span className="command-sub">sem punição</span>
              </CommandButton>
            ) : isBossStage ? (
              <CommandButton className="command-pokemon" onClick={startBoss}>
                Desafiar {stage.leader}
                <span className="command-sub">
                  {stage.badge ?? 'batalha com timer'}
                  {state.clearedStages.includes(stage.index) ? ' · revanche' : ''}
                </span>
              </CommandButton>
            ) : (
              <CommandButton
                className="command-pokemon"
                disabled={state.stage >= state.maxStageUnlocked}
                onClick={() => travel(state.stage + 1)}
              >
                Próxima etapa
                <span className="command-sub">
                  {state.stage < state.maxStageUnlocked
                    ? stageByIndex(state.stage + 1).name
                    : 'limpe a rota para abrir'}
                </span>
              </CommandButton>
            )}
            <CommandButton
              aria-label={`Capturar com ${itemById(captureBall).name}, ${state.inventory[captureBall] ?? 0} no estoque${effectiveBall && effectiveBall !== state.selectedBall ? ` (${itemById(state.selectedBall).name} zerada, usando fallback)` : ''}`}
              onClick={onThrowBall}
              className={`command-capture ${effectiveBall ? '' : 'is-empty'}`}
              aria-disabled={!effectiveBall}
            >
              <span className="command-with-icon">
                <ItemIcon itemId={captureBall} size={24} />
                Capturar · {itemById(captureBall).name} ×{state.inventory[captureBall] ?? 0}
              </span>
              <span className="command-sub">
                {state.boss
                  ? 'chefe não é capturável'
                  : !effectiveBall
                    ? 'sem bolas comuns — compre na Mochila'
                    : effectiveBall !== state.selectedBall
                      ? `${itemById(state.selectedBall).name} zerada — fallback · auto: ${autoCaptureLabel(state.autoCapture)}`
                      : `lançar agora · auto: ${autoCaptureLabel(state.autoCapture)}`}
              </span>
            </CommandButton>
            {megaStone ? (
              <CommandButton
                className={`command-mega ${state.megaMeter >= 100 && !megaForm ? 'is-ready' : ''} ${megaForm ? 'is-active' : ''}`}
                disabled={!canActivateMega(state, now)}
                onClick={() => {
                  stopHold();
                  activateMegaAction();
                }}
              >
                {megaForm ? `${megaForm.megaName} ativa!` : 'Mega Evoluir!'}
                <span className="command-sub">
                  {megaForm
                    ? 'janela de poder alto'
                    : state.megaUsedBattleId === state.battleId
                      ? 'já usada nesta batalha'
                      : state.megaMeter >= 100
                        ? `${megaStone.megaName} pronta`
                        : `medidor ${Math.floor(state.megaMeter)}% — clique para carregar`}
                </span>
              </CommandButton>
            ) : (state.inventory['x-attack'] ?? 0) > 0 ? (
              <CommandButton className="command-item" onClick={() => applyItem('x-attack')}>
                X-Attack ×{state.inventory['x-attack']}
                <span className="command-sub">dano 2× por 60s</span>
              </CommandButton>
            ) : (
              <CommandButton className="command-flee" disabled={state.stage <= 1} onClick={() => travel(state.stage - 1)}>
                Etapa anterior
                <span className="command-sub">
                  {state.stage > 1 ? stageByIndex(state.stage - 1).name : 'início da jornada'}
                </span>
              </CommandButton>
            )}
          </div>
          {isBossStage && !state.boss && state.clearedStages.includes(stage.index) &&
            state.stage < state.maxStageUnlocked && (
              <CommandButton className="next-stage-button" onClick={() => travel(state.stage + 1)}>
                Próxima etapa: {stageByIndex(state.stage + 1).name} →
              </CommandButton>
            )}
          {stage.kind === 'champion' && !state.boss && state.clearedStages.includes(stage.index) && (
            <CommandButton className="next-stage-button" onClick={() => selectTab('progresso')}>
              Liga vencida! Progresso: talentos e Rebirth →
            </CommandButton>
          )}

          <div className="autobola">
            <button
              type="button"
              className="autobola-toggle"
              aria-expanded={autoCaptureOpen}
              onClick={() => setAutoCaptureOpen((open) => !open)}
            >
              Pokébola automática: <strong>{autoCaptureLabel(state.autoCapture)}</strong>
              <span aria-hidden="true">{autoCaptureOpen ? ' ▴' : ' ▾'}</span>
            </button>
            {autoCaptureOpen && (
              <div className="autobola-panel" role="group" aria-label="Configuração da Pokébola automática">
                <div className="autobola-row">
                  <button type="button" aria-pressed={state.autoCapture.mode === 'always'}
                    className={state.autoCapture.mode === 'always' ? 'is-on' : ''}
                    onClick={() => setAutoCapture({ ...state.autoCapture, mode: 'always' })}>
                    Sempre
                  </button>
                  <button type="button" aria-pressed={state.autoCapture.mode === 'never'}
                    className={state.autoCapture.mode === 'never' ? 'is-on' : ''}
                    onClick={() => setAutoCapture({ ...state.autoCapture, mode: 'never' })}>
                    Nunca
                  </button>
                </div>
                <p className="autobola-hint">Ou só quando for (pode combinar):</p>
                <div className="autobola-row">
                  <button type="button" aria-pressed={state.autoCapture.mode === 'rules' && state.autoCapture.shiny}
                    className={state.autoCapture.mode === 'rules' && state.autoCapture.shiny ? 'is-on' : ''}
                    onClick={() => setAutoCapture(toggleAutoRule(state.autoCapture, 'shiny'))}>
                    ✦ Shiny
                  </button>
                  <button type="button" aria-pressed={state.autoCapture.mode === 'rules' && state.autoCapture.newSpecies}
                    className={state.autoCapture.mode === 'rules' && state.autoCapture.newSpecies ? 'is-on' : ''}
                    onClick={() => setAutoCapture(toggleAutoRule(state.autoCapture, 'newSpecies'))}>
                    Espécie nova
                  </button>
                  <button type="button" aria-pressed={state.autoCapture.mode === 'rules' && state.autoCapture.rare}
                    className={state.autoCapture.mode === 'rules' && state.autoCapture.rare ? 'is-on' : ''}
                    onClick={() => setAutoCapture(toggleAutoRule(state.autoCapture, 'rare'))}>
                    Raridade alta
                  </button>
                </div>
                {state.autoCapture.mode === 'rules' && state.autoCapture.rare && (
                  <div className="autobola-row" role="radiogroup" aria-label="A partir de qual raridade">
                    {([['rare', 'Rara'], ['very-rare', 'Muito rara'], ['legendary', 'Só lendário']] as const).map(([tier, label]) => (
                      <button key={tier} type="button" role="radio"
                        aria-checked={state.autoCapture.rareTier === tier}
                        className={state.autoCapture.rareTier === tier ? 'is-on' : ''}
                        onClick={() => setAutoCapture({ ...state.autoCapture, mode: 'rules', rareTier: tier })}>
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <p className="autobola-hint">
                  Vale no KO e no retorno offline (espécie nova/raridade). O botão Capturar
                  sempre lança na mão, e a Master Ball nunca sai sozinha.
                </p>
              </div>
            )}
          </div>
          <p className="dps-line tabular">
            <span className="sr-only">
              {`Clique ${formatDecimal(damageNow)}. ${teamAutoDamageUnlocked(state) ? `Time ${formatDecimal(dpsNow)} DPS` : 'Time sem dano automático'}. Pokédex ${state.dexCaught.filter((id) => id <= 151).length} de 151.`}
            </span>
            <span aria-hidden="true">
            Clique {formatDecimal(damageNow)} ·{' '}
            {teamAutoDamageUnlocked(state)
              ? `Time ${formatDecimal(dpsNow)} DPS${Math.abs(dpsNow - dpsBase) > 0.05 ? ` (base ${formatDecimal(dpsBase)} + tipo/buffs)` : ''}`
              : 'Time: capture 1 Pokémon p/ dano automático'}{' '}
            · Pokédex{' '}
            {state.dexCaught.filter((id) => id <= 151).length}/151
            </span>
          </p>
            </>
          )}
        </section>

        <section className="side-column">
          <nav className="tabs" role="tablist" aria-label="Menus">
            <AngularTab id="tab-equipe" controls="panel-equipe" selected={tab === 'equipe'} hotkey="P" onClick={() => selectTab('equipe')}>Equipe</AngularTab>
            <AngularTab id="tab-mochila" controls="panel-mochila" selected={tab === 'mochila'} hotkey="B" onClick={() => selectTab('mochila')}>Mochila</AngularTab>
            <AngularTab id="tab-pokedex" controls="panel-pokedex" selected={tab === 'pokedex'} hotkey="D" onClick={() => selectTab('pokedex')}>Pokédex</AngularTab>
            {journeyUnlocked && (
              <AngularTab id="tab-jornada" controls="panel-jornada" selected={tab === 'jornada'} hotkey="J" onClick={() => selectTab('jornada')}>Jornada</AngularTab>
            )}
            <AngularTab id="tab-menu" controls="panel-menu" selected={tab === 'menu'} hotkey="N" onClick={() => selectTab('menu')}>Menu</AngularTab>
          </nav>
          <div
            key={tab}
            id={`panel-${tab}`}
            role={tab === 'batalha' || tab === 'roleta' || tab === 'progresso' ? 'region' : 'tabpanel'}
            aria-labelledby={tab === 'batalha' || tab === 'roleta' || tab === 'progresso' ? undefined : `tab-${tab}`}
            aria-label={tab === 'batalha' ? 'Equipe' : tab === 'roleta' ? 'Roleta' : tab === 'progresso' ? 'Progresso' : undefined}
            className="panel-wrap"
          >
            {tab === 'equipe' && <TeamPanel state={state} />}
            {tab === 'mochila' && <BagPanel state={state} />}
            {tab === 'pokedex' && (
              <DexPanel state={state} onSelect={onDexSelect} />
            )}
            {tab === 'roleta' && rouletteUnlocked && <RoulettePanel state={state} />}
            {tab === 'jornada' && journeyUnlocked && (
              <JourneyPanel
                state={state}
                onTravel={() => {
                  if (window.innerWidth <= 760) selectTab('batalha');
                }}
              />
            )}
            {tab === 'progresso' && progressUnlocked && (
              <ProgressPanel state={state} onRebirthRequest={() => setRebirthConfirm(true)} />
            )}
            {tab === 'batalha' && <TeamPanel state={state} />}
            {tab === 'menu' && <MenuPanel state={state} />}
          </div>
        </section>
      </div>

      <nav className="bottom-nav" aria-label="Navegação">
        <button type="button" data-label="Batalha" className={tab === 'batalha' ? 'is-selected' : ''} aria-current={tab === 'batalha' ? 'page' : undefined} onClick={() => selectTab('batalha')}>
          <TabIcon label="Batalha" />
          <span className="tab-label">Batalha</span>
        </button>
        <button type="button" data-label="Equipe" className={tab === 'equipe' ? 'is-selected' : ''} aria-current={tab === 'equipe' ? 'page' : undefined} onClick={() => selectTab('equipe')}>
          <TabIcon label="Equipe" />
          <span className="tab-label">Equipe</span>
        </button>
        <button type="button" data-label="Mochila" className={tab === 'mochila' ? 'is-selected' : ''} aria-current={tab === 'mochila' ? 'page' : undefined} onClick={() => selectTab('mochila')}>
          <TabIcon label="Mochila" />
          <span className="tab-label">Mochila</span>
        </button>
        <button type="button" data-label="Pokédex" className={tab === 'pokedex' ? 'is-selected' : ''} aria-current={tab === 'pokedex' ? 'page' : undefined} onClick={() => selectTab('pokedex')}>
          <TabIcon label="Pokédex" />
          <span className="tab-label">Pokédex</span>
        </button>
        {journeyUnlocked && (
          <button type="button" data-label="Jornada" className={tab === 'jornada' ? 'is-selected' : ''} aria-current={tab === 'jornada' ? 'page' : undefined} onClick={() => selectTab('jornada')}>
            <TabIcon label="Jornada" />
            <span className="tab-label">Jornada</span>
          </button>
        )}
        <button type="button" data-label="Menu" className={tab === 'menu' ? 'is-selected' : ''} aria-current={tab === 'menu' ? 'page' : undefined} onClick={() => selectTab('menu')}>
          <TabIcon label="Menu" />
          <span className="tab-label">Menu</span>
        </button>
      </nav>


      {state.started && (tutorialOpen || !settings.tutorialSeen) && (
        <div className="tutorial-overlay" role="dialog" aria-modal="true" aria-label="Tutorial">
          <div className="tutorial-card" key={tutorialStep}>
            <div className="tutorial-icon" aria-hidden="true">{TUTORIAL_STEPS[tutorialStep].icon}</div>
            <h2 className="title-font">{TUTORIAL_STEPS[tutorialStep].title}</h2>
            <p>{TUTORIAL_STEPS[tutorialStep].text}</p>
            <div className="tutorial-dots" aria-hidden="true">
              {TUTORIAL_STEPS.map((_, i) => (
                <span key={i} className={i === tutorialStep ? 'is-active' : ''} />
              ))}
            </div>
            <div className="modal-actions">
              <CommandButton onClick={() => { setTutorialStep(0); markTutorialSeen(); }}>Pular tutorial</CommandButton>
              {tutorialStep < TUTORIAL_STEPS.length - 1 ? (
                <CommandButton onClick={() => setTutorialStep(tutorialStep + 1)}>Próximo</CommandButton>
              ) : (
                <CommandButton onClick={() => { setTutorialStep(0); markTutorialSeen(); }}>Começar a jogar!</CommandButton>
              )}
            </div>
          </div>
        </div>
      )}

      {!state.started && (
        <Modal label="Escolha seu Pokémon inicial">
          <DialogueBox>
            <p>
              <strong>Professor Carvalho:</strong> Bem-vindo a Kanto, treinador! Sua jornada
              até a Liga Pokémon começa agora. Escolha seu parceiro:
            </p>
            <div className="starter-row">
              {STARTER_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="starter-choice"
                  onClick={() => chooseStarter(id)}
                >
                  <PokemonSprite speciesId={id} size={96} alt={speciesById(id).name} />
                  <strong>{speciesById(id).name}</strong>
                  <span>{speciesById(id).types.join(' / ')}</span>
                </button>
              ))}
            </div>
          </DialogueBox>
        </Modal>
      )}

      {state.started && legacyOffer && (
        <Modal label="Pacote de legado">
          <DialogueBox>
            <p>
              <strong>Pacote de legado:</strong> encontramos seu save do PokéClicker antigo
              ({legacyOffer.badges} insígnias, {legacyOffer.seenIds.length} espécies).
              Quer começar a nova jornada reconhecido como <strong>Veterano de Kanto</strong>,
              com a Pokédex antiga marcada como vista e ₽ {formatMoney(legacyOffer.welcomeMoney)}{' '}
              de boas-vindas?
            </p>
            <div className="modal-actions">
              <CommandButton onClick={declineLegacy}>Começar do zero</CommandButton>
              <CommandButton onClick={acceptLegacy}>Aceitar legado</CommandButton>
            </div>
          </DialogueBox>
        </Modal>
      )}

      {offlineReport && (
        <Modal label="Bem-vindo de volta" onClose={dismissOffline}>
          <DialogueBox>
            <p>
              <strong>Bem-vindo de volta!</strong> Enquanto você estava fora, seu time
              derrotou {formatMoney(offlineReport.kills)} Pokémon, juntou ₽{' '}
              {formatMoney(offlineReport.money)} e ganhou {formatMoney(offlineReport.xp)} XP.
              {offlineReport.captures.length > 0 &&
                ` Capturou ${offlineReport.captures.length}: ${offlineReport.captures
                  .map((c) => speciesById(c.speciesId).name + (c.shiny ? ' ✦' : ''))
                  .join(', ')}.`}
              {offlineReport.ballsUsed > 0 &&
                ` Usou ${offlineReport.ballsUsed} bola(s) do estoque.`}
              {offlineReport.hatched > 0 && ` ${offlineReport.hatched} ovo(s) chocaram!`}
              {offlineReport.sonho &&
                ' Sonho Compartilhado: Sincronia cheia, giro grátis pronto e dano ampliado por 2 min!'}
            </p>
            <div className="modal-actions">
              <CommandButton onClick={dismissOffline}>Continuar</CommandButton>
            </div>
          </DialogueBox>
        </Modal>
      )}

      {megaScene && (
        <MegaCinematic
          speciesId={megaScene.speciesId}
          megaSpriteId={megaScene.megaSpriteId}
          megaName={megaScene.megaName}
          shiny={megaScene.shiny}
          skippable={state.seenMegaAnimation}
          onDone={() => {
            markAnimationSeen('mega');
            setMegaScene(null);
          }}
        />
      )}

      {rebirthConfirm && !rebirthScene && (
        <Modal label="Confirmar Rebirth" onClose={() => setRebirthConfirm(false)}>
          <DialogueBox>
            <p>
              <strong>Renascer por {prestigeReward(state)} PM?</strong>
            </p>
            <p>
              <strong>Reseta:</strong> ₽, rota (volta à Rota 1), níveis do time e itens.
              <br />
              <strong>Fica:</strong> Pokédex ({state.dexCaught.filter((id) => id <= 151).length}/151),
              shinies ({state.dexShiny.length}), insígnias ({state.badges.length}/8), Mega
              Stones ({state.megaStones.length}/17), Key Stone, PM e talentos.
            </p>
            <div className="modal-actions">
              <CommandButton onClick={() => setRebirthConfirm(false)}>Ainda não</CommandButton>
              <CommandButton
                onClick={() => {
                  setRebirthConfirm(false);
                  setRebirthScene({ pmGained: prestigeReward(state), runNumber: state.runNumber });
                }}
              >
                Renascer
              </CommandButton>
            </div>
          </DialogueBox>
        </Modal>
      )}

      {rebirthScene && (
        <RebirthScene
          pmGained={rebirthScene.pmGained}
          runNumber={rebirthScene.runNumber}
          skippable={state.seenRebirthAnimation}
          onMidpoint={() => rebirthAction()}
          onDone={() => {
            markAnimationSeen('rebirth');
            setRebirthScene(null);
            selectTab('progresso');
            void celebrateWithConfetti('rebirth');
          }}
        />
      )}

      {(toast || celebrations.length > 0) && (
        <div className="stage-notices">
          {toast && (
            <div className="toast" role="status">
              <span className="toast-text">{toast}</span>
              <button
                type="button"
                className="toast-close"
                aria-label="Fechar aviso"
                onClick={() => showToast(null)}
              >
                ×
              </button>
            </div>
          )}
          {celebrations.length > 0 && (
            <div className="celebration-stack" aria-live="polite">
              {celebrations.map((c) => (
                <div key={c.id} className="celebration">
                  {c.fromId && c.speciesId && (
                    <span className="celebration-sprites">
                      <PokemonSprite speciesId={c.fromId} size={38} />
                      <span aria-hidden="true">→</span>
                      <PokemonSprite speciesId={c.speciesId} size={46} />
                    </span>
                  )}
                  {!c.fromId && c.speciesId && <PokemonSprite speciesId={c.speciesId} size={46} />}
                  <div>
                    <strong className="title-font">{c.title}</strong>
                    <p>{c.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      )}

    </main>
  );
}
