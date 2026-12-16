import type { LegacyPackage } from '../core/economy';
import type { GameState } from '../core/types';
import { parseSave, serializeSave } from './storage';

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

export function previewImport(code: string): ImportPreview | null {
  try {
    const raw = decodeURIComponent(escape(atob(code.trim())));
    const state = parseSave(raw);
    if (!state) return null;
    return {
      badges: state.badges.length,
      pokedex: state.dexCaught.length,
      stage: state.stage,
      state,
    };
  } catch {
    return null;
  }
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
