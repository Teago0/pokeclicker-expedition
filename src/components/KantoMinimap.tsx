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

const ROUTE_COORDS: Array<{ x: number; y: number }> = [
  { x: 42, y: 98 },
  { x: 42, y: 74 },
  { x: 42, y: 46 },
  { x: 96, y: 34 },
  { x: 162, y: 20 },
  { x: 162, y: 44 },
  { x: 196, y: 82 },
  { x: 222, y: 88 },
  { x: 256, y: 52 },
  { x: 118, y: 58 },
  { x: 102, y: 66 },
  { x: 178, y: 104 },
  { x: 150, y: 106 },
  { x: 162, y: 64 },
  { x: 184, y: 64 },
  { x: 112, y: 108 },
  { x: 74, y: 108 },
  { x: 56, y: 108 },
  { x: 24, y: 86 },
  { x: 22, y: 56 },
  { x: 22, y: 34 },
  { x: 22, y: 20 },
  { x: 42, y: 18 },
  { x: 62, y: 18 },
  { x: 84, y: 16 },
  { x: 298, y: 34 },
  { x: 346, y: 34 },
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
        viewBox="0 0 380 124"
        className="kanto-minimap-svg pixelated"
        shapeRendering="crispEdges"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <rect width="380" height="124" fill="#1D4ED8" opacity="0.28" />
        <path
          d="M12 12 L275 12 L275 96 L205 96 L190 114 L95 114 L85 100 L12 100 Z"
          fill="#2E7D32"
          opacity="0.45"
        />
        <rect x="46" y="102" width="38" height="14" fill="#EA580C" opacity="0.45" />
        <rect x="286" y="22" width="76" height="24" fill="#7C3AED" opacity="0.35" />

        {KANTO_ROUTES.map((route, idx) => {
          if (idx === 0) return null;
          const prev = ROUTE_COORDS[idx - 1];
          const cur = ROUTE_COORDS[idx];
          if (!prev || !cur) return null;
          const unlocked = idx <= unlockedRouteIndex;
          return (
            <line
              key={`path-${route.id}`}
              x1={prev.x}
              y1={prev.y}
              x2={cur.x}
              y2={cur.y}
              stroke={unlocked ? '#FACC15' : '#475569'}
              strokeWidth={unlocked ? 2.5 : 1.5}
              strokeDasharray={unlocked ? undefined : '3 3'}
            />
          );
        })}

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
                <rect
                  x={coord.x - 5.5}
                  y={coord.y - 5.5}
                  width="11"
                  height="11"
                  fill={
                    active
                      ? '#FACC15'
                      : badgeWon
                      ? '#22C55E'
                      : unlocked
                      ? '#EF4444'
                      : '#334155'
                  }
                  stroke="#0F172A"
                  strokeWidth="2"
                />
              ) : (
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={active ? 5.5 : 4.2}
                  fill={active ? '#FACC15' : unlocked ? '#38BDF8' : '#334155'}
                  stroke="#0F172A"
                  strokeWidth="1.8"
                />
              )}
            </g>
          );
        })}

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
        <span>🟥 Ginásio</span>
        <span>🟩 Vencido</span>
        <span>🧢 Você</span>
      </div>
    </div>
  );
};
