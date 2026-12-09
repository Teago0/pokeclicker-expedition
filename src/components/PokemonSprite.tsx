import React, { useState } from 'react';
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
  const spriteKey = `${pokemonId}-${shiny ? 1 : 0}-${back ? 1 : 0}-${animated ? 1 : 0}`;
  const [failState, setFailState] = useState<{ key: string; lvl: 0 | 1 | 2 | 3 }>({
    key: spriteKey,
    lvl: 0,
  });

  const fallbackLevel = failState.key === spriteKey ? failState.lvl : 0;

  if (fallbackLevel === 3) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        className={className}
        aria-label={name}
      >
        <circle cx="32" cy="32" r="28" fill="#1e293b" stroke="#94a3b8" strokeWidth="4" />
        <path
          d="M4 32 A28 28 0 0 1 60 32 Z"
          fill={shiny ? '#FACC15' : '#EF4444'}
          stroke="#94a3b8"
          strokeWidth="4"
        />
        <line x1="4" y1="32" x2="60" y2="32" stroke="#94a3b8" strokeWidth="4" />
        <circle cx="32" cy="32" r="8" fill="#0f172a" stroke="#94a3b8" strokeWidth="4" />
      </svg>
    );
  }

  const baseUrl = import.meta.env.BASE_URL || '/';
  const baseAnim =
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated';
  const baseStatic = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
  const baseShowdown =
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown';
  const localNormal = `${baseUrl}sprites/pokemon/${pokemonId}.png`;

  let src = localNormal;

  if (fallbackLevel === 0) {
    if (pokemonId >= 10000 && animated) {
      src = back
        ? shiny
          ? `${baseShowdown}/back/shiny/${pokemonId}.gif`
          : `${baseShowdown}/back/${pokemonId}.gif`
        : shiny
        ? `${baseShowdown}/shiny/${pokemonId}.gif`
        : `${baseShowdown}/${pokemonId}.gif`;
    } else if (animated && pokemonId <= 649) {
      src = back
        ? shiny
          ? `${baseAnim}/back/shiny/${pokemonId}.gif`
          : `${baseAnim}/back/${pokemonId}.gif`
        : shiny
        ? `${baseAnim}/shiny/${pokemonId}.gif`
        : `${baseAnim}/${pokemonId}.gif`;
    } else if (back) {
      src = shiny
        ? `${baseStatic}/back/shiny/${pokemonId}.png`
        : `${baseStatic}/back/${pokemonId}.png`;
    } else if (shiny) {
      src = getSpriteUrl(pokemonId, true);
    } else {
      src = localNormal;
    }
  } else if (fallbackLevel === 1) {
    src = back
      ? `${baseStatic}/back/${shiny ? 'shiny/' : ''}${pokemonId}.png`
      : getSpriteUrl(pokemonId, shiny);
  } else if (fallbackLevel === 2) {
    src = localNormal;
  }

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      decoding="async"
      loading={size < 64 ? 'lazy' : 'eager'}
      draggable={false}
      onError={() => {
        const nextLvl = (fallbackLevel < 3 ? fallbackLevel + 1 : 3) as 0 | 1 | 2 | 3;
        setFailState({ key: spriteKey, lvl: nextLvl });
      }}
      className={`pixelated select-none object-contain ${className}`}
    />
  );
};
