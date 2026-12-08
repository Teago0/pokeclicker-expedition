import React, { useEffect, useState } from 'react';
import { getSpriteUrl } from '../data/kantoPokedex';

interface PokemonSpriteProps {
  pokemonId: number;
  name: string;
  shiny?: boolean;
  back?: boolean;
  animated?: boolean;
  className?: string;
  size?: number;
}

export const PokemonSprite: React.FC<PokemonSpriteProps> = ({
  pokemonId,
  name,
  shiny = false,
  back = false,
  animated = false,
  className = '',
  size = 96,
}) => {
  const [fallbackLevel, setFallbackLevel] = useState<0 | 1 | 2 | 3>(0);

  // Reset fallback when Pokémon or shiny/back changes
  useEffect(() => {
    setFallbackLevel(0);
  }, [pokemonId, shiny, back, animated]);

  if (fallbackLevel === 3) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        className={className}
        aria-label={name}
      >
        <circle cx="32" cy="32" r="28" fill="#ffffff" stroke="#1E293B" strokeWidth="4" />
        <path
          d="M4 32 A28 28 0 0 1 60 32 Z"
          fill={shiny ? '#FFCB05' : '#E3350D'}
          stroke="#1E293B"
          strokeWidth="4"
        />
        <line x1="4" y1="32" x2="60" y2="32" stroke="#1E293B" strokeWidth="4" />
        <circle cx="32" cy="32" r="8" fill="#ffffff" stroke="#1E293B" strokeWidth="4" />
      </svg>
    );
  }

  const baseAnim =
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated';
  const baseStatic = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

  let src = getSpriteUrl(pokemonId, shiny);

  if (animated && fallbackLevel === 0) {
    if (back) {
      src = shiny
        ? `${baseAnim}/back/shiny/${pokemonId}.gif`
        : `${baseAnim}/back/${pokemonId}.gif`;
    } else {
      src = shiny ? `${baseAnim}/shiny/${pokemonId}.gif` : `${baseAnim}/${pokemonId}.gif`;
    }
  } else if (back && fallbackLevel <= 1) {
    src = shiny
      ? `${baseStatic}/back/shiny/${pokemonId}.png`
      : `${baseStatic}/back/${pokemonId}.png`;
  } else if (fallbackLevel <= 2) {
    src = getSpriteUrl(pokemonId, shiny);
  }

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      draggable={false}
      onError={() => {
        setFallbackLevel((lvl) => (lvl < 3 ? ((lvl + 1) as 0 | 1 | 2 | 3) : 3));
      }}
      className={`pixelated select-none object-contain ${className}`}
    />
  );
};
