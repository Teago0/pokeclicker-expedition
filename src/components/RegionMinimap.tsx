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

// Coordenadas no mapa de Johto (viewBox 380x156, inspirado no Town Map de Johto)
const JOHTO_COORDS: Array<{ x: number; y: number }> = [
  { x: 304, y: 108 }, // 27: Rotas 29-30 & Cherrygrove
  { x: 214, y: 66 },  // 28: Ginásio de Violet
  { x: 214, y: 120 }, // 29: Rota 32 & Union Cave
  { x: 168, y: 132 }, // 30: Ginásio de Azalea
  { x: 132, y: 112 }, // 31: Floresta Ilex & Rota 34
  { x: 132, y: 88 },  // 32: Ginásio de Goldenrod
  { x: 132, y: 54 },  // 33: Parque Nacional & Torre Queimada
  { x: 168, y: 46 },  // 34: Ginásio de Ecruteak
  { x: 52, y: 88 },   // 35: Rotas Marítimas 40-41 & Whirl Islands
  { x: 32, y: 110 },  // 36: Ginásio de Cianwood
  { x: 76, y: 62 },   // 37: Ginásio de Olivine
  { x: 268, y: 26 },  // 38: Lago da Fúria & Mahogany
  { x: 268, y: 46 },  // 39: Ginásio de Mahogany
  { x: 324, y: 64 },  // 40: Caminho de Gelo & Rota 45
  { x: 324, y: 46 },  // 41: Ginásio de Blackthorn
  { x: 196, y: 46 },  // 42: Santuário das Feras & Torres
  { x: 344, y: 88 },  // 43: Encosta do Mt. Silver
  { x: 362, y: 82 },  // 44: Mt. Silver • Lenda Red
];

// Coordenadas no mapa de Hoenn (viewBox 380x156, inspirado no Town Map de Hoenn)
const HOENN_COORDS: Array<{ x: number; y: number }> = [
  { x: 64, y: 108 },  // 45: Rotas 101-103 & Oldale
  { x: 22, y: 84 },   // 46: Bosque Petalburg & Rota 104
  { x: 22, y: 64 },   // 47: Ginásio de Rustboro
  { x: 42, y: 132 },  // 48: Ginásio de Dewford
  { x: 114, y: 108 }, // 49: Slateport & Rota 110
  { x: 114, y: 68 },  // 50: Ginásio de Mauville
  { x: 78, y: 46 },   // 51: Monte Chimney & Passo Fiery
  { x: 54, y: 46 },   // 52: Ginásio de Lavaridge
  { x: 64, y: 92 },   // 53: Ginásio de Petalburg
  { x: 158, y: 38 },  // 54: Rota 119 & Fortree
  { x: 158, y: 22 },  // 55: Ginásio de Fortree
  { x: 236, y: 46 },  // 56: Monte Pyre & Lilycove
  { x: 306, y: 60 },  // 57: Ginásio de Mossdeep
  { x: 268, y: 78 },  // 58: Ginásio de Sootopolis
  { x: 342, y: 94 },  // 59: Victory Road & Ever Grande
  { x: 342, y: 78 },  // 60: Liga Hoenn • Campeão Steven
  { x: 218, y: 106 }, // 61: Caverna dos Titãs & Fundo do Mar
  { x: 282, y: 118 }, // 62: Pilar dos Céus (Rayquaza)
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
        viewBox="0 0 380 156"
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

        <rect width="380" height="156" fill="url(#regionSeaStripes)" />

        {region === 'johto' ? (
          <>
            {/* Massa continental de Johto */}
            <path
              d="M66 16 L380 16 L380 132 L252 132 L220 144 L112 144 L106 102 L68 92 L58 64 L66 16 Z"
              fill="#15803D"
            />
            <path
              d="M72 22 L374 22 L374 126 L248 126 L216 138 L118 138 L112 98 L74 88 L66 62 L72 22 Z"
              fill="#2EA036"
            />
            {/* Ilha de Cianwood à esquerda */}
            <rect x="16" y="92" width="38" height="34" rx="6" fill="#15803D" />
            <rect x="20" y="96" width="30" height="26" rx="4" fill="#2EA036" />
            {/* Lago da Fúria */}
            <rect x="256" y="18" width="24" height="18" rx="4" fill="#60A5FA" />
            {/* Mt. Silver montanha */}
            <polygon points="340,70 364,70 374,98 332,98" fill="#64748B" />
            <polygon points="348,74 358,74 364,88 342,88" fill="#CBD5E1" />

            {/* Estradas douradas de Johto */}
            <g fill="#EAB308" stroke="#A16207" strokeWidth="0.6">
              {/* New Bark -> Cherrygrove -> Violet */}
              <rect x="254" y="104" width="96" height="8" />
              <rect x="210" y="62" width="8" height="62" />
              {/* Azalea -> Union Cave */}
              <rect x="128" y="128" width="90" height="8" />
              {/* Goldenrod -> Ecruteak */}
              <rect x="128" y="42" width="8" height="90" />
              {/* Olivine -> Ecruteak -> Mahogany -> Blackthorn */}
              <rect x="72" y="42" width="256" height="8" />
              {/* Blackthorn -> New Bark */}
              <rect x="320" y="42" width="8" height="68" />
              {/* Ecruteak -> Violet */}
              <rect x="168" y="46" width="8" height="22" />
              <rect x="172" y="62" width="46" height="8" />
              {/* Mahogany -> Lake of Rage */}
              <rect x="264" y="24" width="8" height="24" />
              {/* Olivine -> Cianwood */}
              <rect x="34" y="84" width="38" height="8" fill="#3B82F6" />
              <rect x="34" y="88" width="8" height="24" fill="#3B82F6" />
            </g>

            {/* Badge Região */}
            <rect x="292" y="4" width="82" height="16" rx="3" fill="#0F172A" stroke="#FACC15" strokeWidth="1.2" />
            <text x="333" y="15" textAnchor="middle" fill="#FACC15" fontSize="9" fontWeight="800" fontFamily="monospace">
              JOHTO
            </text>
          </>
        ) : (
          <>
            {/* Continente Principal de Hoenn */}
            <path
              d="M8 32 L134 14 L214 14 L256 36 L256 68 L206 72 L160 88 L126 116 L54 118 L12 104 L8 32 Z"
              fill="#15803D"
            />
            <path
              d="M14 36 L132 20 L210 20 L250 40 L250 64 L202 68 L156 84 L122 110 L58 112 L18 98 L14 36 Z"
              fill="#2EA036"
            />
            {/* Ilhas de Hoenn: Dewford, Mossdeep, Sootopolis, Ever Grande, Sky Pillar */}
            <rect x="26" y="124" width="32" height="18" rx="4" fill="#15803D" />
            <rect x="296" y="52" width="24" height="18" rx="4" fill="#15803D" />
            <rect x="256" y="70" width="24" height="18" rx="4" fill="#15803D" />
            <rect x="330" y="68" width="26" height="38" rx="5" fill="#15803D" />
            <rect x="272" y="110" width="20" height="18" rx="4" fill="#15803D" />
            {/* Vulcão Mt. Chimney */}
            <polygon points="66,40 90,40 96,56 60,56" fill="#7C2D12" />
            <circle cx="78" cy="44" r="4" fill="#F97316" />

            {/* Rotas terrestres e marítimas de Hoenn */}
            <g fill="#EAB308" stroke="#A16207" strokeWidth="0.6">
              <rect x="18" y="58" width="8" height="48" />
              <rect x="18" y="102" width="102" height="8" />
              <rect x="110" y="64" width="8" height="46" />
              <rect x="52" y="42" width="66" height="8" />
              <rect x="114" y="34" width="48" height="8" />
              <rect x="154" y="20" width="8" height="48" />
              <rect x="158" y="42" width="82" height="8" />
              {/* Rotas marítimas leste */}
              <rect x="116" y="104" width="170" height="8" fill="#3B82F6" />
              <rect x="236" y="56" width="74" height="8" fill="#3B82F6" />
              <rect x="338" y="76" width="8" height="22" />
            </g>

            {/* Badge Região */}
            <rect x="292" y="4" width="82" height="16" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
            <text x="333" y="15" textAnchor="middle" fill="#38BDF8" fontSize="9" fontWeight="800" fontFamily="monospace">
              HOENN
            </text>
          </>
        )}

        {/* Pins clicáveis */}
        {routes.map((route, localIdx) => {
          const globalIdx = startIdx + localIdx;
          const coord = coords[localIdx];
          if (!coord) return null;
          const unlocked = globalIdx <= unlockedRouteIndex;
          const active = globalIdx === currentRouteIndex;
          const isGym = Boolean(route.isGym);
          const won = badges.includes(route.id);

          return (
            <g
              key={route.id}
              onClick={() => unlocked && onSelectRoute(globalIdx)}
              onMouseEnter={() => setHoveredIdx(globalIdx)}
              style={{ cursor: unlocked ? 'pointer' : 'not-allowed' }}
            >
              {active && (
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r="10"
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="2"
                />
              )}

              {isGym ? (
                <>
                  <rect
                    x={coord.x - 5.5}
                    y={coord.y - 5.5}
                    width="11"
                    height="11"
                    fill="#FFFFFF"
                    stroke="#0F172A"
                    strokeWidth="1.4"
                  />
                  <rect
                    x={coord.x - 4}
                    y={coord.y - 4}
                    width="8"
                    height="8"
                    fill={won ? '#22C55E' : unlocked ? '#EF4444' : '#475569'}
                  />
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
