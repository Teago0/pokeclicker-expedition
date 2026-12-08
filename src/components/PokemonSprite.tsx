import React, { useState } from 'react';
import { getSpriteUrl } from '../data/kantoPokedex';

interface PokemonSpriteProps {
  pokemonId: number;
  name: string;
  shiny?: boolean;
  back?: boolean;
  className?: string;
  size?: number;
}

export const PokemonSprite: React.FC<PokemonSpriteProps> = ({
  pokemonId,
  name,
  shiny = false,
  back = false,
  className = '',
  size = 96,
}) => {
  const [fallbackLevel, setFallbackLevel] = useState<0 | 1 | 2>(0);

  if (fallbackLevel === 2) {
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

  const src =
    back && fallbackLevel === 0
      ? shiny
        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/shiny/${pokemonId}.png`
        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/${pokemonId}.png`
      : getSpriteUrl(pokemonId, shiny);

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      draggable={false}
      onError={() => {
        if (back && fallbackLevel === 0) setFallbackLevel(1);
        else setFallbackLevel(2);
      }}
      className={`pixelated select-none object-contain ${className}`}
    />
  );
};
