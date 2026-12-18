import type { LegacyPackage } from '../core/economy';
import type { GameState } from '../core/types';
import { inspectSave, serializeSave } from './storage';

/** Export/import com prévia antes de sobrescrever (Fase 0 §3). */
export function exportSave(state: GameState, now: number): string {
  return btoa(unescape(encodeURIComponent(serializeSave(state, now))));
}

export interface ImportPreview {
  badges: number;
  pokedex: number;
  stage: number;
  state: GameState;
}

export type ImportPreviewResult =
  | { ok: true; preview: ImportPreview }
  | { ok: false; reason: 'invalid' | 'future-schema' };

export function previewImportResult(code: string): ImportPreviewResult {
  try {
    const raw = decodeURIComponent(escape(atob(code.trim())));
    const inspected = inspectSave(raw);
    if (inspected.kind === 'future-schema') {
      return { ok: false, reason: 'future-schema' };
    }
    if (inspected.kind !== 'ok') return { ok: false, reason: 'invalid' };
    const { state } = inspected;
    return {
      ok: true,
      preview: {
        badges: state.badges.length,
        pokedex: state.dexCaught.length,
        stage: state.stage,
        state,
      },
    };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

export function previewImport(code: string): ImportPreview | null {
  const result = previewImportResult(code);
  return result.ok ? result.preview : null;
}

/**
 * Pacote de legado (decisão do Thiago): lê o save antigo na mesma origem e
 * reconhece o jogador — título, Pokédex "vista" e bônus com teto — sem
 * importar a economia velha. Leitura defensiva: formato antigo pode variar.
 */
export function readLegacyPackage(raw: string | null): LegacyPackage | null {
  if (!raw) return null;
  try {
    const old = JSON.parse(raw) as Record<string, unknown>;
    const capturedRaw = Array.isArray(old.captured) ? old.captured : [];
    const seenIds = [
      ...new Set(
        capturedRaw.filter(
          (id): id is number => typeof id === 'number' && id >= 1 && id <= 151,
        ),
      ),
    ];
    const badges = typeof old.badges === 'number' ? old.badges : 0;
    if (seenIds.length === 0 && badges === 0) return null;
    return {
      seenIds,
      badges,
      welcomeMoney: Math.min(50_000, seenIds.length * 100 + badges * 2_000),
    };
  } catch {
    return null;
  }
}
