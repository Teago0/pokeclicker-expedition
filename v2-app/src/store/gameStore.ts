import { create } from 'zustand';
import { BALL_IDS, type BallId } from '../data/items';
import { BALANCE } from '../config/balance';
import {
  buyClickUpgrade,
  buyImprovement,
  buyItem,
  buySlot,
  claimLegacy,
  spinRoulette,
  useItem,
  type LegacyPackage,
  type RouletteResult,
} from '../core/economy';
import {
  activateMega,
  autoTeam,
  bringFromBox,
  chooseStarter,
  clickAttack,
  fleeBoss,
  setPartner,
  startBoss,
  startStoneChallenge,
  swapWithBox,
  throwBall,
  tick,
  travelToStage,
} from '../core/engine';
import { applyOffline, offlineProgress, type OfflineReport } from '../core/offline';
import { applyPrestige } from '../core/prestige';
import { claimFuji, claimStone, loadPreset, savePreset, stoneAction } from '../core/progression';
import { speciesById } from '../data/pokemon';
import {
  beginRun,
  buyTalent,
  respecTalents,
  setActiveKeystone,
} from '../core/talents';
import { systemRng } from '../core/rng';
import type { GameEvent, GameState } from '../core/types';
import { audio } from '../platform/audio';
import { readLegacyPackage } from '../platform/savefile';
import { LEGACY_SAVE_KEY, SaveStore } from '../platform/storage';
import { newGame } from '../core/engine';

/**
 * Store Zustand fora do React (Fase 0 §4): o loop escreve aqui sem passar
 * por componente; a UI assina só a fatia que exibe. Loop com acumulador de
 * passo fixo (100 ms) e teto de catch-up — aba em segundo plano cai no
 * cálculo offline, não simula milhares de passos.
 */
export interface Settings {
  muted: boolean;
  volume: number;
  tutorialSeen: boolean;
  /** Camada retrô opcional; desligada até o jogador ligar no Menu. */
  zzfxEnabled: boolean;
}

const SETTINGS_KEY = 'pokeclicker_v2_settings';

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      return {
        muted: parsed.muted ?? false,
        volume: parsed.volume ?? 0.7,
        tutorialSeen: parsed.tutorialSeen ?? false,
        zzfxEnabled: parsed.zzfxEnabled ?? false,
      };
    }
  } catch {
    /* settings corrompidas voltam ao padrão */
  }
  return { muted: false, volume: 0.7, tutorialSeen: false, zzfxEnabled: false };
}

interface GameStore {
  state: GameState;
  /** Eventos recentes do core (FX consome por `seq` e ignora os velhos). */
  events: { seq: number; event: GameEvent }[];
  offlineReport: OfflineReport | null;
  legacyOffer: LegacyPackage | null;
  settings: Settings;
  tutorialOpen: boolean;
  /** Pausa de leitura (Pokédex/Zona de Perigo): loop não consome bolas atrás. */
  uiPaused: boolean;
  /** Donos nomeados da pausa, com contador por dono (efeitos podem remontar). */
  uiPauseOwners: Record<string, number>;
  /** Modo ADM secreto: isolado do save real, nunca persistido. */
  adm: boolean;
  toast: string | null;
  chooseStarter: (starterId: number) => void;
  click: () => void;
  throwBall: () => void;
  startBoss: () => void;
  fleeBoss: () => void;
  travel: (stage: number) => void;
  setBall: (ball: BallId) => void;
  setAutoCapture: (config: GameState['autoCapture']) => void;
  setPartner: (index: number) => void;
  renameMember: (index: number, nickname: string) => void;
  swapWithBox: (teamIndex: number, boxIndex: number) => void;
  bringFromBox: (boxIndex: number) => void;
  autoTeam: () => void;
  buyItem: (itemId: string, qty?: number) => void;
  buyClickUpgrade: () => void;
  buySlot: () => void;
  buyImprovement: (id: string) => void;
  useItem: (itemId: string, teamIndex?: number) => void;
  spinRoulette: (spins: number) => RouletteResult;
  toggleAutoAdvance: () => void;
  dismissOffline: () => void;
  acceptLegacy: () => void;
  declineLegacy: () => void;
  setMuted: (muted: boolean) => void;
  setTutorialOpen: (open: boolean) => void;
  acquireUiPause: (owner: string) => void;
  releaseUiPause: (owner: string) => void;
  markTutorialSeen: () => void;
  setVolume: (volume: number) => void;
  setZzfxEnabled: (enabled: boolean) => void;
  toggleAdm: () => void;
  admGrant: (kind: 'money' | 'balls' | 'level' | 'unlock' | 'pm' | 'mega') => void;
  activateMega: () => void;
  selectMegaStone: (stoneId: string) => void;
  claimFuji: (choiceStoneId?: string) => void;
  claimStone: (stoneId: string) => void;
  challengeStone: (stoneId: string) => void;
  rebirth: () => void;
  buyTalent: (id: string) => void;
  respecTalents: () => void;
  setActiveKeystone: (id: string | null) => void;
  beginRun: () => void;
  setTargetSpecies: (speciesId: number | null) => void;
  setOfflineFocus: (focus: GameState['offlineFocus']) => void;
  savePreset: (slot: number) => void;
  loadPreset: (slot: number) => void;
  togglePiloto: () => void;
  setMartSettings: (target: number, spendCap: number) => void;
  setAutoCaptureSettings: (ball: BallId, spendCap: number) => void;
  markAnimationSeen: (kind: 'mega' | 'rebirth') => void;
  importState: (state: GameState) => boolean;
  resetGame: () => boolean;
  showToast: (text: string | null) => void;
}

const saveStore = new SaveStore(localStorage);
const bootNow = Date.now();
const loaded = saveStore.load(bootNow);
const initial = loaded ?? newGame(bootNow);
const bootReport = loaded && loaded.started ? offlineProgress(initial, bootNow) : null;
const bootApplied =
  bootReport && bootReport.kills > 0
    ? applyOffline(initial, bootReport, systemRng, bootNow)
    : null;
const legacyOffer =
  !initial.legacyClaimed && initial.started === false
    ? readLegacyPackage(localStorage.getItem(LEGACY_SAVE_KEY))
    : !initial.legacyClaimed
      ? readLegacyPackage(localStorage.getItem(LEGACY_SAVE_KEY))
      : null;

let eventSeq = 0;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let admSnapshot: GameState | null = null;

type SaveFailureKind = 'quota' | 'future-schema';
const SAVE_FAILURE_MESSAGES: Record<SaveFailureKind, string> = {
  quota:
    'Não consegui salvar neste navegador — copie o backup no Menu para não perder a coleção.',
  'future-schema':
    'Há um save de uma versão mais nova preservado neste navegador. Atualize o jogo para continuar sem apagar esse progresso.',
};
const saveFailureToastsShown = new Set<SaveFailureKind>();
let bootToast: string | null = null;

function saveFailureKind(bothSlots: boolean): SaveFailureKind {
  if (
    saveStore.hasProtectedFutureSave() &&
    (bothSlots || saveStore.protectedFutureSlotCount() >= 2)
  ) {
    return 'future-schema';
  }
  return 'quota';
}

function noteSaveFailure(kind: SaveFailureKind, deferToast = false): void {
  if (saveFailureToastsShown.has(kind)) return;
  saveFailureToastsShown.add(kind);
  if (deferToast) {
    bootToast = SAVE_FAILURE_MESSAGES[kind];
    return;
  }
  useGameStore.getState().showToast(SAVE_FAILURE_MESSAGES[kind]);
}

function persistSave(state: GameState, now = Date.now(), bothSlots = false): boolean {
  const saved = bothSlots ? saveStore.saveBoth(state, now) : saveStore.save(state, now);
  if (!saved) noteSaveFailure(saveFailureKind(bothSlots));
  return saved;
}

// Offline aplicado no boot é reivindicado na hora. Se a aba morrer antes
// do autosave de 3 s, o mesmo período não pode pagar/capturar de novo.
if (bootApplied) {
  const persisted = saveStore.save(
    { ...bootApplied.state, lastSeenAt: bootNow },
    bootNow,
  );
  if (!persisted) noteSaveFailure(saveFailureKind(false), true);
}
if (!bootToast && saveStore.hasProtectedFutureSave()) {
  noteSaveFailure('future-schema', true);
}

function cancelPendingSave(): void {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
}

function scheduleSave(state: GameState): void {
  if (admSnapshot) return; // ADM nunca grava no save real
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (admSnapshot) return;
    const now = Date.now();
    const current = useGameStore.getState().state;
    persistSave({ ...current, lastSeenAt: now }, now);
  }, 3000);
  void state;
}

/** Flush imediato de saída/ocultação; cancela o debounce para não duplicar. */
export function flushSave(): boolean {
  if (admSnapshot) return false;
  cancelPendingSave();
  const now = Date.now();
  const { state } = useGameStore.getState();
  return persistSave({ ...state, lastSeenAt: now }, now);
}

function playEventSounds(events: GameEvent[]): void {
  for (const event of events) {
    switch (event.type) {
      case 'enemyHit':
        audio.hit(event.crit);
        break;
      case 'enemyDefeated':
        audio.ko();
        break;
      case 'captureAttempt':
        audio.throwBall();
        if (event.success) setTimeout(() => audio.captureSuccess(), 650);
        else setTimeout(() => audio.captureFail(), 650);
        break;
      case 'levelUp':
        if (event.isPartner) audio.levelUp();
        break;
      case 'evolved':
        audio.evolution();
        break;
      case 'bossWon':
        audio.gymWin();
        break;
      case 'bossLost':
        audio.bossLose();
        break;
      case 'eggHatched':
        audio.hatch();
        break;
      case 'goalCompleted':
        audio.levelUp();
        break;
      case 'megaActivated':
        audio.megaEvolution();
        break;
      case 'megaStoneObtained':
        audio.talentUnlock();
        break;
      case 'rebirth':
        audio.rebirth();
        break;
      case 'talentBought':
        audio.talentUnlock();
        break;
      case 'synchronyStarted':
        audio.synchrony();
        break;
      default:
        break;
    }
  }
}

const settings = loadSettings();
audio.muted = settings.muted;
audio.volume = settings.volume;
audio.zzfxEnabled = settings.zzfxEnabled;

export const useGameStore = create<GameStore>((set, get) => {
  const apply = (state: GameState, events: GameEvent[] = []) => {
    playEventSounds(events);
    set((s) => ({
      state,
      events: [...s.events, ...events.map((event) => ({ seq: ++eventSeq, event }))].slice(-60),
    }));
    scheduleSave(state);
  };

  return {
    state: bootApplied ? bootApplied.state : initial,
    events: [],
    offlineReport: bootApplied ? bootApplied.report : null,
    legacyOffer,
    settings,
    tutorialOpen: false,
    uiPaused: false,
    uiPauseOwners: {},
    adm: false,
    toast: bootToast,

    chooseStarter: (starterId) => {
      audio.unlock();
      apply(chooseStarter(get().state, starterId, systemRng, Date.now()));
    },
    click: () => {
      audio.unlock();
      const { state, events } = clickAttack(get().state, systemRng, Date.now());
      apply(state, events);
    },
    throwBall: () => {
      audio.unlock();
      const before = get().state;
      const { state, events } = throwBall(before, systemRng, Date.now());
      if (state === before) {
        const masterOnly = (before.inventory['master-ball'] ?? 0) > 0;
        get().showToast(
          before.boss
            ? 'Pokémon de treinador não pode ser capturado!'
            : masterOnly
              ? 'Só restou a Master Ball: ela nunca sai sozinha. Selecione-a na Mochila para usar de propósito.'
              : 'Sem Pokébolas! Compre na Mochila.',
        );
      }
      apply(state, events);
    },
    startBoss: () => {
      audio.unlock();
      const { state, events } = startBoss(get().state, systemRng, Date.now());
      apply(state, events);
    },
    fleeBoss: () => apply(fleeBoss(get().state, systemRng, Date.now())),
    travel: (stage) => apply(travelToStage(get().state, stage, systemRng, Date.now())),
    setBall: (ball) => {
      // Bola zerada não seleciona: selecionar desligava a captura sem
      // querer (teste 16/12/2026). Mantém a anterior e avisa.
      if ((get().state.inventory[ball] ?? 0) === 0) {
        get().showToast('Sem estoque dessa bola — compre na PokéMart para selecionar.');
        return;
      }
      apply({ ...get().state, selectedBall: ball });
    },
    setAutoCapture: (config) => apply({ ...get().state, autoCapture: config }),
    setPartner: (index) => apply(setPartner(get().state, index)),
    renameMember: (index, nickname) => {
      const state = get().state;
      if (index < 0 || index >= state.team.length) return;
      const clean = nickname.trim().slice(0, 12);
      apply({
        ...state,
        team: state.team.map((member, i) =>
          i === index ? { ...member, nickname: clean || undefined } : member,
        ),
      });
    },
    swapWithBox: (teamIndex, boxIndex) => {
      const before = get().state;
      const after = swapWithBox(before, teamIndex, boxIndex);
      if (after === before) {
        get().showToast('Selecione um membro do time (que não seja o parceiro) para trocar com a caixa.');
      }
      apply(after);
    },
    bringFromBox: (boxIndex) => apply(bringFromBox(get().state, boxIndex)),
    autoTeam: () => {
      const before = get().state;
      const after = autoTeam(before);
      const same =
        before.team.length === after.team.length &&
        before.team.every((m, i) => m.speciesId === after.team[i].speciesId);
      get().showToast(same ? 'Seu time já é o melhor disponível.' : 'Melhor time equipado!');
      apply(after);
    },
    buyItem: (itemId, qty = 1) => {
      const before = get().state;
      const after = buyItem(before, itemId, qty);
      if (after === before) get().showToast('₽ insuficiente.');
      else {
        audio.purchase();
        // Comprar bola limpa o aviso antigo de “sem bolas” da tela e da
        // árvore de acessibilidade; ele não pode sobreviver ao estoque.
        if ((BALL_IDS as readonly string[]).includes(itemId) && /sem (bolas|pokébolas|estoque dessa bola)|master ball (ficou guardada|nunca sai)|só restou a master/i.test(get().toast ?? '')) {
          get().showToast(null);
        }
      }
      apply(after);
    },
    buyClickUpgrade: () => {
      const before = get().state;
      const after = buyClickUpgrade(before);
      if (after === before) get().showToast('₽ insuficiente para o upgrade.');
      else audio.purchase();
      apply(after);
    },
    buySlot: () => {
      const before = get().state;
      let after = buySlot(before);
      if (after === before) get().showToast('₽ insuficiente para o slot.');
      else {
        audio.purchase();
        // Slot novo já equipa quem esperava na Caixa (e avisa).
        if (after.box.length > 0 && after.team.length < after.slotsUnlocked) {
          const name = speciesById(after.box[0].speciesId).name;
          after = bringFromBox(after, 0);
          get().showToast(`Slot aberto! ${name} saiu da Caixa e entrou no time.`);
        } else {
          get().showToast('Slot do time aberto! Capture ou traga alguém da Caixa.');
        }
      }
      apply(after);
    },
    buyImprovement: (id) => {
      const before = get().state;
      const after = buyImprovement(before, id);
      if (after === before) get().showToast('₽ insuficiente para a melhoria.');
      else audio.purchase();
      apply(after);
    },
    useItem: (itemId, teamIndex) => {
      const result = useItem(get().state, itemId, systemRng, Date.now(), teamIndex);
      if (!result.ok && result.message) get().showToast(result.message);
      if (result.ok && (itemId === 'oran-berry' || itemId === 'sacred-ash')) audio.heal();
      apply(result.state, result.events);
    },
    spinRoulette: (spins) => {
      audio.unlock();
      const result = spinRoulette(get().state, spins, systemRng, Date.now());
      if (!result.ok && result.message) get().showToast(result.message);
      apply(result.state, result.events);
      return result;
    },
    toggleAutoAdvance: () =>
      apply({ ...get().state, autoAdvance: !get().state.autoAdvance }),
    dismissOffline: () => set({ offlineReport: null }),
    acceptLegacy: () => {
      const offer = get().legacyOffer;
      if (offer) apply(claimLegacy(get().state, offer));
      set({ legacyOffer: null });
    },
    declineLegacy: () => {
      apply({ ...get().state, legacyClaimed: true });
      set({ legacyOffer: null });
    },
    setMuted: (muted) => {
      audio.setMuted(muted);
      const next = { ...get().settings, muted };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      set({ settings: next });
    },
    setVolume: (volume) => {
      audio.setVolume(volume);
      const next = { ...get().settings, volume };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      set({ settings: next });
    },
    setZzfxEnabled: (zzfxEnabled) => {
      audio.setZzfxEnabled(zzfxEnabled);
      const next = { ...get().settings, zzfxEnabled };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      set({ settings: next });
    },
    setTutorialOpen: (open) => set({ tutorialOpen: open }),
    acquireUiPause: (owner) =>
      set((s) => {
        const uiPauseOwners = { ...s.uiPauseOwners, [owner]: (s.uiPauseOwners[owner] ?? 0) + 1 };
        return { uiPauseOwners, uiPaused: true };
      }),
    releaseUiPause: (owner) =>
      set((s) => {
        const nextCount = (s.uiPauseOwners[owner] ?? 0) - 1;
        const uiPauseOwners = { ...s.uiPauseOwners };
        if (nextCount > 0) uiPauseOwners[owner] = nextCount;
        else delete uiPauseOwners[owner];
        return { uiPauseOwners, uiPaused: Object.keys(uiPauseOwners).length > 0 };
      }),
    markTutorialSeen: () => {
      const next = { ...get().settings, tutorialSeen: true };
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch { /* sem persistência */ }
      set({ settings: next, tutorialOpen: false });
    },
    toggleAdm: () => {
      if (get().adm) {
        // Sai do ADM restaurando o estado real de antes (save intacto).
        const snapshot = admSnapshot;
        admSnapshot = null;
        set({ adm: false, ...(snapshot ? { state: snapshot } : {}) });
        get().showToast('ADM desligado — save real restaurado.');
      } else {
        admSnapshot = get().state;
        set({ adm: true });
        get().showToast('ADM ligado (isolado do save).');
      }
    },
    admGrant: (kind) => {
      if (!get().adm) return;
      const s = get().state;
      if (kind === 'money') apply({ ...s, money: s.money + 1_000_000 });
      if (kind === 'balls') {
        apply({
          ...s,
          inventory: {
            ...s.inventory,
            'poke-ball': (s.inventory['poke-ball'] ?? 0) + 99,
            'great-ball': (s.inventory['great-ball'] ?? 0) + 99,
            'ultra-ball': (s.inventory['ultra-ball'] ?? 0) + 99,
            'master-ball': (s.inventory['master-ball'] ?? 0) + 9,
          },
        });
      }
      if (kind === 'level') {
        const team = s.team.map((m, i) =>
          i === s.partnerIndex ? { ...m, level: Math.min(100, m.level + 10) } : m,
        );
        apply({ ...s, team });
      }
      if (kind === 'unlock') {
        apply({ ...s, maxStageUnlocked: 27, slotsUnlocked: 6 });
      }
      if (kind === 'pm') {
        apply({
          ...s,
          masterPoints: s.masterPoints + 60,
          betweenRuns: true,
          runLeagueWon: true,
          leagueWins: Math.max(1, s.leagueWins),
          badges: s.badges.length >= 8 ? s.badges : ['a','b','c','d','e','f','g','h'],
        });
      }
      if (kind === 'mega') {
        apply({
          ...s,
          keyStone: true,
          fujiClaimed: true,
          megaStones: [
            'beedrillite','pidgeotite','venusaurite','charizardite-x','charizardite-y',
            'blastoisinite','gyaradosite','gengarite','kangaskhanite','pinsirite',
            'slowbronite','steelixite','scizorite','alakazite','aerodactylite',
            'mewtwonite-y','mewtwonite-x',
          ],
          megaMeter: 100,
          badges: s.badges.length >= 4 ? s.badges : ['a','b','c','d'],
        });
      }
    },
    activateMega: () => {
      audio.unlock();
      const { state, events } = activateMega(get().state, Date.now());
      apply(state, events);
    },
    selectMegaStone: (stoneId) => apply({ ...get().state, selectedMegaStone: stoneId }),
    claimFuji: (choiceStoneId) => {
      const { state, events } = claimFuji(get().state, choiceStoneId);
      if (state.keyStone) get().showToast('Key Stone recebida! Mega Evolução liberada.');
      apply(state, events);
    },
    claimStone: (stoneId) => {
      const result = claimStone(get().state, stoneId);
      if (!result.ok && result.message) get().showToast(result.message);
      apply(result.state, result.events);
    },
    challengeStone: (stoneId) => {
      audio.unlock();
      const before = get().state;
      const { state, events } = startStoneChallenge(before, stoneId, systemRng, Date.now());
      if (state === before) get().showToast(stoneAction(before, stoneId).label);
      apply(state, events);
    },
    rebirth: () => {
      const { state, events } = applyPrestige(get().state, Date.now());
      apply(state, events);
    },
    buyTalent: (id) => {
      const before = get().state;
      const after = buyTalent(before, id);
      if (after === before) get().showToast('PM insuficiente ou pré-requisito faltando.');
      else {
        apply(after, [{ type: 'talentBought', talentId: id, talentName: id }]);
        return;
      }
      apply(after);
    },
    respecTalents: () => {
      const before = get().state;
      const after = respecTalents(before);
      if (after === before) get().showToast('Respec só entre runs.');
      apply(after);
    },
    setActiveKeystone: (id) => apply(setActiveKeystone(get().state, id)),
    beginRun: () => apply(beginRun(get().state)),
    setTargetSpecies: (speciesId) =>
      apply({ ...get().state, targetSpeciesId: speciesId, targetEncounters: 0 }),
    setOfflineFocus: (focus) => apply({ ...get().state, offlineFocus: focus }),
    savePreset: (slot) => {
      apply(savePreset(get().state, slot));
      get().showToast(`Preset ${slot + 1} salvo.`);
    },
    loadPreset: (slot) => {
      const before = get().state;
      const after = loadPreset(before, slot);
      if (after === before) get().showToast('Preset vazio ou chefe em andamento.');
      apply(after);
    },
    togglePiloto: () => apply({ ...get().state, pilotoEnabled: !get().state.pilotoEnabled }),
    setMartSettings: (target, spendCap) =>
      apply({
        ...get().state,
        martTarget: Math.max(0, Math.floor(target)),
        martSpendCap: Math.max(0, Math.floor(spendCap)),
      }),
    setAutoCaptureSettings: (ball, spendCap) =>
      apply({
        ...get().state,
        autoCaptureBall: ball,
        autoCaptureSpendCap: Math.max(0, Math.floor(spendCap)),
      }),
    markAnimationSeen: (kind) =>
      apply(
        kind === 'mega'
          ? { ...get().state, seenMegaAnimation: true }
          : { ...get().state, seenRebirthAnimation: true },
      ),
    importState: (state) => {
      const now = Date.now();
      const imported = { ...state, lastSeenAt: now };
      // Só troca o estado em memória depois de confirmar os dois slots:
      // importar sem persistir faria o save antigo ressuscitar no reload.
      if (!persistSave(imported, now, true)) return false;
      cancelPendingSave();
      admSnapshot = null;
      set({ adm: false, offlineReport: null });
      apply(imported);
      return true;
    },
    resetGame: () => {
      const now = Date.now();
      const fresh = newGame(now);
      if (!persistSave(fresh, now, true)) return false;
      cancelPendingSave();
      admSnapshot = null;
      set({ adm: false, offlineReport: null });
      apply(fresh);
      return true;
    },
    showToast: (text) => {
      // Dedupe: repetir o mesmo aviso não reinicia timer nem reanuncia.
      if (text && text === get().toast) return;
      set({ toast: text });
    },
  };
});

/** Loop principal: rAF para render, lógica em passo fixo com acumulador. */
export function startLoop(): () => void {
  let raf = 0;
  let last = performance.now();
  let accumulator = 0;
  const frame = (now: number) => {
    // Pausa de leitura: tutorial (primeira vez ou revisão) e detalhe da
    // Pokédex não rodam DPS nem consomem bolas atrás do modal. Sem
    // catch-up ao voltar: accumulator zera junto.
    const store = useGameStore.getState();
    const readingPause =
      store.uiPaused ||
      (store.state.started && (store.tutorialOpen || !store.settings.tutorialSeen));
    if (readingPause) {
      accumulator = 0;
      last = now;
      raf = requestAnimationFrame(frame);
      return;
    }
    accumulator += Math.min(now - last, 1000); // teto de catch-up: 1 s
    last = now;
    let { state } = useGameStore.getState();
    const events: GameEvent[] = [];
    while (accumulator >= BALANCE.tickMs) {
      accumulator -= BALANCE.tickMs;
      const result = tick(state, BALANCE.tickMs, systemRng, Date.now());
      state = result.state;
      events.push(...result.events);
    }
    if (state !== useGameStore.getState().state) {
      playEventSounds(events);
      useGameStore.setState((s) => ({
        state,
        events: [...s.events, ...events.map((event) => ({ seq: ++eventSeq, event }))].slice(-60),
      }));
      scheduleSave(state);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const flush = () => {
    flushSave();
  };
  const flushWhenHidden = () => {
    // Voltar a ficar visível não é saída: não grava nem mexe em lastSeenAt.
    if (document.visibilityState === 'hidden') flushSave();
  };
  document.addEventListener('visibilitychange', flushWhenHidden);
  window.addEventListener('pagehide', flush);
  window.addEventListener('beforeunload', flush);
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', flushWhenHidden);
    window.removeEventListener('pagehide', flush);
    window.removeEventListener('beforeunload', flush);
  };
}
