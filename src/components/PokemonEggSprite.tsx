import React from 'react';
import type { EggRarity } from '../types/game';

interface PokemonEggSpriteProps {
  rarity: EggRarity;
  size?: number;
  wobble?: boolean;
}

export const PokemonEggSprite: React.FC<PokemonEggSpriteProps> = ({
  rarity,
  size = 40,
  wobble = false,
}) => {
  const spotColor =
    rarity === 'raro'
      ? '#3B82F6'
      : rarity === 'fossil'
      ? '#D97706'
      : rarity === 'misterioso'
      ? '#A855F7'
      : '#22C55E';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={wobble ? 'egg-wobble' : ''}
      aria-label={`Ovo ${rarity}`}
    >
      <path
        d="M24 5 C14 5 8 18 8 29 C8 39 15 44 24 44 C33 44 40 39 40 29 C40 18 34 5 24 5 Z"
        fill="#F8FAFC"
        stroke="#0F172A"
        strokeWidth="3"
      />
      <circle cx="17" cy="20" r="3.5" fill={spotColor} />
      <circle cx="30" cy="17" r="2.8" fill={spotColor} />
      <circle cx="28" cy="31" r="4.2" fill={spotColor} />
      <circle cx="16" cy="34" r="2.4" fill={spotColor} />
    </svg>
  );
};
