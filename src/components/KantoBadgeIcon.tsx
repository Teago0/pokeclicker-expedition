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

      {/* JOHTO 1. Zephyr Badge */}
      {gymId === 'johto-violet-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M8 26 C8 16 14 7 24 4 C22 14 19 22 8 26 Z" fill="#38BDF8" />
          <path d="M12 23 C14 17 17 12 21 8" fill="none" stroke="#E0F2FE" strokeWidth="1.8" />
        </g>
      )}

      {/* JOHTO 2. Hive Badge */}
      {gymId === 'johto-azalea-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="16,3 27,9 27,23 16,29 5,23 5,9" fill="#84CC16" />
          <polygon points="16,8 22,12 22,20 16,24 10,20 10,12" fill="#BEF264" />
        </g>
      )}

      {/* JOHTO 3. Plain Badge */}
      {gymId === 'johto-goldenrod-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="6" y="6" width="20" height="20" rx="5" fill="#F472B6" />
          <circle cx="16" cy="16" r="5" fill="#FCE7F3" />
        </g>
      )}

      {/* JOHTO 4. Fog Badge */}
      {gymId === 'johto-ecruteak-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M6 20 C4 14 9 9 14 10 C16 5 24 6 25 12 C29 14 28 22 22 22 L9 22 Z" fill="#A855F7" />
          <circle cx="14" cy="16" r="2" fill="#F3E8FF" />
          <circle cx="20" cy="15" r="2" fill="#F3E8FF" />
        </g>
      )}

      {/* JOHTO 5. Storm Badge */}
      {gymId === 'johto-cianwood-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="16,3 26,12 22,28 10,28 6,12" fill="#EA580C" />
          <polygon points="16,8 21,14 18,22 14,22 11,14" fill="#FDBA74" />
        </g>
      )}

      {/* JOHTO 6. Mineral Badge */}
      {gymId === 'johto-olivine-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="16,3 28,16 16,29 4,16" fill="#94A3B8" />
          <polygon points="16,8 23,16 16,24 9,16" fill="#E2E8F0" />
        </g>
      )}

      {/* JOHTO 7. Glacier Badge */}
      {gymId === 'johto-mahogany-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="16,2 21,11 30,16 21,21 16,30 11,21 2,16 11,11" fill="#22D3EE" />
          <circle cx="16" cy="16" r="4" fill="#ECFEFF" />
        </g>
      )}

      {/* JOHTO 8. Rising Badge */}
      {gymId === 'johto-blackthorn-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M16 3 L27 11 L23 28 L16 22 L9 28 L5 11 Z" fill="#2563EB" />
          <polygon points="16,8 21,14 16,20 11,14" fill="#93C5FD" />
        </g>
      )}

      {/* HOENN 1. Stone Badge */}
      {gymId === 'hoenn-rustboro-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="10,4 22,4 28,14 22,28 10,28 4,14" fill="#A87C4F" />
          <rect x="11" y="10" width="10" height="10" rx="2" fill="#D6D3D1" />
        </g>
      )}

      {/* HOENN 2. Knuckle Badge */}
      {gymId === 'hoenn-dewford-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M8 10 L24 10 L27 21 L16 28 L5 21 Z" fill="#DC2626" />
          <circle cx="16" cy="17" r="4.5" fill="#FCA5A5" />
        </g>
      )}

      {/* HOENN 3. Dynamo Badge */}
      {gymId === 'hoenn-mauville-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="18,2 8,17 15,17 13,30 24,14 17,14" fill="#FACC15" />
        </g>
      )}

      {/* HOENN 4. Heat Badge */}
      {gymId === 'hoenn-lavaridge-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M16 3 C24 9 27 17 22 25 C19 29 13 29 10 25 C5 17 8 9 16 3 Z" fill="#F97316" />
          <circle cx="16" cy="18" r="4.5" fill="#FEF08A" />
        </g>
      )}

      {/* HOENN 5. Balance Badge */}
      {gymId === 'hoenn-petalburg-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <rect x="5" y="5" width="22" height="22" rx="4" fill="#E2E8F0" />
          <line x1="16" y1="5" x2="16" y2="27" />
          <circle cx="16" cy="16" r="4" fill="#64748B" />
        </g>
      )}

      {/* HOENN 6. Feather Badge */}
      {gymId === 'hoenn-fortree-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M6 25 C9 12 16 5 26 4 C24 14 19 23 6 25 Z" fill="#0EA5E9" />
          <path d="M10 22 L21 9" stroke="#E0F2FE" strokeWidth="1.8" />
        </g>
      )}

      {/* HOENN 7. Mind Badge */}
      {gymId === 'hoenn-mossdeep-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="16,3 28,12 23,27 9,27 4,12" fill="#EC4899" />
          <circle cx="16" cy="16" r="5" fill="#FBCFE8" />
        </g>
      )}

      {/* HOENN 8. Rain Badge */}
      {gymId === 'hoenn-sootopolis-gym' && (
        <g stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M16 3 C22 11 26 17 26 21 A10 10 0 0 1 6 21 C6 17 10 11 16 3 Z" fill="#0284C7" />
          <circle cx="13" cy="19" r="2.2" fill="#BAE6FD" />
          <circle cx="19" cy="21" r="1.6" fill="#BAE6FD" />
        </g>
      )}
    </svg>
  );
};
