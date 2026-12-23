import { BALANCE } from '../config/balance';
import { emptyBuffs, newGame, spawnEnemy } from '../core/engine';
import { SCHEMA_VERSION, type GameState, type MemberState } from '../core/types';
import { GYM_STAGES, TOTAL_STAGES } from '../data/routes';

/**
 * Save v2 (Fase 0 §3/§9): dois slots alternados + schemaVersion + checksum.
 * Namespace próprio (pokeclicker_v2_*) — zero colisão com o jogo atual.
 * Migrações são funções puras testadas com fixtures; slot inválido cai
 * para o outro antes de qualquer reset.
 */
export const SAVE_KEYS = ['pokeclicker_v2_save_a', 'pokeclicker_v2_save_b'] as const;
/** Chave do jogo antigo, lida uma única vez para o pacote de legado. */
export const LEGACY_SAVE_KEY = 'pokeclicker_kanto_save_v5';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  /** localStorage real tem; opcional para fakes antigos de teste. */
  removeItem?: (key: string) => void;
}

interface SaveEnvelope {
  schemaVersion: number;
  savedAt: number;
  checksum: string;
  state: unknown;
}

function checksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

export function serializeSave(state: GameState, now: number): string {
  const payload = JSON.stringify(state);
  const envelope: SaveEnvelope = {
    schemaVersion: SCHEMA_VERSION,
    savedAt: now,
    checksum: checksum(payload),
    state,
  };
  return JSON.stringify(envelope);
}

/** Formato da Fase 1 (schema 1): parceiro solto + lista de capturados. */
interface LegacyV1State {
  money?: number;
  masterPoints?: number;
  route?: number;
  routeKos?: number;
  totalKos?: number;
  clickUpgradeLevel?: number;
  partner?: { speciesId: number; level: number; xp: number };
  captured?: number[];
  badges?: number;
  runBadges?: number;
  leagueWins?: number;
  runLifetimeMoney?: number;
  lastSeenAt?: number;
  legacyClaimed?: boolean;
}

/** Migração pura v1 → v2 (Fase 2): nada do progresso da fundação se perde. */
export function migrateV1(old: LegacyV1State, now: number): GameState {
  const base = newGame(now);
  const partnerSpecies = old.partner?.speciesId ?? 4;
  const captured = [...new Set((old.captured ?? [partnerSpecies]).filter((id) => id >= 1 && id <= 151))];
  const team: MemberState[] = [
    { speciesId: partnerSpecies, level: old.partner?.level ?? 5, xp: old.partner?.xp ?? 0, shiny: false },
  ];
  const box: MemberState[] = captured
    .filter((id) => id !== partnerSpecies)
    .map((id) => ({ speciesId: id, level: 5, xp: 0, shiny: false }));
  const badgeCount = Math.min(8, Math.max(0, old.badges ?? 0));
  const stage = Math.min(TOTAL_STAGES, Math.max(1, old.route ?? 1));
  const migrated: GameState = {
    ...base,
    started: true,
    money: old.money ?? 0,
    masterPoints: old.masterPoints ?? 0,
    stage,
    maxStageUnlocked: stage,
    stageKos: old.routeKos ?? 0,
    clearedStages: Array.from({ length: stage - 1 }, (_, i) => i + 1),
    totalKos: old.totalKos ?? 0,
    totalCaptures: captured.length,
    clickUpgradeLevel: old.clickUpgradeLevel ?? 0,
    team,
    box,
    slotsUnlocked: 2,
    inventory: { 'poke-ball': BALANCE.capture.startingBalls },
    dexSeen: captured,
    dexCaught: captured,
    badges: GYM_STAGES.slice(0, badgeCount).map((s) => s.badge!),
    runBadges: old.runBadges ?? badgeCount,
    leagueWins: old.leagueWins ?? 0,
    runLifetimeMoney: old.runLifetimeMoney ?? 0,
    legacyClaimed: old.legacyClaimed ?? false,
    lastSeenAt: old.lastSeenAt ?? now,
  };
  return spawnEnemy(migrated, { next: () => 0 }, now);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Sanitiza um estado v2 vindo de fora: preenche defaults, corta absurdos. */
export function sanitize(state: Partial<GameState>, now: number): GameState {
  const base = newGame(now);
  const merged: GameState = {
    ...base,
    ...state,
    schemaVersion: SCHEMA_VERSION,
    buffs: { ...emptyBuffs(), ...(state.buffs ?? {}) },
    roulette: { ...base.roulette, ...(state.roulette ?? {}) },
    inventory: { ...base.inventory, ...(state.inventory ?? {}) },
    team: Array.isArray(state.team) && state.team.length > 0 ? state.team : base.team,
    box: Array.isArray(state.box) ? state.box : [],
    eggs: Array.isArray(state.eggs) ? state.eggs : [],
    clearedStages: Array.isArray(state.clearedStages) ? state.clearedStages : [],
    dexSeen: Array.isArray(state.dexSeen) ? state.dexSeen : [],
    dexCaught: Array.isArray(state.dexCaught) ? state.dexCaught : [],
    dexShiny: Array.isArray(state.dexShiny) ? state.dexShiny : [],
    badges: Array.isArray(state.badges) ? state.badges : [],
    improvements: Array.isArray(state.improvements) ? state.improvements : [],
    claimedGoals: Array.isArray(state.claimedGoals) ? state.claimedGoals : [],
    megaStones: Array.isArray(state.megaStones) ? state.megaStones : [],
    talents: Array.isArray(state.talents) ? state.talents : [],
    runSpeciesCaught: Array.isArray(state.runSpeciesCaught) ? state.runSpeciesCaught : [],
    capturePity:
      state.capturePity && typeof state.capturePity === 'object' ? state.capturePity : {},
    teamPresets: Array.isArray(state.teamPresets) ? state.teamPresets : base.teamPresets,
  };
  // Migração v2→v3: quem já venceu a Liga tem o Rebirth disponível.
  if (state.runLeagueWon === undefined && (merged.leagueWins ?? 0) > 0) {
    merged.runLeagueWon = true;
  }
  if (!merged.starterId && merged.team.length > 0) {
    const line: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 4, 5: 4, 6: 4, 7: 7, 8: 7, 9: 7 };
    merged.starterId = line[merged.team[merged.partnerIndex]?.speciesId] ?? 0;
  }
  merged.stage = Math.min(TOTAL_STAGES, Math.max(1, merged.stage || 1));
  merged.maxStageUnlocked = Math.min(
    TOTAL_STAGES,
    Math.max(merged.stage, merged.maxStageUnlocked || 1),
  );
  merged.partnerIndex = Math.min(Math.max(0, merged.partnerIndex || 0), Math.max(0, merged.team.length - 1));
  merged.slotsUnlocked = Math.min(BALANCE.team.maxSlots, Math.max(2, merged.slotsUnlocked || 2));
  merged.money = Math.max(0, merged.money || 0);
  // Fase 5: corta absurdos vindos de save adulterado/antigo sem apagar a
  // coleção — números negativos/NaN, medidores fora da faixa, ids inválidos.
  const nonNegative = (value: number) =>
    Number.isFinite(value) ? Math.max(0, value) : 0;
  merged.masterPoints = nonNegative(merged.masterPoints);
  merged.runLifetimeMoney = nonNegative(merged.runLifetimeMoney);
  merged.totalKos = nonNegative(merged.totalKos);
  merged.totalCaptures = nonNegative(merged.totalCaptures);
  merged.totalClicks = nonNegative(merged.totalClicks);
  merged.clickUpgradeLevel = nonNegative(merged.clickUpgradeLevel);
  merged.megaMeter = Math.min(100, nonNegative(merged.megaMeter));
  merged.synchronyMeter = Math.min(100, nonNegative(merged.synchronyMeter));
  for (const key of Object.keys(merged.inventory)) {
    merged.inventory[key] = Math.floor(nonNegative(merged.inventory[key] ?? 0));
  }
  const dexIds = (ids: number[]) => [
    ...new Set(ids.filter((id) => Number.isInteger(id) && id >= 1 && id <= 151)),
  ];
  merged.dexSeen = dexIds(merged.dexSeen);
  merged.dexCaught = dexIds(merged.dexCaught);
  merged.dexShiny = dexIds(merged.dexShiny);
  const validMember = (m: MemberState) =>
    !!m && Number.isInteger(m.speciesId) && m.speciesId >= 1 && m.speciesId <= 212;
  const cleanMember = (m: MemberState): MemberState => ({
    ...m,
    nickname: typeof m.nickname === 'string' && m.nickname.trim()
      ? m.nickname.trim().slice(0, 12)
      : undefined,
    level: Math.min(999, Math.max(1, Math.floor(nonNegative(m.level)) || 1)),
    xp: nonNegative(m.xp),
    shiny: !!m.shiny,
  });
  merged.team = merged.team.filter(validMember).map(cleanMember);
  merged.box = merged.box.filter(validMember).map(cleanMember);
  if (merged.started && merged.team.length === 0) {
    // Recuperação sem apagar coleção: caixa vira parceiro; sem caixa,
    // reconstrói da Pokédex/inicial; sem nenhum registro, volta à escolha
    // de inicial mantendo dinheiro/insígnias/coleção que existirem.
    if (merged.box.length > 0) {
      merged.team = [merged.box[0]];
      merged.box = merged.box.slice(1);
    } else {
      const recoveryId = merged.dexCaught[0] ??
        ([1, 4, 7].includes(merged.starterId) ? merged.starterId : undefined);
      if (recoveryId) {
        merged.team = [{ speciesId: recoveryId, level: 5, xp: 0, shiny: merged.dexShiny.includes(recoveryId) }];
        merged.dexSeen = [...new Set([...merged.dexSeen, recoveryId])];
        merged.dexCaught = [...new Set([...merged.dexCaught, recoveryId])];
      } else {
        merged.started = false;
        merged.starterId = 0;
      }
    }
  }
  merged.partnerIndex = merged.team.length > 0
    ? Math.min(Math.max(0, merged.partnerIndex || 0), merged.team.length - 1)
    : 0;
  if (!['poke-ball', 'great-ball', 'ultra-ball', 'master-ball'].includes(merged.selectedBall)) {
    merged.selectedBall = 'poke-ball';
  }
  // Autobola: save antigo sem o campo mantém o comportamento de sempre.
  const autoCapture = merged.autoCapture as Partial<GameState['autoCapture']> | undefined;
  merged.autoCapture = {
    mode: autoCapture?.mode === 'rules' || autoCapture?.mode === 'never' ? autoCapture.mode : 'always',
    shiny: autoCapture?.shiny !== false,
    newSpecies: autoCapture?.newSpecies !== false,
    rare: autoCapture?.rare === true,
    rareTier:
      autoCapture?.rareTier === 'rare' || autoCapture?.rareTier === 'legendary'
        ? autoCapture.rareTier
        : 'very-rare',
  };
  const enemyValid = !!merged.enemy &&
    Number.isInteger(merged.enemy.speciesId) &&
    merged.enemy.speciesId >= 1 && merged.enemy.speciesId <= 212 &&
    Number.isFinite(merged.enemy.hp) && Number.isFinite(merged.enemy.maxHp) &&
    merged.enemy.hp > 0 && merged.enemy.maxHp > 0;
  if (enemyValid) {
    merged.enemy = { ...merged.enemy, hp: Math.min(merged.enemy.hp, merged.enemy.maxHp) };
  }
  // Estado inconsistente de save antigo/import/offline: Pokémon de chefe
  // sem batalha de chefe nunca pode ficar capturável na tela.
  if (!enemyValid || (!merged.boss && merged.enemy.boss)) {
    return spawnEnemy({ ...merged, boss: null }, { next: () => 0 }, now);
  }
  return merged;
}

export type SaveInspection =
  | { kind: 'ok'; state: GameState; savedAt: number }
  | { kind: 'future-schema'; savedAt: number; schemaVersion: number }
  | { kind: 'invalid' };

function schemaVersionOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Inspeciona sem sanitizar schema futuro. Um build antigo nunca pode
 * rebaixar e gravar por cima de um save criado por uma versão mais nova:
 * qualquer marcador de schema acima do atual protege o slot inteiro,
 * mesmo que o formato/checksum futuro já não seja compreendido aqui.
 */
export function inspectSave(raw: string | null, now = Date.now()): SaveInspection {
  if (!raw) return { kind: 'invalid' };
  try {
    const envelope = JSON.parse(raw) as Partial<SaveEnvelope>;
    if (!isRecord(envelope)) return { kind: 'invalid' };
    const state = isRecord(envelope.state) ? envelope.state : null;
    const envelopeSchema = schemaVersionOf(envelope.schemaVersion);
    const stateSchema = schemaVersionOf(state?.schemaVersion);
    const futureSchema = Math.max(envelopeSchema ?? 0, stateSchema ?? 0);
    const savedAt =
      typeof envelope.savedAt === 'number' && Number.isFinite(envelope.savedAt)
        ? envelope.savedAt
        : 0;
    if (futureSchema > SCHEMA_VERSION) {
      return { kind: 'future-schema', savedAt, schemaVersion: futureSchema };
    }
    if (!state) return { kind: 'invalid' };
    if (envelope.checksum !== checksum(JSON.stringify(state))) return { kind: 'invalid' };
    if (typeof state.money !== 'number') return { kind: 'invalid' };
    if (envelopeSchema === 1 || stateSchema === 1) {
      return { kind: 'ok', state: migrateV1(state as LegacyV1State, now), savedAt };
    }
    return { kind: 'ok', state: sanitize(state as Partial<GameState>, now), savedAt };
  } catch {
    return { kind: 'invalid' };
  }
}

export function parseSave(raw: string | null, now = Date.now()): GameState | null {
  const inspected = inspectSave(raw, now);
  return inspected.kind === 'ok' ? inspected.state : null;
}

/** Alterna o slot a cada gravação: um save corrompido nunca apaga o anterior. */
export class SaveStore {
  private nextSlot = 0;
  private protectedSlots = new Set<number>();
  private storage: StorageLike;

  constructor(storage: StorageLike) {
    this.storage = storage;
  }

  /** Há save de versão futura que este build deve preservar sem tocar. */
  hasProtectedFutureSave(): boolean {
    return this.protectedSlots.size > 0;
  }

  protectedFutureSlotCount(): number {
    return this.protectedSlots.size;
  }

  load(now = Date.now()): GameState | null {
    // Fase 5: entre dois slots válidos vence o MAIS NOVO (savedAt) — antes
    // o slot A antigo ganhava do B novo e o reload fazia rollback silencioso.
    // Schema futuro não concorre nem é sobrescrito: se o outro slot tiver
    // um save compreensível, ele carrega e continua sendo o único gravável.
    let best: { state: GameState; savedAt: number; slot: number } | null = null;
    SAVE_KEYS.forEach((key, slot) => {
      let raw: string | null = null;
      try {
        raw = this.storage.getItem(key);
      } catch {
        raw = null;
      }
      const candidate = inspectSave(raw, now);
      if (candidate.kind === 'future-schema') {
        this.protectedSlots.add(slot);
        return;
      }
      if (candidate.kind === 'ok' && (!best || candidate.savedAt > best.savedAt)) {
        best = { state: candidate.state, savedAt: candidate.savedAt, slot };
      }
    });
    const winner = best as { state: GameState; savedAt: number; slot: number } | null;
    if (winner) {
      const other = 1 - winner.slot;
      this.nextSlot = this.protectedSlots.has(other) ? winner.slot : other;
    } else {
      this.nextSlot = SAVE_KEYS.findIndex((_, slot) => !this.protectedSlots.has(slot));
      if (this.nextSlot < 0) this.nextSlot = 0;
    }
    return winner?.state ?? null;
  }

  save(state: GameState, now: number): boolean {
    let slot = this.nextSlot;
    if (this.protectedSlots.has(slot)) {
      slot = SAVE_KEYS.findIndex((_, candidate) => !this.protectedSlots.has(candidate));
      if (slot < 0) return false;
      this.nextSlot = slot;
    }
    try {
      this.storage.setItem(SAVE_KEYS[slot], serializeSave(state, now));
    } catch {
      // Quota/modo privado: o jogo continua e a próxima tentativa mira o
      // MESMO slot. Alternar aqui faria a gravação seguinte ameaçar o
      // último slot bom que ainda permite recuperar a coleção.
      return false;
    }
    const other = 1 - slot;
    this.nextSlot = this.protectedSlots.has(other) ? slot : other;
    return true;
  }

  /**
   * Import/reset são intenção explícita do jogador: o mesmo envelope vai
   * para os dois slots para o estado anterior nunca ressuscitar se um
   * slot corromper depois. Falha parcial tenta restaurar o conteúdo
   * anterior do primeiro slot e retorna false para a UI não aplicar a
   * troca como se estivesse persistida.
   */
  saveBoth(state: GameState, now: number): boolean {
    if (this.protectedSlots.size > 0) return false;
    const raw = serializeSave(state, now);
    const previous: (string | null)[] = [null, null];
    try {
      previous[0] = this.storage.getItem(SAVE_KEYS[0]);
      previous[1] = this.storage.getItem(SAVE_KEYS[1]);
    } catch {
      return false;
    }
    // Re-inspeciona imediatamente antes de escrever: a proteção de schema
    // futuro não pode ser só cache do boot — outra aba pode ter gravado um
    // schema mais novo depois que esta aba carregou. Achou, protege o slot
    // e não toca em nenhum dos dois.
    let foundFuture = false;
    previous.forEach((slotRaw, slot) => {
      if (inspectSave(slotRaw, now).kind === 'future-schema') {
        this.protectedSlots.add(slot);
        foundFuture = true;
      }
    });
    if (foundFuture) return false;

    let firstWritten = false;
    try {
      this.storage.setItem(SAVE_KEYS[0], raw);
      firstWritten = true;
      this.storage.setItem(SAVE_KEYS[1], raw);
    } catch {
      if (firstWritten) {
        try {
          if (previous[0] !== null) {
            this.storage.setItem(SAVE_KEYS[0], previous[0]);
          } else if (this.storage.removeItem) {
            // Slot A estava vazio: sem remover, o envelope novo (savedAt
            // maior) venceria o slot B no reload apesar do retorno false —
            // num reset, isso apagaria a coleção que a UI disse ter mantido.
            this.storage.removeItem(SAVE_KEYS[0]);
          } else {
            this.storage.setItem(SAVE_KEYS[0], '');
          }
        } catch {
          // Último recurso: invalidar o slot recém-escrito para o outro
          // slot (intacto) vencer no reload, em vez do envelope parcial.
          try {
            this.storage.setItem(SAVE_KEYS[0], '');
          } catch {
            // Sem transação no localStorage: o retorno false + aviso na UI
            // deixam claro que a intenção não foi confirmada nos dois slots.
          }
        }
      }
      return false;
    }
    this.nextSlot = 0;
    return true;
  }
}
