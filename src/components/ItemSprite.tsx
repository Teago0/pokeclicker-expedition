import React, { useState } from 'react';

interface ItemSpriteProps {
  itemSlug: string;
  fallbackEmoji: string;
  alt: string;
  size?: number;
}

export const ItemSprite: React.FC<ItemSpriteProps> = ({
  itemSlug,
  fallbackEmoji,
  alt,
  size = 36,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span style={{ fontSize: size * 0.65, lineHeight: 1 }} aria-label={alt}>
        {fallbackEmoji}
      </span>
    );
  }

  return (
    <img
      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${itemSlug}.png`}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      onError={() => setFailed(true)}
      className="pixelated select-none object-contain"
    />
  );
};
