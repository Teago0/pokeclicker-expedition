import React from 'react';

interface KantoBadgeIconProps {
  gymId: string;
  earned?: boolean;
  size?: number;
}

export const KantoBadgeIcon: React.FC<KantoBadgeIconProps> = ({
  gymId,
  earned = true,
  size = 22,
}) => {
  const filterStyle = earned
    ? 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))'
    : 'grayscale(1) brightness(0.45) opacity(0.65)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      style={{ filter: filterStyle, display: 'block' }}
      aria-label={gymId}
    >
      {/* 1. Boulder Badge (Rocha) */}
      {gymId === 'pewter-gym' && (
        <g stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round">
          <polygon
            points="11,3 21,3 29,11 29,21 21,29 11,29 3,21 3,11"
            fill="#94A3B8"
          />
          <polygon points="12,7 20,7 25,12 25,20 20,25 12,25 7,20 7,12" fill="#CBD5E1" />
          <line x1="3" y1="11" x2="7" y2="12" />
          <line x1="29" y1="11" x2="25" y2="12" />
          <line x1="11" y1="3" x2="12" y2="7" />
          <line x1="21" y1="3" x2="20" y2="7" />
        </g>
      )}

      {/* 2. Cascade Badge (Cascata) */}
      {gymId === 'cerulean-gym' && (
        <g stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round">
          <path
            d="M16 3 C16 3 26 14 26 20.5 C26 25.8 21.5 29 16 29 C10.5 29 6 25.8 6 20.5 C6 14 16 3 16 3 Z"
            fill="#38BDF8"
          />
          <path
            d="M12 18 C11 21 12.5 24.5 15 25.5"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 3. Thunder Badge (Trovão) */}
      {gymId === 'vermilion-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon
            points="16,2 19,10 27,6 22,14 30,17 22,20 26,28 18,23 16,30 14,23 6,28 10,20 2,17 10,14 5,6 13,10"
            fill="#FACC15"
          />
          <circle cx="16" cy="16" r="5" fill="#FEF08A" />
        </g>
      )}

      {/* 4. Rainbow Badge (Arco-Íris) */}
      {gymId === 'celadon-gym' && (
        <g stroke="#0F172A" strokeWidth="1.3">
          <circle cx="16" cy="6.5" r="4" fill="#EF4444" />
          <circle cx="22.8" cy="9.2" r="4" fill="#F97316" />
          <circle cx="25.5" cy="16" r="4" fill="#FACC15" />
          <circle cx="22.8" cy="22.8" r="4" fill="#22C55E" />
          <circle cx="16" cy="25.5" r="4" fill="#06B6D4" />
          <circle cx="9.2" cy="22.8" r="4" fill="#3B82F6" />
          <circle cx="6.5" cy="16" r="4" fill="#A855F7" />
          <circle cx="9.2" cy="9.2" r="4" fill="#EC4899" />
          <circle cx="16" cy="16" r="5" fill="#FDE047" />
        </g>
      )}

      {/* 5. Soul Badge (Alma) */}
      {gymId === 'fuchsia-gym' && (
        <g stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round">
          <path
            d="M16 28 C16 28 4 20.5 4 11.5 C4 7.2 7.4 4 11.4 4 C13.8 4 15.2 5.3 16 6.8 C16.8 5.3 18.2 4 20.6 4 C24.6 4 28 7.2 28 11.5 C28 20.5 16 28 16 28 Z"
            fill="#EC4899"
          />
          <path
            d="M9 10 C9 8.2 10.4 7 12 7"
            fill="none"
            stroke="#FBCFE8"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 6. Marsh Badge (Pântano) */}
      {gymId === 'saffron-gym' && (
        <g stroke="#0F172A" strokeWidth="1.8">
          <circle cx="16" cy="16" r="12.5" fill="#FACC15" />
          <circle cx="16" cy="16" r="7.5" fill="#FEF08A" />
          <circle cx="16" cy="16" r="3" fill="#F59E0B" />
        </g>
      )}

      {/* 7. Volcano Badge (Vulcão) */}
      {gymId === 'cinnabar-gym' && (
        <g stroke="#0F172A" strokeWidth="1.7" strokeLinejoin="round">
          <path
            d="M16 3 C20 9 26 11 26 17 C26 21 22 23 16 29 C10 23 6 21 6 17 C6 11 12 9 16 3 Z"
            fill="#EF4444"
          />
          <path
            d="M16 10 C18.5 13.5 21 15 21 18.5 C21 20.5 18.5 22 16 25 C13.5 22 11 20.5 11 18.5 C11 15 13.5 13.5 16 10 Z"
            fill="#F97316"
          />
        </g>
      )}

      {/* 8. Earth Badge (Terra) */}
      {gymId === 'viridian-gym' && (
        <g stroke="#0F172A" strokeWidth="1.7" strokeLinejoin="round">
          <path
            d="M16 3 C23 7 25 14 23 22 C20 26 16 27 16 27 C16 27 12 26 9 22 C7 14 9 7 16 3 Z"
            fill="#22C55E"
          />
          <line x1="16" y1="5" x2="16" y2="29" stroke="#FACC15" strokeWidth="2.2" />
          <line x1="16" y1="12" x2="21" y2="10" stroke="#86EFAC" strokeWidth="1.5" />
          <line x1="16" y1="17" x2="11" y2="14" stroke="#86EFAC" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
};
