import React from 'react';
import { TYPE_COLORS } from '../data/kantoPokedex';
import type { PokemonType, RouteTheme } from '../types/game';

interface RouteSceneryProps {
  theme: RouteTheme;
  gymType?: PokemonType;
}

export const RouteScenery: React.FC<RouteSceneryProps> = ({ theme, gymType }) => {
  if (theme === 'grass') {
    return (
      <svg
        viewBox="0 0 480 260"
        preserveAspectRatio="xMidYMid slice"
        className="route-scenery-svg pixelated"
        shapeRendering="crispEdges"
      >
        {/* GBA Sky Gradient */}
        <rect width="480" height="260" fill="#70C5FF" />
        <rect width="480" height="80" y="75" fill="#9EDBFF" />
        {/* Pixel Clouds */}
        <g fill="#FFFFFF">
          <rect x="34" y="28" width="56" height="12" />
          <rect x="44" y="20" width="34" height="10" />
          <rect x="290" y="22" width="70" height="14" />
          <rect x="306" y="14" width="38" height="10" />
          <rect x="175" y="42" width="44" height="10" />
        </g>
        {/* Distant Mountains */}
        <polygon points="0,145 75,88 150,145" fill="#6D9DC5" />
        <polygon points="120,145 220,76 320,145" fill="#5C8BB5" />
        <polygon points="270,145 385,84 480,145" fill="#6D9DC5" />
        {/* FireRed Tree Line */}
        <g fill="#2E7D32">
          <circle cx="28" cy="128" r="24" />
          <circle cx="64" cy="124" r="26" />
          <circle cx="100" cy="130" r="22" />
          <circle cx="385" cy="126" r="25" />
          <circle cx="425" cy="122" r="28" />
          <circle cx="462" cy="128" r="24" />
        </g>
        <g fill="#4CAF50">
          <circle cx="28" cy="122" r="18" />
          <circle cx="64" cy="118" r="20" />
          <circle cx="385" cy="120" r="19" />
          <circle cx="425" cy="116" r="22" />
        </g>
        {/* Meadow Ground */}
        <rect x="0" y="140" width="480" height="120" fill="#8CD96C" />
        <rect x="0" y="140" width="480" height="14" fill="#66BB4B" />
        {/* Swaying Tall Grass Tufts */}
        <g className="sway-grass" fill="#388E3C">
          <polygon points="24,180 30,156 36,180" />
          <polygon points="34,180 42,152 48,180" />
          <polygon points="418,176 426,150 434,176" />
          <polygon points="430,176 438,154 446,176" />
        </g>
        {/* Iconic GBA Battle Platform */}
        <ellipse cx="240" cy="206" rx="120" ry="30" fill="#52A339" stroke="#2D6A1E" strokeWidth="4" />
        <ellipse cx="240" cy="202" rx="102" ry="22" fill="#A6E878" />
      </svg>
    );
  }

  if (theme === 'forest') {
    return (
      <svg
        viewBox="0 0 480 260"
        preserveAspectRatio="xMidYMid slice"
        className="route-scenery-svg pixelated"
        shapeRendering="crispEdges"
      >
        <rect width="480" height="260" fill="#1B4332" />
        {/* Sunlight Beams */}
        <polygon points="80,0 140,0 210,180 120,180" fill="rgba(255,245,157,0.14)" />
        <polygon points="280,0 340,0 410,180 320,180" fill="rgba(255,245,157,0.12)" />
        {/* Dense Dark Trunks */}
        <rect x="18" y="20" width="28" height="145" fill="#4A2C18" stroke="#1E293B" strokeWidth="2" />
        <rect x="86" y="30" width="22" height="135" fill="#5C3A21" stroke="#1E293B" strokeWidth="2" />
        <rect x="368" y="25" width="24" height="140" fill="#5C3A21" stroke="#1E293B" strokeWidth="2" />
        <rect x="424" y="15" width="32" height="150" fill="#4A2C18" stroke="#1E293B" strokeWidth="2" />
        {/* Canopy Foliage */}
        <g fill="#2D6A4F">
          <circle cx="40" cy="24" r="44" />
          <circle cx="110" cy="18" r="40" />
          <circle cx="185" cy="14" r="36" />
          <circle cx="290" cy="16" r="38" />
          <circle cx="375" cy="20" r="44" />
          <circle cx="445" cy="24" r="46" />
        </g>
        {/* Mossy Floor */}
        <rect x="0" y="150" width="480" height="110" fill="#40916C" />
        <rect x="0" y="150" width="480" height="12" fill="#2D6A4F" />
        {/* Mossy GBA Platform */}
        <ellipse cx="240" cy="206" rx="122" ry="30" fill="#2D6A4F" stroke="#1B4332" strokeWidth="4" />
        <ellipse cx="240" cy="202" rx="102" ry="22" fill="#74C69D" />
      </svg>
    );
  }

  if (theme === 'cave') {
    return (
      <svg
        viewBox="0 0 480 260"
        preserveAspectRatio="xMidYMid slice"
        className="route-scenery-svg pixelated"
        shapeRendering="crispEdges"
      >
        <rect width="480" height="260" fill="#2B262D" />
        {/* Layered Rock Walls */}
        <polygon points="0,0 130,0 90,155 0,155" fill="#3E3742" />
        <polygon points="350,0 480,0 480,155 390,155" fill="#3E3742" />
        {/* Stalactites */}
        <polygon points="32,0 56,56 80,0" fill="#554C59" />
        <polygon points="120,0 138,42 156,0" fill="#4A424E" />
        <polygon points="318,0 338,48 358,0" fill="#4A424E" />
        <polygon points="398,0 424,62 452,0" fill="#554C59" />
        {/* Glowing Crystals */}
        <polygon points="48,145 58,118 68,145" fill="#38BDF8" />
        <polygon points="66,145 74,126 82,145" fill="#7DD3FC" />
        <polygon points="402,145 414,114 426,145" fill="#C084FC" />
        {/* Cavern Floor */}
        <rect x="0" y="148" width="480" height="112" fill="#4E4552" />
        <rect x="0" y="148" width="480" height="10" fill="#3A333D" />
        {/* Dark Stone GBA Platform */}
        <ellipse cx="240" cy="206" rx="122" ry="30" fill="#3A333D" stroke="#1E1B20" strokeWidth="4" />
        <ellipse cx="240" cy="202" rx="102" ry="22" fill="#7C7182" />
      </svg>
    );
  }

  if (theme === 'water') {
    return (
      <svg
        viewBox="0 0 480 260"
        preserveAspectRatio="xMidYMid slice"
        className="route-scenery-svg pixelated"
        shapeRendering="crispEdges"
      >
        <rect width="480" height="260" fill="#BAE6FD" />
        <rect x="0" y="108" width="480" height="152" fill="#38BDF8" />
        <rect x="0" y="108" width="480" height="12" fill="#0284C7" />
        {/* Animated Water Ripples */}
        <g stroke="#E0F2FE" strokeWidth="3" className="water-ripples">
          <line x1="28" y1="140" x2="96" y2="140" />
          <line x1="340" y1="148" x2="430" y2="148" />
          <line x1="60" y1="186" x2="120" y2="186" />
          <line x1="365" y1="210" x2="445" y2="210" />
        </g>
        {/* Floating Battle Platform */}
        <ellipse cx="240" cy="206" rx="122" ry="30" fill="#0369A1" stroke="#0C4A6E" strokeWidth="4" />
        <ellipse cx="240" cy="202" rx="102" ry="22" fill="#7DD3FC" />
      </svg>
    );
  }

  // gym or elite-four
  const crestColor = gymType ? TYPE_COLORS[gymType] : '#E3350D';
  const isE4 = theme === 'elite-four';
  return (
    <svg
      viewBox="0 0 480 260"
      preserveAspectRatio="xMidYMid slice"
      className="route-scenery-svg pixelated"
      shapeRendering="crispEdges"
    >
      <rect width="480" height="260" fill={isE4 ? '#1E1B4B' : '#E2E8F0'} />
      {/* Spotlights */}
      <polygon points="100,0 160,0 240,190 140,190" fill="rgba(255,255,255,0.14)" />
      <polygon points="320,0 380,0 340,190 240,190" fill="rgba(255,255,255,0.14)" />
      {/* Pillars */}
      <rect x="20" y="0" width="34" height="160" fill={isE4 ? '#312E81' : '#94A3B8'} stroke="#1E293B" strokeWidth="3" />
      <rect x="426" y="0" width="34" height="160" fill={isE4 ? '#312E81' : '#94A3B8'} stroke="#1E293B" strokeWidth="3" />
      {/* Type Crest Emblem */}
      <circle cx="240" cy="72" r="34" fill={crestColor} opacity="0.28" stroke={crestColor} strokeWidth="4" />
      <circle cx="240" cy="72" r="16" fill={crestColor} opacity="0.55" />
      {/* Polished Arena Floor */}
      <rect x="0" y="152" width="480" height="108" fill={isE4 ? '#3730A3' : '#CBD5E1'} />
      <rect x="0" y="152" width="480" height="8" fill="#1E293B" />
      {/* Arena Platform */}
      <ellipse
        cx="240"
        cy="206"
        rx="124"
        ry="30"
        fill={isE4 ? '#4338CA' : '#94A3B8'}
        stroke="#1E293B"
        strokeWidth="4"
      />
      <ellipse cx="240" cy="202" rx="104" ry="22" fill={isE4 ? '#818CF8' : '#F1F5F9'} />
    </svg>
  );
};
