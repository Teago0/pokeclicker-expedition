import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { TYPE_COLORS, type PokemonType } from '../../data/pokemon';
import { itemById } from '../../data/items';
import { spriteAnchorOffset } from '../../data/spriteBounds';

/** Componentes base do design system (Fase 0 §5). Sem regra de jogo aqui. */

export function DialogueBox({ children, showCursor = false }: { children: ReactNode; showCursor?: boolean }) {
  return (
    <div className="dialogue-box" role="status">
      {children}
      {showCursor && <span className="cursor-blink" aria-hidden="true">▼</span>}
    </div>
  );
}

export function CommandButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={`command-button ${props.className ?? ''}`} />;
}

export function AngularTab({
  selected,
  children,
  onClick,
}: {
  selected: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button type="button" role="tab" aria-selected={selected} className="angular-tab" data-label={typeof children === 'string' ? children : undefined} onClick={onClick}>
      {children}
    </button>
  );
}

export function SegmentedBar({ fraction, color }: { fraction: number; color: string }) {
  const clamped = Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : 0;
  return (
    <div className="segmented-bar" aria-hidden="true">
      <div className="fill" style={{ transform: `scaleX(${clamped})`, background: color }} />
      <div className="ticks" />
    </div>
  );
}

function hpColor(fraction: number): string {
  if (fraction > 0.5) return 'var(--hp-green)';
  if (fraction > 0.2) return 'var(--hp-yellow)';
  return 'var(--hp-red)';
}

/**
 * Placa de HP clássica. Invariante do Thiago: a placa do PARCEIRO só aparece
 * em batalha de chefe/ginásio, à direita — quem decide é a tela, passando
 * `visible`; o componente não inventa exceção.
 */
export function HpPlate({
  name,
  level,
  hp,
  maxHp,
  visible = true,
  shiny = false,
}: {
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  visible?: boolean;
  shiny?: boolean;
}) {
  if (!visible) return null;
  const fraction = maxHp > 0 ? Math.max(0, hp / maxHp) : 0;
  return (
    <div className="hp-plate">
      <div className="plate-name">
        <span>
          {name}
          {shiny && <span className="shiny-mark" aria-label="shiny"> ✦</span>}
        </span>
        <span className="tabular">Nv {level}</span>
      </div>
      <SegmentedBar fraction={fraction} color={hpColor(fraction)} />
      <div className="plate-hp-text">
        {Math.max(0, Math.ceil(hp))} / {Math.ceil(maxHp)}
      </div>
    </div>
  );
}

/** Sprite local do bundle. Shiny = filtro de cor + brilho (sem hotlink). */
export function PokemonSprite({
  speciesId,
  shiny = false,
  silhouette = false,
  back = false,
  size = 96,
  className = '',
  alt = '',
  anchored = false,
}: {
  speciesId: number;
  shiny?: boolean;
  silhouette?: boolean;
  /** Sprite de costas (parceiro na arena, como nos jogos clássicos). */
  back?: boolean;
  size?: number;
  className?: string;
  alt?: string;
  /**
   * Ancora o conteúdo real do sprite (bounding box alpha): centrado na
   * caixa e com os "pés" na borda inferior — para encaixar na plataforma
   * da arena em vez de flutuar no transparente do PNG.
   */
  anchored?: boolean;
}) {
  const base = import.meta.env.BASE_URL ?? '/';
  const front = `${base}sprites/pokemon/${speciesId}.png`;
  const src = back
    ? `${base}sprites/pokemon/back/${shiny ? 'shiny/' : ''}${speciesId}.png`
    : front;
  const img = (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      onError={
        back
          ? (e) => {
              // Forma futura sem sprite de costas: frontal gracioso, sem hotlink.
              if (e.currentTarget.src !== front) e.currentTarget.src = front;
            }
          : undefined
      }
      className={`pokemon-sprite ${shiny && !back ? 'is-shiny' : ''} ${silhouette ? 'is-silhouette' : ''} ${className}`}
    />
  );
  if (!anchored) return img;
  const { dxPercent, dyPercent } = spriteAnchorOffset(speciesId, back);
  return (
    <span
      className="sprite-anchor"
      data-anchor-dx={dxPercent.toFixed(2)}
      data-anchor-dy={dyPercent.toFixed(2)}
      style={{ transform: `translate(${dxPercent}%, ${dyPercent}%)` }}
    >
      {img}
    </span>
  );
}

export function ItemIcon({ itemId, size = 32 }: { itemId: string; size?: number }) {
  const item = itemById(itemId);
  if (!item.sprite) {
    return (
      <span className={`item-icon-css item-icon-${itemId}`} style={{ width: size, height: size }} aria-hidden="true" />
    );
  }
  const base = import.meta.env.BASE_URL ?? '/';
  return (
    <img
      src={`${base}sprites/items/${item.sprite}`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      className="item-icon"
    />
  );
}

export function TypeChip({ type }: { type: PokemonType }) {
  return (
    <span className="type-chip" style={{ background: TYPE_COLORS[type] }}>
      {type}
    </span>
  );
}

export function Modal({
  label,
  children,
  onClose,
}: {
  label: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  return (
    <div
      className="modal-veil"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
