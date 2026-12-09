import React, { useState } from 'react';
import { getUiIconByKeyword } from '../utils/iconMap';

interface ItemSpriteProps {
  itemSlug: string;
  fallbackEmoji?: string;
  alt: string;
  size?: number;
}

export const ItemSprite: React.FC<ItemSpriteProps> = ({
  itemSlug,
  alt,
  size = 36,
}) => {
  const [failedKey, setFailedKey] = useState<{ slug: string; stage: 0 | 1 | 2 }>({
    slug: itemSlug,
    stage: 0,
  });

  const stage = failedKey.slug === itemSlug ? failedKey.stage : 0;
  const baseUrl = import.meta.env.BASE_URL || '/';

  if (stage >= 2) {
    const Icon = getUiIconByKeyword(itemSlug);
    return (
      <span
        aria-label={alt}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size,
          height: size,
          color: 'var(--accent-primary)',
        }}
      >
        <Icon size={Math.round(size * 0.62)} strokeWidth={2.2} />
      </span>
    );
  }

  const src =
    stage === 0
      ? `${baseUrl}sprites/items/${itemSlug}.png`
      : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${itemSlug}.png`;

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() =>
        setFailedKey({
          slug: itemSlug,
          stage: stage === 0 ? 1 : 2,
        })
      }
      className="pixelated select-none object-contain"
    />
  );
};
