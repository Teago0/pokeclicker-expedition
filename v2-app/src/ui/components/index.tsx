import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { TYPE_COLORS, type PokemonType } from '../../data/pokemon';
import { itemById } from '../../data/items';
import { spriteAnchorOffset } from '../../data/spriteBounds';
import { SPRITE_DATA } from '../../data/spriteData';
const sprite = (p: string) => SPRITE_DATA[p];

/** Componentes base do design system (Fase 0 §5). Sem regra de jogo aqui. */

export function DialogueBox({ children, showCursor = false }: { children: ReactNode; showCursor?: boolean }) {
  return (
    <div className="dialogue-box" role="status">
      {children}
      {showCursor && (
        <img src={sprite(`sprites/ui/arrow-cursor.png`)} alt="" width={22} height={18} draggable={false} className="cursor-blink dialogue-cursor" aria-hidden="true" />
      )}
    </div>
  );
}

/** Sprite real de UI Gen III vendorizado (pret/pokeemerald, ver docs/assets.md). */
export function UiSprite({ name, className = '', width, height }: { name: string; className?: string; width?: number; height?: number }) {
  return <img src={sprite(`sprites/ui/${name}`)} alt="" width={width} height={height} draggable={false} className={`ui-sprite ${className}`} aria-hidden="true" />;
}

export function CommandButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className={`command-button ${props.className ?? ''}`} />;
}

const TAB_ICONS: Record<string, string> = {
  Equipe: 'ui/party-ball.png',
  Mochila: 'ui/bag.png',
  'Pokédex': 'ui-items/town-map.png',
  Jornada: 'ui-items/bicycle.png',
  Menu: 'ui-items/vs-seeker.png',
  Batalha: 'items/master-ball.png',
};

export function TabIcon({ label }: { label: string }) {
  const icon = TAB_ICONS[label];
  if (!icon) return null;
  return <img src={sprite(`sprites/${icon}`)} alt="" width={26} height={26} draggable={false} className="tab-icon" aria-hidden="true" />;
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
  const label = typeof children === 'string' ? children : undefined;
  return (
    <button type="button" role="tab" aria-selected={selected} className="angular-tab" data-label={label} onClick={onClick}>
      {label && <TabIcon label={label} />}
      <span className="tab-label">{children}</span>
    </button>
  );
}

/** Ícone de menu (party icon Gen VII) vendorizado da PokéAPI. */
export function MenuIcon({ speciesId, size = 40 }: { speciesId: number; size?: number }) {
  return (
    <img
      src={sprite(`sprites/icons/${speciesId}.png`)}
      alt=""
      width={size}
      height={Math.round(size * 0.75)}
      loading="lazy"
      draggable={false}
      className="menu-icon"
      aria-hidden="true"
      onError={(e) => { e.currentTarget.style.display = 'none'; }}
    />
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
  caught = false,
  expFraction,
  side = 'foe',
}: {
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  visible?: boolean;
  shiny?: boolean;
  /** Já capturado: mini Pokébola na placa, como nos jogos principais. */
  caught?: boolean;
  /** Barra EXP azul sob o HP (placa do parceiro). */
  expFraction?: number;
  side?: 'foe' | 'partner';
}) {
  if (!visible) return null;
  const fraction = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  const hpState = fraction > 0.5 ? 'is-high' : fraction > 0.2 ? 'is-mid' : 'is-low';
  return (
    <div className={`hp-plate databox is-${side}`}>
      <img
        src={sprite(`sprites/ui/databox-${side === 'foe' ? 'foe' : 'partner'}.png`)}
        alt=""
        draggable={false}
        className="databox-sprite"
        aria-hidden="true"
      />
      <div className="databox-content">
        <div className="plate-name">
          <span className="plate-species">
            {caught && (
              <img src={sprite(`sprites/ui/caught-indicator.png`)} alt="" width={14} height={14} draggable={false} className="plate-caught" title="Já capturado" />
            )}
            {name}
            {shiny && <span className="shiny-mark" aria-label="shiny"> ✦</span>}
          </span>
          <span className="plate-level tabular">Nv {level}</span>
        </div>
        <div className="plate-hp-row">
          <span className={`plate-hp-bar ${hpState}`} role="img" aria-label={`HP ${Math.max(0, Math.ceil(hp))} de ${Math.ceil(maxHp)}`}>
            <img src={sprite(`sprites/ui/hp-bar.png`)} alt="" draggable={false} className="plate-hp-track" aria-hidden="true" />
            <span className="plate-hp-clip" style={{ width: `${fraction * 100}%` }}>
              <img src={sprite(`sprites/ui/hp-bar.png`)} alt="" draggable={false} className="plate-hp-fill-img" aria-hidden="true" />
            </span>
          </span>
        </div>
        <div className="plate-hp-text tabular">
          {Math.max(0, Math.ceil(hp))} / {Math.ceil(maxHp)}
        </div>
        {expFraction !== undefined && (
          <span className="plate-exp-bar plate-exp-clip" aria-hidden="true" style={{ width: `${Math.max(0, Math.min(1, expFraction)) * 100}%` }}>
            <img src={sprite(`sprites/ui/exp-bar.png`)} alt="" draggable={false} className="plate-exp-fill-img" aria-hidden="true" />
          </span>
        )}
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
  const front = sprite(`sprites/pokemon/${speciesId}.png`);
  const src = back
    ? sprite(`sprites/pokemon/back/${shiny ? 'shiny/' : ''}${speciesId}.png`)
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
  return (
    <img
      src={sprite(`sprites/items/${item.sprite}`)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      className="item-icon"
    />
  );
}

const TYPE_ICON_IDS: Record<PokemonType, number> = {
  Normal: 1, Lutador: 2, Voador: 3, Veneno: 4, Terra: 5, Pedra: 6,
  Inseto: 7, Fantasma: 8, Aço: 9, Fogo: 10, Água: 11, Planta: 12,
  Elétrico: 13, Psíquico: 14, Gelo: 15, Dragão: 16, Sombrio: 17, Fada: 18,
};

export function TypeChip({ type }: { type: PokemonType }) {
  return (
    <span className="type-chip" style={{ background: TYPE_COLORS[type] }} title={type}>
      <img src={sprite(`sprites/types/${TYPE_ICON_IDS[type]}.png`)} alt="" width={52} height={11} loading="lazy" draggable={false} aria-hidden="true" />
      <span className="type-chip-label">{type}</span>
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
