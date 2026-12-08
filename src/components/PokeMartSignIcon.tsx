import React from 'react';

export const PokeMartSignIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className="pixelated"
    shapeRendering="crispEdges"
    aria-label="PokéMart"
  >
    <rect x="2" y="4" width="20" height="16" fill="#2563EB" stroke="#0F172A" strokeWidth="2" />
    <rect x="2" y="4" width="20" height="5" fill="#60A5FA" />
    <rect x="5" y="12" width="14" height="6" fill="#FFFFFF" />
    <rect x="7" y="13" width="3" height="4" fill="#1E293B" />
    <rect x="11" y="13" width="2" height="4" fill="#2563EB" />
    <rect x="14" y="13" width="3" height="4" fill="#1E293B" />
  </svg>
);
