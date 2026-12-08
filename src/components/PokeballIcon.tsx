import React from 'react';

export type PokeballVariant =
  | 'poke'
  | 'great'
  | 'ultra'
  | 'master'
  | 'dive'
  | 'net'
  | 'dusk'
  | 'quick'
  | 'repeat'
  | 'luxury';

interface PokeballIconProps {
  variant?: PokeballVariant;
  size?: number;
  className?: string;
}

const TOP_COLORS: Record<PokeballVariant, string> = {
  poke: '#EF4444',
  great: '#2563EB',
  ultra: '#1E293B',
  master: '#7C3AED',
  dive: '#0284C7',
  net: '#0D9488',
  dusk: '#15803D',
  quick: '#38BDF8',
  repeat: '#DC2626',
  luxury: '#18181B',
};

export const PokeballIcon: React.FC<PokeballIconProps> = ({
  variant = 'poke',
  size = 24,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const topColor = TOP_COLORS[variant] || '#EF4444';
  const isDarkBottom = variant === 'dusk' || variant === 'luxury';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-label={`${variant} ball`}
    >
      <defs>
        <clipPath id={`clip-${uid}`}>
          <circle cx="32" cy="32" r="28" />
        </clipPath>
      </defs>

      {/* Base Sphere */}
      <circle
        cx="32"
        cy="32"
        r="28"
        fill={variant === 'dusk' ? '#1E293B' : variant === 'luxury' ? '#27272A' : variant === 'dive' ? '#E0F2FE' : '#FFFFFF'}
      />

      {/* Top Hemisphere clipped */}
      <g clipPath={`url(#clip-${uid})`}>
        <rect x="0" y="0" width="64" height="32" fill={topColor} />

        {/* Great Ball red side stripes */}
        {variant === 'great' && (
          <>
            <path d="M4 18 L20 28 L15 32 L0 22 Z" fill="#EF4444" />
            <path d="M60 18 L44 28 L49 32 L64 22 Z" fill="#EF4444" />
          </>
        )}

        {/* Ultra Ball golden H markings */}
        {variant === 'ultra' && (
          <>
            <rect x="14" y="6" width="7" height="24" fill="#FACC15" />
            <rect x="43" y="6" width="7" height="24" fill="#FACC15" />
            <rect x="14" y="6" width="36" height="6" fill="#FACC15" />
          </>
        )}

        {/* Dive Ball cyan ocean wave band */}
        {variant === 'dive' && (
          <>
            <path d="M4 22 Q18 14 32 22 T60 22 L60 32 L4 32 Z" fill="#38BDF8" />
            <circle cx="32" cy="14" r="5" fill="#BAE6FD" />
          </>
        )}

        {/* Net Ball black net pattern */}
        {variant === 'net' && (
          <>
            <path d="M16 4 L16 32 M32 4 L32 32 M48 4 L48 32" stroke="#0F172A" strokeWidth="2.5" />
            <path d="M4 14 L60 14 M4 23 L60 23" stroke="#0F172A" strokeWidth="2.5" />
          </>
        )}

        {/* Dusk Ball dark circles + orange/red accents */}
        {variant === 'dusk' && (
          <>
            <circle cx="15" cy="18" r="7" fill="#0F172A" />
            <circle cx="49" cy="18" r="7" fill="#0F172A" />
            <circle cx="32" cy="15" r="5" fill="#4ADE80" />
          </>
        )}

        {/* Quick Ball yellow X markings */}
        {variant === 'quick' && (
          <>
            <path d="M10 8 L28 28 L22 32 L4 12 Z" fill="#FACC15" />
            <path d="M54 8 L36 28 L42 32 L60 12 Z" fill="#FACC15" />
          </>
        )}

        {/* Repeat Ball golden/dark rings */}
        {variant === 'repeat' && (
          <>
            <circle cx="16" cy="18" r="6" fill="none" stroke="#FACC15" strokeWidth="3.5" />
            <circle cx="48" cy="18" r="6" fill="none" stroke="#FACC15" strokeWidth="3.5" />
            <rect x="26" y="6" width="12" height="12" rx="3" fill="#0F172A" />
          </>
        )}

        {/* Luxury Ball golden crown & red accent */}
        {variant === 'luxury' && (
          <>
            <rect x="4" y="25" width="56" height="5" fill="#FACC15" />
            <circle cx="32" cy="14" r="6" fill="#EF4444" stroke="#FACC15" strokeWidth="2.5" />
          </>
        )}

        {/* Master Ball pink spheres + white M */}
        {variant === 'master' && (
          <>
            <circle cx="13" cy="18" r="7" fill="#EC4899" />
            <circle cx="51" cy="18" r="7" fill="#EC4899" />
            <path
              d="M23 23 L23 11 L28 11 L32 17 L36 11 L41 11 L41 23 L37 23 L37 16 L32 22 L27 16 L27 23 Z"
              fill="#FFFFFF"
            />
          </>
        )}
      </g>

      {/* Center Black Band */}
      <line x1="4" y1="32" x2="60" y2="32" stroke="#0F172A" strokeWidth="5.5" />

      {/* Outer Solid Black Contour */}
      <circle
        cx="32"
        cy="32"
        r="28"
        fill="none"
        stroke="#0F172A"
        strokeWidth="3.5"
      />

      {/* Center Button */}
      <circle
        cx="32"
        cy="32"
        r="9.5"
        fill={isDarkBottom ? '#FACC15' : '#FFFFFF'}
        stroke="#0F172A"
        strokeWidth="3.5"
      />
      <circle
        cx="32"
        cy="32"
        r="4"
        fill={variant === 'dusk' ? '#EF4444' : variant === 'luxury' ? '#EF4444' : '#FFFFFF'}
        stroke={isDarkBottom ? '#0F172A' : '#94A3B8'}
        strokeWidth="1.5"
      />
    </svg>
  );
};
