import React from 'react';

export type PokeballVariant = 'poke' | 'great' | 'ultra' | 'master';

interface PokeballIconProps {
  variant?: PokeballVariant;
  size?: number;
  className?: string;
}

export const PokeballIcon: React.FC<PokeballIconProps> = ({
  variant = 'poke',
  size = 24,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');

  const topColor =
    variant === 'great'
      ? '#2563EB'
      : variant === 'ultra'
      ? '#1E293B'
      : variant === 'master'
      ? '#7C3AED'
      : '#EF4444';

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

      {/* Base White Sphere */}
      <circle cx="32" cy="32" r="28" fill="#FFFFFF" />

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

      {/* Center Button Ring */}
      <circle
        cx="32"
        cy="32"
        r="9.5"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="3.5"
      />
      <circle cx="32" cy="32" r="4" fill="#E2E8F0" />
    </svg>
  );
};
