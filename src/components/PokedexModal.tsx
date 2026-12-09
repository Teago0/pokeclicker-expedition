import React, { useMemo, useState } from 'react';
import { Search, Sparkles, Swords, Users, X } from 'lucide-react';
import { getPokemonLocations } from '../data/kantoCampaign';
import {
  KANTO_POKEDEX,
  RARITY_META,
  SQUAD_EVOLUTIONS,
  TYPE_COLORS,
  getPokemonById,
  getPokemonGeneration,
  getPokemonPowerMultiplier,
  getPokemonRarity,
} from '../data/kantoPokedex';
import type { GameState } from '../types/game';
import { formatNumber, getSquadMemberPower } from '../utils/gameMath';
import { PokeballIcon } from './PokeballIcon';
import { PokemonSprite } from './PokemonSprite';

interface PokedexModalProps {
  state: GameState;
  onClose: () => void;
  onSelectPartner: (pokemonId: number) => void;
  onToggleSquadMember: (pokemonId: number) => void;
  onEquipBestSquad: () => void;
}

type FilterMode = 'all' | 'caught' | 'shiny' | 'missing';
type SortMode = 'id' | 'power' | 'rarity';
type GenFilter = 'all' | 1 | 2 | 3;

export const PokedexModal: React.FC<PokedexModalProps> = ({
  state,
  onClose,
  onSelectPartner,
  onToggleSquadMember,
  onEquipBestSquad,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [genFilter, setGenFilter] = useState<GenFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('id');
  const [search, setSearch] = useState('');
  const [previewShiny, setPreviewShiny] = useState(false);
  const [selectedId, setSelectedId] = useState<number>(
    state.activePartnerId || 1
  );

  // Exact unique counts directly from the 1-151 Kanto grid (fixes any counter mismatch)
  const totalCaughtUnique = useMemo(
    () => KANTO_POKEDEX.filter((p) => (state.capturedSpecies[p.id] || 0) > 0).length,
    [state.capturedSpecies]
  );
  const totalSeenUnique = useMemo(
    () =>
      KANTO_POKEDEX.filter(
        (p) => (state.seenSpecies[p.id] || 0) > 0 || (state.capturedSpecies[p.id] || 0) > 0
      ).length,
    [state.seenSpecies, state.capturedSpecies]
  );

  const filteredList = useMemo(() => {
    const list = KANTO_POKEDEX.filter((p) => {
      if (genFilter !== 'all' && getPokemonGeneration(p.id) !== genFilter) return false;
      const caught = (state.capturedSpecies[p.id] || 0) > 0;
      const shiny = (state.shinySpecies[p.id] || 0) > 0;
      if (filter === 'caught' && !caught) return false;
      if (filter === 'shiny' && !shiny) return false;
      if (filter === 'missing' && caught) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return p.name.toLowerCase().includes(q) || String(p.id).includes(q);
      }
      return true;
    });

    if (sortBy === 'power') {
      return [...list].sort((a, b) => {
        const pwrA = getSquadMemberPower(
          a.id,
          state.squadLevels[a.id] || 1,
          state.evolvedSquadIds || [],
          state.equippedHeldItems,
          (state.shinySpecies[a.id] || 0) > 0
        );
        const pwrB = getSquadMemberPower(
          b.id,
          state.squadLevels[b.id] || 1,
          state.evolvedSquadIds || [],
          state.equippedHeldItems,
          (state.shinySpecies[b.id] || 0) > 0
        );
        return pwrB - pwrA || a.id - b.id;
      });
    }

    if (sortBy === 'rarity') {
      return [...list].sort((a, b) => {
        const rA = RARITY_META[getPokemonRarity(a.id)].order;
        const rB = RARITY_META[getPokemonRarity(b.id)].order;
        return rB - rA || getPokemonPowerMultiplier(b.id) - getPokemonPowerMultiplier(a.id) || a.id - b.id;
      });
    }

    return list;
  }, [
    filter,
    genFilter,
    sortBy,
    search,
    state.capturedSpecies,
    state.shinySpecies,
    state.squadLevels,
    state.evolvedSquadIds,
    state.equippedHeldItems,
  ]);

  const selectedPoke =
    KANTO_POKEDEX.find((p) => p.id === selectedId) || KANTO_POKEDEX[0];
  const selectedCaught = (state.capturedSpecies[selectedPoke.id] || 0) > 0;
  const selectedSeen =
    selectedCaught || (state.seenSpecies[selectedPoke.id] || 0) > 0;
  const selectedShiny = (state.shinySpecies[selectedPoke.id] || 0) > 0;
  const locations = getPokemonLocations(selectedPoke.id);

  const selRarity = getPokemonRarity(selectedPoke.id);
  const selRMeta = RARITY_META[selRarity];
  const selMult = getPokemonPowerMultiplier(selectedPoke.id);
  const selLevel = state.squadLevels[selectedPoke.id] || 1;
  const selPower = getSquadMemberPower(
    selectedPoke.id,
    selLevel,
    state.evolvedSquadIds || [],
    state.equippedHeldItems,
    selectedShiny
  );

  const maxSlots =
    Math.min(7, (state.unlockedSquadSlots || 2) + ((state.skillTree['e-3'] || 0) > 0 ? 1 : 0));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-xl za-pokedex-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar with Official Pokéball Counters */}
        <div className="za-dex-header">
          <div className="za-dex-title-wrap">
            <PokeballIcon variant="poke" size={24} />
            <div>
              <h2 className="font-display modal-title">POKÉDEX EXPEDITION</h2>
              <p className="modal-subtitle-sm">
                Arquivo Holográfico • Kanto, Johto &amp; Hoenn (001–386)
              </p>
            </div>
          </div>

          <div className="za-dex-counters font-mono">
            <span className="za-counter-pill caught">
              <PokeballIcon variant="poke" size={14} />
              <strong>{totalCaughtUnique}</strong> Capturados
            </span>
            <span className="za-counter-pill seen">
              <span className="za-seen-ball" aria-hidden="true" />
              <strong>{totalSeenUnique}</strong> Vistos
            </span>
            <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
              <X className="icon-sm" />
            </button>
          </div>
        </div>

        {/* Split Z-A Layout: Left Holographic Stage | Right 151 Grid */}
        <div className="za-dex-split">
          {/* LEFT: Holographic Stage */}
          <div className="za-holo-stage">
            <div className="za-holo-beams" aria-hidden="true" />

            <div className="za-holo-top-row">
              <span className="za-num-pill font-mono">
                No. {String(selectedPoke.id).padStart(3, '0')}
              </span>
              <button
                type="button"
                className={`nb-btn btn-mini za-shiny-toggle ${previewShiny ? 'active' : ''}`}
                onClick={() => setPreviewShiny((v) => !v)}
                disabled={!selectedSeen}
              >
                <Sparkles className="icon-xs" />
                <span>{previewShiny ? 'Shiny ✨' : 'Normal'}</span>
              </button>
            </div>

            <div className="za-holo-pedestal-wrap">
              <div className="za-holo-rings" aria-hidden="true" />
              <div className={!selectedSeen ? 'dex-silhouette' : !selectedCaught ? 'dex-unowned' : ''}>
                <PokemonSprite
                  pokemonId={selectedPoke.id}
                  name={selectedSeen ? selectedPoke.name : 'Desconhecido'}
                  shiny={previewShiny && selectedSeen}
                  animated={selectedSeen}
                  size={128}
                />
              </div>
            </div>

            <div className="za-holo-info-card">
              <div className="za-holo-name-row">
                <h3 className="font-display dex-inspector-title" style={{ margin: 0 }}>
                  {selectedSeen ? selectedPoke.name : '???'}
                </h3>
                <span
                  className="dex-rarity-pill font-mono"
                  style={{
                    color: selRMeta.color,
                    backgroundColor: selRMeta.bg,
                    borderColor: selRMeta.color,
                  }}
                >
                  {selRMeta.label} • {selMult.toFixed(2)}x
                </span>
              </div>

              <div className="enemy-types-row" style={{ justifyContent: 'center', margin: '6px 0' }}>
                {selectedPoke.types.map((t) => (
                  <span
                    key={t}
                    className="enemy-type-chip"
                    style={{ backgroundColor: TYPE_COLORS[t], color: '#fff' }}
                  >
                    {t}
                  </span>
                ))}
              </div>

              {(() => {
                const chain: string[] = [selectedPoke.name];
                let cur = selectedPoke.id;
                while (SQUAD_EVOLUTIONS[cur]) {
                  cur = SQUAD_EVOLUTIONS[cur].toId;
                  chain.push(getPokemonById(cur).name);
                }
                return chain.length > 1 ? (
                  <div className="dex-evo-line font-mono">
                    Evolução: {chain.join(' → ')}
                  </div>
                ) : null;
              })()}

              <div className="dex-power-box">
                <div className="dex-power-row font-mono">
                  <span>Poder no Time (Lv.{selLevel}):</span>
                  <strong style={{ color: '#7DD3FC' }}>⚡ {formatNumber(selPower)} DPS</strong>
                </div>
                <div className="dex-power-row font-mono">
                  <span>Capturas / Derrotados:</span>
                  <strong>
                    {state.capturedSpecies[selectedPoke.id] || 0} /{' '}
                    {state.defeatedSpecies?.[selectedPoke.id] || 0}
                  </strong>
                </div>
                <div className="dex-power-row font-mono">
                  <span>Shinies:</span>
                  <strong style={{ color: selectedShiny ? '#FACC15' : '#94A3B8' }}>
                    {state.shinySpecies[selectedPoke.id] || 0} {selectedShiny ? '✨' : ''}
                  </strong>
                </div>
              </div>

              <div className="dex-locations" style={{ marginTop: 6 }}>
                <strong>Onde encontrar:</strong>
                {locations.length > 0 ? (
                  <ul>
                    {locations.slice(0, 3).map((loc) => (
                      <li key={loc}>{loc}</li>
                    ))}
                  </ul>
                ) : (
                  <p>Evolução de Parceiro / Encontro especial</p>
                )}
              </div>

              {selectedCaught && (
                <div className="za-holo-actions">
                  <button
                    className="nb-btn nb-btn-primary dex-equip-btn"
                    disabled={state.activePartnerId === selectedPoke.id}
                    onClick={() => onSelectPartner(selectedPoke.id)}
                  >
                    <Swords className="icon-xs" />
                    <span>
                      {state.activePartnerId === selectedPoke.id
                        ? 'Parceiro Ativo ✓'
                        : 'Definir Parceiro'}
                    </span>
                  </button>
                  <button
                    className={`nb-btn dex-equip-btn ${
                      state.squad.includes(selectedPoke.id) ? 'nb-btn-accent' : ''
                    }`}
                    disabled={
                      !state.squad.includes(selectedPoke.id) && state.squad.length >= maxSlots
                    }
                    onClick={() => onToggleSquadMember(selectedPoke.id)}
                  >
                    <span>
                      {state.squad.includes(selectedPoke.id)
                        ? 'No Time ✓ (Remover)'
                        : state.squad.length >= maxSlots
                        ? `Time Cheio (${state.squad.length}/${maxSlots})`
                        : `Equipar no Time (${state.squad.length}/${maxSlots})`}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Official 151 Grid */}
          <div className="za-dex-grid-pane">
            <div className="za-dex-toolbar">
              <div className="pokedex-search-wrap">
                <Search className="icon-xs" />
                <input
                  type="text"
                  placeholder="Buscar nome ou nº..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pokedex-search-input"
                />
              </div>

              <button
                type="button"
                className="nb-btn nb-btn-primary filter-btn"
                onClick={onEquipBestSquad}
                title="Preenche automaticamente os slots ativos com seus Pokémon mais fortes"
              >
                <Users className="icon-xs" />
                <span>Equipar Melhor Time</span>
              </button>
            </div>

            <div className="za-dex-filters-row" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
              <div className="za-filter-tabs">
                {(['all', 1, 2, 3] as GenFilter[]).map((g) => (
                  <button
                    key={String(g)}
                    type="button"
                    className={`nb-btn filter-btn ${genFilter === g ? 'switch-selected' : ''}`}
                    onClick={() => setGenFilter(g)}
                  >
                    {g === 'all' ? 'Todas' : g === 1 ? 'Gen 1 · Kanto' : g === 2 ? 'Gen 2 · Johto' : 'Gen 3 · Hoenn'}
                  </button>
                ))}
              </div>
              <div className="za-filter-tabs">
                {(['all', 'caught', 'shiny', 'missing'] as FilterMode[]).map((f) => (
                  <button
                    key={f}
                    className={`nb-btn filter-btn ${filter === f ? 'switch-selected' : ''}`}
                    onClick={() => setFilter(f)}
                  >
                    {f === 'all'
                      ? 'Todos'
                      : f === 'caught'
                      ? `Capturados (${totalCaughtUnique})`
                      : f === 'shiny'
                      ? 'Shinies ✨'
                      : 'Faltam'}
                  </button>
                ))}
              </div>
              <div className="dex-sort-group" title="Ordenar Pokédex">
                {(['id', 'power', 'rarity'] as SortMode[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`nb-btn filter-btn ${sortBy === s ? 'switch-selected' : ''}`}
                    onClick={() => setSortBy(s)}
                  >
                    {s === 'id' ? '# Nº' : s === 'power' ? '🔥 Força' : '✨ Raridade'}
                  </button>
                ))}
              </div>
            </div>

            <div className="za-grid-scroll">
              {filteredList.map((p) => {
                const caught = (state.capturedSpecies[p.id] || 0) > 0;
                const seen = caught || (state.seenSpecies[p.id] || 0) > 0;
                const shiny = (state.shinySpecies[p.id] || 0) > 0;
                const isSelected = selectedId === p.id;
                const rarity = getPokemonRarity(p.id);
                const rMeta = RARITY_META[rarity];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(p.id);
                      setPreviewShiny(false);
                    }}
                    className={`za-dex-tile ${caught ? 'caught' : ''} ${
                      isSelected ? 'selected' : ''
                    }`}
                  >
                    {shiny && <span className="dex-shiny-star">✨</span>}
                    <div className={`za-tile-sprite ${!seen ? 'dex-silhouette' : !caught ? 'dex-unowned' : ''}`}>
                      {seen ? (
                        <PokemonSprite pokemonId={p.id} name={p.name} shiny={shiny} size={46} />
                      ) : (
                        <span className="za-unknown-q font-display">?</span>
                      )}
                    </div>
                    <span className="za-tile-name">{seen ? p.name : '???'}</span>
                    <div className="za-tile-footer font-mono">
                      <span className="za-tile-num">
                        {caught && <PokeballIcon variant="poke" size={11} />}
                        {String(p.id).padStart(3, '0')}
                      </span>
                      <span className="za-tile-dot" style={{ backgroundColor: rMeta.color }} title={rMeta.label} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
