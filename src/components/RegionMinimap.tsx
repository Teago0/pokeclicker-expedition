import React, { useState } from 'react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import { getPokemonById } from '../data/kantoPokedex';
import { PokeballIcon } from './PokeballIcon';
import { PokemonSprite } from './PokemonSprite';
import type { RegionId } from '../types/game';

interface RegionMinimapProps {
  region: Exclude<RegionId, 'kanto'>;
  currentRouteIndex: number;
  unlockedRouteIndex: number;
  badges: string[];
  capturedSpecies: Record<number, number>;
  onSelectRoute: (index: number) => void;
}

const REGION_START_INDEX: Record<Exclude<RegionId, 'kanto'>, number> = {
  johto: 27, // order 28
  hoenn: 45, // order 46
};

// Coordenadas estilo GBA Town Map em viewBox 380x136
const JOHTO_COORDS: Array<{ x: number; y: number }> = [
  { x: 298, y: 94 },  // 27: Rotas 29-30 & Cherrygrove
  { x: 214, y: 58 },  // 28: Ginásio de Violet
  { x: 214, y: 106 }, // 29: Rota 32 & Union Cave
  { x: 170, y: 118 }, // 30: Ginásio de Azalea
  { x: 132, y: 100 }, // 31: Floresta Ilex & Rota 34
  { x: 132, y: 78 },  // 32: Ginásio de Goldenrod
  { x: 132, y: 48 },  // 33: Parque Nacional & Torre Queimada
  { x: 168, y: 40 },  // 34: Ginásio de Ecruteak
  { x: 52, y: 78 },   // 35: Rotas Marítimas 40-41 & Whirl Islands
  { x: 32, y: 98 },   // 36: Ginásio de Cianwood
  { x: 76, y: 54 },   // 37: Ginásio de Olivine
  { x: 266, y: 22 },  // 38: Lago da Fúria & Mahogany
  { x: 266, y: 40 },  // 39: Ginásio de Mahogany
  { x: 322, y: 58 },  // 40: Caminho de Gelo & Rota 45
  { x: 322, y: 40 },  // 41: Ginásio de Blackthorn
  { x: 194, y: 40 },  // 42: Santuário das Feras & Torres
  { x: 344, y: 76 },  // 43: Encosta do Mt. Silver
  { x: 362, y: 70 },  // 44: Mt. Silver • Lenda Red
];

const HOENN_COORDS: Array<{ x: number; y: number }> = [
  { x: 64, y: 96 },   // 45: Rotas 101-103 & Oldale
  { x: 24, y: 76 },   // 46: Bosque Petalburg & Rota 104
  { x: 24, y: 56 },   // 47: Ginásio de Rustboro
  { x: 44, y: 118 },  // 48: Ginásio de Dewford
  { x: 114, y: 96 },  // 49: Slateport & Rota 110
  { x: 114, y: 60 },  // 50: Ginásio de Mauville
  { x: 80, y: 40 },   // 51: Monte Chimney & Passo Fiery
  { x: 56, y: 40 },   // 52: Ginásio de Lavaridge
  { x: 64, y: 80 },   // 53: Ginásio de Petalburg
  { x: 158, y: 34 },  // 54: Rota 119 & Fortree
  { x: 158, y: 20 },  // 55: Ginásio de Fortree
  { x: 236, y: 40 },  // 56: Monte Pyre & Lilycove
  { x: 306, y: 52 },  // 57: Ginásio de Mossdeep
  { x: 268, y: 68 },  // 58: Ginásio de Sootopolis
  { x: 344, y: 84 },  // 59: Victory Road & Ever Grande
  { x: 344, y: 68 },  // 60: Liga Hoenn • Campeão Steven
  { x: 218, y: 96 },  // 61: Caverna dos Titãs & Fundo do Mar
  { x: 282, y: 106 }, // 62: Pilar dos Céus (Rayquaza)
];

export const RegionMinimap: React.FC<RegionMinimapProps> = ({
  region,
  currentRouteIndex,
  unlockedRouteIndex,
  badges,
  capturedSpecies,
  onSelectRoute,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const startIdx = REGION_START_INDEX[region];
  const coords = region === 'johto' ? JOHTO_COORDS : HOENN_COORDS;
  const routes = KANTO_ROUTES.slice(startIdx, startIdx + coords.length);

  const localActiveIdx = currentRouteIndex - startIdx;
  const activeCoord =
    localActiveIdx >= 0 && localActiveIdx < coords.length
      ? coords[localActiveIdx]
      : null;

  const hoveredRoute = hoveredIdx !== null ? KANTO_ROUTES[hoveredIdx] : null;
  const uniqueIds = hoveredRoute
    ? Array.from(new Set(hoveredRoute.spawns.map((s) => s.pokemonId)))
    : [];
  const caughtInHovered = uniqueIds.filter(
    (id) => (capturedSpecies[id] || 0) > 0
  ).length;
  const completed100 =
    uniqueIds.length > 0 && caughtInHovered === uniqueIds.length;

  return (
    <div className="kanto-minimap-wrap" style={{ position: 'relative' }}>
      <svg
        viewBox="0 0 380 136"
        className="kanto-minimap-svg pixelated"
        shapeRendering="crispEdges"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <pattern id="regionSeaStripes" width="8" height="4" patternUnits="userSpaceOnUse">
            <rect width="8" height="2" fill="#7FB1F5" />
            <rect y="2" width="8" height="2" fill="#8EC0FF" />
          </pattern>
        </defs>

        {/* Oceano estilo GBA Town Map */}
        <rect width="380" height="136" fill="url(#regionSeaStripes)" />

        {region === 'johto' ? (
          <>
            {/* Costa Verde Escuro */}
            <path
              d="M64 12 L380 12 L380 116 L248 116 L218 128 L112 128 L104 92 L66 84 L56 56 Z"
              fill="#15803D"
            />
            {/* Planície Verde Médio */}
            <path
              d="M68 16 L376 16 L376 112 L246 112 L216 124 L116 124 L108 88 L70 80 L62 56 Z"
              fill="#2EA036"
            />
            {/* Relevo / Colinas Claras (Norte de Ecruteak, Lago da Fúria e Mt. Silver) */}
            <path
              d="M84 20 L236 20 L244 34 L218 46 L142 46 L118 36 L84 36 Z"
              fill="#59C238"
            />
            <path
              d="M276 22 L368 22 L368 88 L334 88 L314 66 L282 56 Z"
              fill="#59C238"
            />
            <path
              d="M294 28 L354 28 L354 60 L322 60 Z"
              fill="#7ED950"
            />

            {/* Ilha Cianwood & Ilhas Whirl */}
            <rect x="16" y="80" width="38" height="32" fill="#15803D" />
            <rect x="19" y="83" width="32" height="26" fill="#2EA036" />
            <rect x="44" y="66" width="16" height="16" fill="#15803D" />
            <rect x="46" y="68" width="12" height="12" fill="#2EA036" />

            {/* Lago da Fúria */}
            <rect x="254" y="14" width="24" height="16" fill="#3B82F6" />
            <rect x="257" y="16" width="18" height="12" fill="#60A5FA" />

            {/* Mt. Silver Pico Nevado */}
            <polygon points="340,60 364,60 374,84 332,84" fill="#475569" />
            <polygon points="346,62 358,62 365,74 341,74" fill="#E2E8F0" />

            {/* Estradas Oficiais de Johto (borda dourada + miolo claro estilo Kanto) */}
            {/* New Bark -> Cherrygrove -> Violet */}
            <rect x="250" y="90" width="98" height="9" fill="#EAB308" />
            <rect x="252" y="92" width="94" height="5" fill="#FDE047" />
            <rect x="209" y="54" width="10" height="56" fill="#EAB308" />
            <rect x="211" y="56" width="6" height="52" fill="#FDE047" />

            {/* Azalea -> Union Cave -> Ilex */}
            <rect x="128" y="114" width="90" height="9" fill="#EAB308" />
            <rect x="130" y="116" width="86" height="5" fill="#FDE047" />

            {/* Goldenrod -> National Park -> Ecruteak */}
            <rect x="127" y="36" width="10" height="86" fill="#EAB308" />
            <rect x="129" y="38" width="6" height="82" fill="#FDE047" />

            {/* Olivine -> Ecruteak -> Mahogany -> Blackthorn */}
            <rect x="72" y="35" width="254" height="10" fill="#EAB308" />
            <rect x="74" y="37" width="250" height="6" fill="#FDE047" />
            <rect x="71" y="42" width="10" height="16" fill="#EAB308" />
            <rect x="73" y="43" width="6" height="13" fill="#FDE047" />

            {/* Blackthorn -> New Bark & Mahogany -> Lake of Rage */}
            <rect x="317" y="36" width="10" height="62" fill="#EAB308" />
            <rect x="319" y="38" width="6" height="58" fill="#FDE047" />
            <rect x="261" y="20" width="10" height="22" fill="#D97706" />
            <rect x="263" y="22" width="6" height="18" fill="#F59E0B" />

            {/* Violet <-> Ecruteak & Caminho Mt. Silver */}
            <rect x="166" y="42" width="8" height="20" fill="#D97706" />
            <rect x="168" y="54" width="50" height="8" fill="#D97706" />
            <rect x="340" y="66" width="26" height="14" fill="#D97706" />

            {/* Rotas Marítimas: Olivine -> Whirl Islands -> Cianwood */}
            <rect x="30" y="74" width="46" height="8" fill="#3B82F6" opacity="0.8" />
            <rect x="28" y="78" width="8" height="24" fill="#3B82F6" opacity="0.8" />
          </>
        ) : (
          <>
            {/* Costa Verde Escuro (Hoenn) */}
            <path
              d="M10 24 L136 10 L216 10 L256 32 L256 62 L204 68 L160 82 L126 108 L52 110 L12 96 Z"
              fill="#15803D"
            />
            {/* Planície Verde Médio */}
            <path
              d="M14 28 L134 14 L212 14 L250 36 L250 58 L200 64 L156 78 L122 104 L56 106 L16 92 Z"
              fill="#2EA036"
            />
            {/* Relevo / Florestas Claras & Planalto Norte */}
            <path
              d="M24 30 L118 20 L186 20 L210 38 L156 54 L88 52 L24 56 Z"
              fill="#59C238"
            />
            <path
              d="M138 22 L198 22 L208 38 L146 44 Z"
              fill="#7ED950"
            />
            {/* Ilhas de Hoenn: Dewford, Mossdeep, Sootopolis, Ever Grande, Sky Pillar */}
            <rect x="26" y="109" width="34" height="18" fill="#15803D" />
            <rect x="29" y="111" width="28" height="14" fill="#2EA036" />

            <rect x="294" y="42" width="26" height="20" fill="#15803D" />
            <rect x="297" y="45" width="20" height="14" fill="#2EA036" />

            <rect x="254" y="58" width="28" height="20" fill="#15803D" />
            <rect x="257" y="61" width="22" height="14" fill="#60A5FA" />

            <rect x="330" y="58" width="28" height="36" fill="#15803D" />
            <rect x="333" y="61" width="22" height="30" fill="#2EA036" />

            <rect x="270" y="96" width="24" height="18" fill="#15803D" />
            <rect x="273" y="99" width="18" height="12" fill="#2EA036" />

            <rect x="206" y="88" width="24" height="16" fill="#15803D" />
            <rect x="209" y="90" width="18" height="12" fill="#2EA036" />

            {/* Vulcão Mt. Chimney */}
            <polygon points="68,32 92,32 98,48 62,48" fill="#7C2D12" />
            <polygon points="74,34 86,34 90,42 70,42" fill="#EA580C" />

            {/* Estradas Oficiais de Hoenn */}
            <rect x="19" y="52" width="10" height="46" fill="#EAB308" />
            <rect x="21" y="54" width="6" height="42" fill="#FDE047" />
            <rect x="20" y="91" width="100" height="9" fill="#EAB308" />
            <rect x="22" y="93" width="96" height="5" fill="#FDE047" />
            <rect x="109" y="56" width="10" height="44" fill="#EAB308" />
            <rect x="111" y="58" width="6" height="40" fill="#FDE047" />
            <rect x="52" y="35" width="66" height="10" fill="#D97706" />
            <rect x="54" y="37" width="62" height="6" fill="#F59E0B" />
            <rect x="114" y="28" width="48" height="9" fill="#EAB308" />
            <rect x="116" y="30" width="44" height="5" fill="#FDE047" />
            <rect x="153" y="16" width="10" height="46" fill="#EAB308" />
            <rect x="155" y="18" width="6" height="42" fill="#FDE047" />
            <rect x="158" y="35" width="84" height="10" fill="#EAB308" />
            <rect x="160" y="37" width="80" height="6" fill="#FDE047" />

            {/* Rotas Marítimas Leste/Sul */}
            <rect x="116" y="92" width="170" height="8" fill="#3B82F6" opacity="0.8" />
            <rect x="236" y="48" width="74" height="8" fill="#3B82F6" opacity="0.8" />
            <rect x="266" y="56" width="8" height="44" fill="#3B82F6" opacity="0.8" />
            <rect x="339" y="64" width="10" height="24" fill="#EAB308" />
            <rect x="341" y="66" width="6" height="20" fill="#FDE047" />
          </>
        )}

        {/* Ligações pontilhadas de progresso desbloqueado (igual Kanto) */}
        {routes.map((route, localIdx) => {
          if (localIdx === 0) return null;
          const globalIdx = startIdx + localIdx;
          const prev = coords[localIdx - 1];
          const cur = coords[localIdx];
          if (!prev || !cur) return null;
          if (globalIdx > unlockedRouteIndex) return null;
          return (
            <line
              key={`path-${route.id}`}
              x1={prev.x}
              y1={prev.y}
              x2={cur.x}
              y2={cur.y}
              stroke="#FEF08A"
              strokeWidth={1.3}
              strokeOpacity={0.6}
              strokeDasharray="2 2"
            />
          );
        })}

        {/* Marcadores das Cidades (círculos vermelho/branco estilo Town Map) e Rotas (quadradinhos azuis) */}
        {routes.map((route, localIdx) => {
          const globalIdx = startIdx + localIdx;
          const coord = coords[localIdx];
          if (!coord) return null;
          const unlocked = globalIdx <= unlockedRouteIndex;
          const active = globalIdx === currentRouteIndex;
          const badgeWon = badges.includes(route.id);
          const isNextChallenge =
            globalIdx === currentRouteIndex + 1 && unlockedRouteIndex > currentRouteIndex;

          return (
            <g
              key={route.id}
              className={isNextChallenge ? 'minimap-next-pulse' : undefined}
              onClick={() => unlocked && onSelectRoute(globalIdx)}
              onMouseEnter={() => setHoveredIdx(globalIdx)}
              style={{ cursor: unlocked ? 'pointer' : 'not-allowed' }}
            >
              {route.isGym ? (
                <>
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={active ? 6.2 : 5.2}
                    fill="#FFFFFF"
                    stroke="#0F172A"
                    strokeWidth="1.6"
                  />
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={active ? 4.2 : 3.5}
                    fill={
                      active
                        ? '#FACC15'
                        : badgeWon
                        ? '#22C55E'
                        : unlocked
                        ? '#EF4444'
                        : '#475569'
                    }
                  />
                  <rect x={coord.x - 1.5} y={coord.y - 1.5} width="2" height="2" fill="#FEF2F2" opacity="0.85" />
                </>
              ) : (
                <>
                  <rect
                    x={coord.x - 4}
                    y={coord.y - 4}
                    width="8"
                    height="8"
                    fill="#FFFFFF"
                    stroke="#0F172A"
                    strokeWidth="1.2"
                  />
                  <rect
                    x={coord.x - 2.6}
                    y={coord.y - 2.6}
                    width="5.2"
                    height="5.2"
                    fill={active ? '#FACC15' : unlocked ? '#3B82F6' : '#475569'}
                  />
                </>
              )}
            </g>
          );
        })}

        {activeCoord && (
          <g
            transform={`translate(${activeCoord.x}, ${activeCoord.y - 11})`}
            className="trainer-map-marker"
            pointerEvents="none"
          >
            <rect x="-5" y="-5" width="10" height="7" fill="#EF4444" stroke="#0F172A" strokeWidth="1.5" />
            <rect x="-3" y="-3" width="6" height="2" fill="#FFFFFF" />
            <polygon points="-3,3 3,3 0,7" fill="#FACC15" stroke="#0F172A" strokeWidth="1" />
          </g>
        )}
      </svg>

      {hoveredRoute && (
        <div className="nb-card-sm minimap-tooltip">
          <div className="minimap-tooltip-top">
            <strong className="font-display">{hoveredRoute.name}</strong>
            <span className="font-mono minimap-cap-status">
              {completed100 ? '🌟 ' : ''}
              {caughtInHovered}/{uniqueIds.length} capturados
            </span>
          </div>
          <div className="minimap-tooltip-sprites">
            {uniqueIds.slice(0, 6).map((pid) => {
              const owned = (capturedSpecies[pid] || 0) > 0;
              return (
                <div
                  key={pid}
                  className={`minimap-mini-poke ${!owned ? 'dex-silhouette' : ''}`}
                >
                  <PokemonSprite
                    pokemonId={pid}
                    name={getPokemonById(pid).name}
                    size={26}
                  />
                </div>
              );
            })}
            {completed100 && <PokeballIcon variant="ultra" size={16} />}
          </div>
        </div>
      )}

      <div className="minimap-legend font-mono">
        <span>🟦 Rota</span>
        <span>🔴 Cidade/Ginásio</span>
        <span>🟢 Vencido</span>
        <span>🧢 Você</span>
      </div>
    </div>
  );
};
