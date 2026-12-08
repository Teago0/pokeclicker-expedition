import React, { useState } from 'react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import { getPokemonById } from '../data/kantoPokedex';
import { PokeballIcon } from './PokeballIcon';
import { PokemonSprite } from './PokemonSprite';

interface KantoMinimapProps {
  currentRouteIndex: number;
  unlockedRouteIndex: number;
  badges: string[];
  capturedSpecies: Record<number, number>;
  onSelectRoute: (index: number) => void;
}

// Coordenadas fiéis ao Town Map de Kanto (FireRed / LeafGreen) em viewBox 380x136
const ROUTE_COORDS: Array<{ x: number; y: number }> = [
  { x: 86, y: 84 },   // 0: Rota 1 (Pallet -> Viridian)
  { x: 86, y: 50 },   // 1: Rota 2 & Floresta de Viridian
  { x: 86, y: 34 },   // 2: Ginásio de Pewter
  { x: 152, y: 34 },  // 3: Rota 3 & Mt. Moon
  { x: 242, y: 18 },  // 4: Rotas 4, 24 & Ponte Nugget
  { x: 242, y: 34 },  // 5: Ginásio de Cerulean
  { x: 242, y: 74 },  // 6: Rotas 5, 6 & S.S. Anne
  { x: 242, y: 88 },  // 7: Ginásio de Vermilion
  { x: 306, y: 46 },  // 8: Rotas 9–10, Túnel de Rocha & Torre (Lavender)
  { x: 180, y: 62 },  // 9: Rotas 7–8 & Esconderijo Rocket
  { x: 198, y: 62 },  // 10: Ginásio de Celadon
  { x: 292, y: 88 },  // 11: Rotas 12–15 & Zona do Safari
  { x: 214, y: 106 }, // 12: Ginásio de Fuchsia
  { x: 242, y: 50 },  // 13: Saffron City & Silph Co.
  { x: 242, y: 62 },  // 14: Ginásio de Saffron
  { x: 148, y: 118 }, // 15: Rotas Marítimas 19–21 & Seafoam
  { x: 96, y: 118 },  // 16: Mansão Pokémon (Cinnabar)
  { x: 86, y: 118 },  // 17: Ginásio de Cinnabar
  { x: 86, y: 68 },   // 18: Ginásio de Viridian
  { x: 54, y: 54 },   // 19: Rota 23 & Victory Road
  { x: 54, y: 38 },   // 20: Elite Four — Lorelei (Indigo Plateau)
  { x: 54, y: 30 },   // 21: Elite Four — Bruno
  { x: 54, y: 22 },   // 22: Elite Four — Agatha
  { x: 64, y: 22 },   // 23: Elite Four — Lance
  { x: 64, y: 32 },   // 24: Campeão Blue
  { x: 342, y: 42 },  // 25: Santuário das Aves Lendárias
  { x: 226, y: 24 },  // 26: Caverna de Cerulean
];

export const KantoMinimap: React.FC<KantoMinimapProps> = ({
  currentRouteIndex,
  unlockedRouteIndex,
  badges,
  capturedSpecies,
  onSelectRoute,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activeCoord = ROUTE_COORDS[currentRouteIndex] || ROUTE_COORDS[0];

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
          {/* Listras horizontais sutis no mar estilo GBA Town Map */}
          <pattern id="kantoSeaStripes" width="8" height="4" patternUnits="userSpaceOnUse">
            <rect width="8" height="2" fill="#7FB1F5" />
            <rect y="2" width="8" height="2" fill="#8EC0FF" />
          </pattern>
          {/* Padrão da Cycling Road (ponte sobre o mar) */}
          <pattern id="cyclingBridge" width="6" height="4" patternUnits="userSpaceOnUse">
            <rect width="6" height="2" fill="#C4B589" />
            <rect y="2" width="6" height="2" fill="#9E906B" />
          </pattern>
        </defs>

        {/* Oceano de Kanto */}
        <rect width="380" height="136" fill="url(#kantoSeaStripes)" />

        {/* Continente Principal — Costa Verde Escuro */}
        <path
          d="M0 0 L262 0 L262 14 L298 14 L318 30 L328 54 L316 74 L316 98 L272 106 L232 116 L196 116 L192 98 L216 92 L226 78 L212 68 L178 72 L156 64 L132 64 L112 78 L104 96 L96 106 L74 104 L68 88 L42 84 L18 92 L0 94 Z"
          fill="#15803D"
        />

        {/* Continente — Planície Verde Médio */}
        <path
          d="M0 0 L254 0 L254 18 L292 18 L312 34 L320 54 L310 72 L310 94 L268 102 L228 112 L202 112 L200 100 L224 94 L234 76 L216 62 L176 66 L154 58 L126 58 L106 72 L98 92 L90 100 L78 98 L74 84 L44 78 L16 86 L0 88 Z"
          fill="#2EA036"
        />

        {/* Continente — Relevo/Colinas Claras */}
        <path
          d="M12 6 L196 6 L204 20 L184 36 L146 42 L114 52 L100 66 L62 72 L32 66 L12 52 Z"
          fill="#59C238"
        />
        <path
          d="M28 16 L112 16 L118 32 L98 44 L64 50 L36 44 Z"
          fill="#7ED950"
        />
        <rect x="272" y="34" width="38" height="24" fill="#59C238" />

        {/* Ilha Cinnabar + Ilhas Seafoam + Ilha Leste (Aves) */}
        <rect x="74" y="109" width="28" height="20" fill="#15803D" />
        <rect x="77" y="111" width="22" height="16" fill="#2EA036" />
        <rect x="138" y="113" width="18" height="11" fill="#15803D" />
        <rect x="141" y="115" width="12" height="7" fill="#2EA036" />
        <rect x="330" y="32" width="24" height="20" fill="#15803D" />
        <rect x="333" y="34" width="18" height="16" fill="#2EA036" />

        {/* Estradas Oficiais de Kanto (em L estilo FireRed/LeafGreen) */}
        {/* Corredor Indigo Plateau / Victory Road -> Viridian */}
        <rect x="49" y="20" width="12" height="52" fill="#EAB308" />
        <rect x="51" y="22" width="8" height="48" fill="#FDE047" />
        <rect x="59" y="64" width="30" height="8" fill="#EAB308" />

        {/* Corredor Oeste: Pewter -> Viridian -> Pallet */}
        <rect x="81" y="30" width="10" height="68" fill="#EAB308" />
        <rect x="83" y="32" width="6" height="64" fill="#FDE047" />

        {/* Corredor Norte: Pewter -> Mt. Moon -> Cerulean -> Ponte Nugget */}
        <rect x="86" y="29" width="160" height="10" fill="#EAB308" />
        <rect x="88" y="31" width="156" height="6" fill="#FDE047" />
        <rect x="237" y="14" width="10" height="20" fill="#EAB308" />
        <rect x="239" y="16" width="6" height="18" fill="#FDE047" />

        {/* Corredor Leste: Cerulean -> Rock Tunnel -> Lavender -> Fuchsia */}
        <rect x="242" y="29" width="68" height="10" fill="#EAB308" />
        <rect x="301" y="34" width="10" height="62" fill="#EAB308" />
        <rect x="303" y="36" width="6" height="58" fill="#FDE047" />

        {/* Corredor Central: Celadon <-> Saffron <-> Lavender */}
        <rect x="132" y="57" width="174" height="10" fill="#D97706" />
        <rect x="134" y="59" width="170" height="6" fill="#F59E0B" />

        {/* Eixo Central Vertical: Cerulean -> Saffron -> Vermilion */}
        <rect x="237" y="34" width="10" height="58" fill="#D97706" />
        <rect x="239" y="36" width="6" height="54" fill="#F59E0B" />

        {/* Cycling Road (Ponte Listrada Celadon -> Fuchsia sobre a água) */}
        <rect x="128" y="65" width="10" height="44" fill="url(#cyclingBridge)" />
        <rect x="136" y="102" width="80" height="8" fill="url(#cyclingBridge)" />

        {/* Estrada Sul: Lavender -> Silence Bridge -> Fuchsia */}
        <rect x="214" y="101" width="78" height="9" fill="#EAB308" />
        <rect x="288" y="86" width="22" height="20" fill="#EAB308" />

        {/* Rotas Marítimas: Pallet -> Cinnabar -> Seafoam -> Fuchsia */}
        <rect x="82" y="98" width="8" height="22" fill="#3B82F6" opacity="0.7" />
        <rect x="90" y="114" width="124" height="8" fill="#3B82F6" opacity="0.7" />
        <rect x="210" y="106" width="8" height="14" fill="#3B82F6" opacity="0.7" />

        {/* Ligações sutis de progresso desbloqueado */}
        {KANTO_ROUTES.map((route, idx) => {
          if (idx === 0) return null;
          const prev = ROUTE_COORDS[idx - 1];
          const cur = ROUTE_COORDS[idx];
          if (!prev || !cur) return null;
          const unlocked = idx <= unlockedRouteIndex;
          if (!unlocked) return null;
          return (
            <line
              key={`path-${route.id}`}
              x1={prev.x}
              y1={prev.y}
              x2={cur.x}
              y2={cur.y}
              stroke="#FEF08A"
              strokeWidth={1.3}
              strokeOpacity={0.55}
              strokeDasharray="2 2"
            />
          );
        })}

        {/* Marcadores das Cidades (círculos vermelho/branco estilo Town Map) e Rotas (quadradinhos azuis) */}
        {KANTO_ROUTES.map((route, idx) => {
          const coord = ROUTE_COORDS[idx];
          if (!coord) return null;
          const unlocked = idx <= unlockedRouteIndex;
          const active = idx === currentRouteIndex;
          const badgeWon = badges.includes(route.id);
          const isNextChallenge =
            idx === currentRouteIndex + 1 && unlockedRouteIndex > currentRouteIndex;

          return (
            <g
              key={route.id}
              className={isNextChallenge ? 'minimap-next-pulse' : undefined}
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => {
                if (unlocked) onSelectRoute(idx);
              }}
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

        {/* Marcador do Treinador Atual */}
        <g
          transform={`translate(${activeCoord.x}, ${activeCoord.y - 11})`}
          className="trainer-map-marker"
          pointerEvents="none"
        >
          <rect x="-5" y="-5" width="10" height="7" fill="#EF4444" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="-3" y="-3" width="6" height="2" fill="#FFFFFF" />
          <polygon points="-3,3 3,3 0,7" fill="#FACC15" stroke="#0F172A" strokeWidth="1" />
        </g>
      </svg>

      {/* Rich Hover Tooltip */}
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
