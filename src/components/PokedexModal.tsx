import React, { useMemo, useState } from 'react';
import { Search, Sparkles, Swords, Users, X } from 'lucide-react';
import { getPokemonLocations } from '../data/kantoCampaign';
import { KANTO_POKEDEX, SQUAD_EVOLUTIONS, TYPE_COLORS, getPokemonById } from '../data/kantoPokedex';
import type { GameState } from '../types/game';
import { PokemonSprite } from './PokemonSprite';

interface PokedexModalProps {
  state: GameState;
  onClose: () => void;
  onSelectPartner: (pokemonId: number) => void;
  onToggleSquadMember: (pokemonId: number) => void;
  onEquipBestSquad: () => void;
}

type FilterMode = 'all' | 'caught' | 'shiny' | 'missing';

export const PokedexModal: React.FC<PokedexModalProps> = ({
  state,
  onClose,
  onSelectPartner,
  onToggleSquadMember,
  onEquipBestSquad,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number>(
    state.activePartnerId || 1
  );

  const totalCaughtUnique = useMemo(
    () =>
      KANTO_POKEDEX.filter((p) => (state.capturedSpecies[p.id] || 0) > 0).length,
    [state.capturedSpecies]
  );

  const filteredList = useMemo(() => {
    return KANTO_POKEDEX.filter((p) => {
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
  }, [filter, search, state.capturedSpecies, state.shinySpecies]);

  const selectedPoke =
    KANTO_POKEDEX.find((p) => p.id === selectedId) || KANTO_POKEDEX[0];
  const selectedSeen = (state.seenSpecies[selectedPoke.id] || 0) > 0 || (state.capturedSpecies[selectedPoke.id] || 0) > 0;
  const selectedCaught = (state.capturedSpecies[selectedPoke.id] || 0) > 0;
  const selectedShiny = (state.shinySpecies[selectedPoke.id] || 0) > 0;
  const locations = getPokemonLocations(selectedPoke.id);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div>
            <h2 className="font-display modal-title">
              Pokédex de Kanto ({totalCaughtUnique}/151)
            </h2>
            <p className="modal-subtitle-sm">
              Clique em um Pokémon capturado para defini-lo como seu Parceiro ativo!
            </p>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        {/* Filters */}
        <div className="pokedex-toolbar">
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
          <div className="pokedex-filter-pills">
            <button
              type="button"
              className="nb-btn nb-btn-primary filter-btn"
              onClick={onEquipBestSquad}
              title="Preenche automaticamente os slots ativos com seus Pokémon mais fortes"
            >
              <Users className="icon-xs" />
              <span>Equipar Melhor Time</span>
            </button>
            {(['all', 'caught', 'shiny', 'missing'] as FilterMode[]).map((f) => (
              <button
                key={f}
                className={`nb-btn filter-btn ${filter === f ? 'nb-btn-primary' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all'
                  ? 'Todos (151)'
                  : f === 'caught'
                  ? `Capturados (${totalCaughtUnique})`
                  : f === 'shiny'
                  ? 'Shinies ✨'
                  : 'Faltam'}
              </button>
            ))}
          </div>
        </div>

        <div className="pokedex-modal-body">
          {/* 151 Grid */}
          <div className="pokedex-151-grid">
            {filteredList.map((p) => {
              const caught = (state.capturedSpecies[p.id] || 0) > 0;
              const seen = caught || (state.seenSpecies[p.id] || 0) > 0;
              const shiny = (state.shinySpecies[p.id] || 0) > 0;
              const isSelected = selectedId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`nb-card-sm dex-tile ${caught ? 'caught' : ''} ${
                    shiny ? 'shiny' : ''
                  } ${isSelected ? 'selected' : ''}`}
                >
                  <span className="dex-num font-mono">
                    #{String(p.id).padStart(3, '0')}
                  </span>
                  {shiny && <span className="dex-shiny-star">✨</span>}
                  <div className={!seen ? 'dex-silhouette' : !caught ? 'dex-unowned' : ''}>
                    <PokemonSprite
                      pokemonId={p.id}
                      name={seen ? p.name : 'Desconhecido'}
                      shiny={shiny}
                      size={48}
                    />
                  </div>
                  <span className="dex-name">{seen ? p.name : '???'}</span>
                </button>
              );
            })}
          </div>

          {/* Detail Inspector */}
          <div className="nb-card-sm dex-inspector">
            <div className="dex-inspector-dual-sprites">
              <div className={!selectedSeen ? 'dex-silhouette' : ''}>
                <PokemonSprite
                  pokemonId={selectedPoke.id}
                  name={selectedPoke.name}
                  shiny={false}
                  size={74}
                />
                <span className="font-mono" style={{ fontSize: '0.62rem' }}>Normal</span>
              </div>
              <div className={!selectedShiny ? 'dex-unowned' : ''}>
                <PokemonSprite
                  pokemonId={selectedPoke.id}
                  name={`${selectedPoke.name} Shiny`}
                  shiny={true}
                  size={74}
                />
                <span className="font-mono" style={{ fontSize: '0.62rem' }}>Shiny ✨</span>
              </div>
            </div>
            <h3 className="font-display dex-inspector-title">
              #{String(selectedPoke.id).padStart(3, '0')}{' '}
              {selectedSeen ? selectedPoke.name : '???'}
            </h3>
            <div className="enemy-types-row" style={{ justifyContent: 'center' }}>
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

            <div className="dex-stats-lines font-mono">
              <span>Capturados: {state.capturedSpecies[selectedPoke.id] || 0}</span>
              <span>Derrotados: {state.defeatedSpecies?.[selectedPoke.id] || 0}</span>
              <span>
                Shinies: {state.shinySpecies[selectedPoke.id] || 0}{' '}
                {selectedShiny && <Sparkles className="icon-xs inline" />}
              </span>
            </div>

            <div className="dex-locations">
              <strong>Onde encontrar:</strong>
              {locations.length > 0 ? (
                <ul>
                  {locations.map((loc) => (
                    <li key={loc}>{loc}</li>
                  ))}
                </ul>
              ) : (
                <p>Evolução de Parceiro / Encontro especial</p>
              )}
            </div>

            {selectedCaught && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  className="nb-btn nb-btn-primary dex-equip-btn"
                  disabled={state.activePartnerId === selectedPoke.id}
                  onClick={() => onSelectPartner(selectedPoke.id)}
                >
                  <Swords className="icon-xs" />
                  <span>
                    {state.activePartnerId === selectedPoke.id
                      ? 'Parceiro Ativo ✓'
                      : 'Usar como Parceiro'}
                  </span>
                </button>
                <button
                  className={`nb-btn dex-equip-btn ${
                    state.squad.includes(selectedPoke.id) ? 'nb-btn-accent' : ''
                  }`}
                  disabled={
                    !state.squad.includes(selectedPoke.id) &&
                    state.squad.length >= ((state.skillTree['e-3'] || 0) > 0 ? 7 : 6)
                  }
                  onClick={() => onToggleSquadMember(selectedPoke.id)}
                >
                  <span>
                    {state.squad.includes(selectedPoke.id)
                      ? 'No Time Ativo ✓ (Remover)'
                      : state.squad.length >= ((state.skillTree['e-3'] || 0) > 0 ? 7 : 6)
                      ? `Time Cheio (${(state.skillTree['e-3'] || 0) > 0 ? 7 : 6}/${(state.skillTree['e-3'] || 0) > 0 ? 7 : 6})`
                      : `Equipar no Time (${state.squad.length}/${(state.skillTree['e-3'] || 0) > 0 ? 7 : 6})`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
