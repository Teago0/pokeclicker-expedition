import { memo, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { TYPE_COLORS, type PokemonType } from '../../data/pokemon';
import { itemById } from '../../data/items';
import { spriteAnchorOffset } from '../../data/spriteBounds';
import { ANIMATED_DIMS_BACK, ANIMATED_DIMS_FRONT } from '../../data/animatedSprites';
import { spriteUrl } from '../../config/spriteBase';

/**
 * GIFs animados como antes da revisão 21 (loader restaurado do PR #26
 * do Renan): publicados como texto base64 em anim/*.txt sob /v2/ (o
 * conector do GitHub só versiona texto), buscados sob demanda — só
 * inimigo/parceiro/detalhe atuais — e virando blob URL em cache.
 * Sem anim/ acessível (standalone file://, dev sem a pasta), o PNG
 * estático embutido assume — nunca imagem quebrada.
 */
const animCache = new Map<string, string>();
function useAnimatedGif(url: string | null): string | null {
  const [loaded, setLoaded] = useState<{ url: string; src: string } | null>(null);
  useEffect(() => {
    if (!url || animCache.has(url)) return;
    let alive = true;
    fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((b64) => {
        const bin = atob(b64.trim());
        // Fallback SPA/dev pode devolver HTML com 200: só aceita GIF de verdade.
        if (!bin.startsWith('GIF8')) throw new Error('anim não é GIF');
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/gif' }));
        animCache.set(url, blobUrl);
        if (alive) setLoaded({ url, src: blobUrl });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [url]);
  return url ? (animCache.get(url) ?? (loaded?.url === url ? loaded.src : null)) : null;
}

/** prefers-reduced-motion ao vivo: GIF animado vira sprite estático. */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    onChange();
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

/** Componentes base do design system (Fase 0 §5). Sem regra de jogo aqui. */

export function DialogueBox({ children, showCursor = false }: { children: ReactNode; showCursor?: boolean }) {
  return (
    <div className="dialogue-box" role="status">
      {children}
      {showCursor && (
        <img src={spriteUrl('ui/arrow-cursor.png')} alt="" width={22} height={18} draggable={false} className="cursor-blink dialogue-cursor" aria-hidden="true" />
      )}
    </div>
  );
}

/** Sprite real de UI Gen III vendorizado (pret/pokeemerald, ver docs/assets.md). */
export function UiSprite({ name, className = '', width, height }: { name: string; className?: string; width?: number; height?: number }) {
  return <img src={spriteUrl(`ui/${name}`)} alt="" width={width} height={height} draggable={false} className={`ui-sprite ${className}`} aria-hidden="true" />;
}

/** Alto-falante em linha (chrome quieto, sem emoji do sistema). */
export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      className="sound-icon"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none" />
      {muted ? (
        <>
          <line x1="16" y1="9" x2="22" y2="15" />
          <line x1="22" y1="9" x2="16" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.4 5.6a9 9 0 0 1 0 12.8" />
        </>
      )}
    </svg>
  );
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
  return <img src={spriteUrl(icon)} alt="" width={26} height={26} draggable={false} className="tab-icon" aria-hidden="true" />;
}

export function AngularTab({
  selected,
  children,
  onClick,
  id,
  controls,
  hotkey,
}: {
  selected: boolean;
  children: ReactNode;
  onClick: () => void;
  id?: string;
  controls?: string;
  hotkey?: string;
}) {
  const label = typeof children === 'string' ? children : undefined;
  return (
    <button type="button" role="tab" id={id} aria-controls={controls} aria-selected={selected} className="angular-tab" data-label={label} onClick={onClick}>
      {label && <TabIcon label={label} />}
      <span className="tab-label">{children}</span>
      {hotkey && <kbd className="tab-hotkey" data-hotkey={hotkey} aria-hidden="true" />}
    </button>
  );
}

/** Ícone de menu (party icon Gen VII) vendorizado da PokéAPI. */
export const MenuIcon = memo(function MenuIcon({ speciesId, size = 40 }: { speciesId: number; size?: number }) {
  return (
    <img
      src={spriteUrl(`icons/${speciesId}.png`)}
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
});

export const SegmentedBar = memo(function SegmentedBar({ fraction, color }: { fraction: number; color: string }) {
  const clamped = Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : 0;
  return (
    <div className="segmented-bar" aria-hidden="true">
      <div className="fill" style={{ transform: `scaleX(${clamped})`, background: color }} />
      <div className="ticks" />
    </div>
  );
});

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
        src={spriteUrl(`ui/databox-${side === 'foe' ? 'foe' : 'partner'}.png`)}
        alt=""
        draggable={false}
        className="databox-sprite"
        aria-hidden="true"
      />
      <div className="databox-content">
        <div className="plate-name">
          <span className="plate-species">
            {caught && (
              <img src={spriteUrl('ui/caught-indicator.png')} alt="" width={14} height={14} draggable={false} className="plate-caught" title="Já capturado" />
            )}
            {name}
            {shiny && <span className="shiny-mark" aria-label="shiny"> ✦</span>}
          </span>
          <span className="plate-level tabular">Nv {level}</span>
        </div>
        <div className="plate-hp-row">
          {/* Selo HP único, em texto real ≥12px ao lado da barra. O selo
              gravado no sprite hp-bar.png é recortado no CSS (offset da
              imagem) — nada de "HP" duplicado/sobreposto. */}
          <span className="plate-hp-label" aria-hidden="true">HP</span>
          <span className={`plate-hp-bar ${hpState}`} role="img" aria-label={`HP ${Math.max(0, Math.ceil(hp))} de ${Math.ceil(maxHp)}`}>
            <img src={spriteUrl('ui/hp-bar.png')} alt="" draggable={false} className="plate-hp-track" aria-hidden="true" />
            <span className="plate-hp-clip" style={{ width: `${fraction * 100}%` }}>
              <img src={spriteUrl('ui/hp-bar.png')} alt="" draggable={false} className="plate-hp-fill-img" aria-hidden="true" />
            </span>
          </span>
        </div>
        <div className="plate-hp-text tabular">
          {Math.max(0, Math.ceil(hp))} / {Math.ceil(maxHp)}
        </div>
        {expFraction !== undefined && (
          <div className="plate-exp-row" aria-hidden="true">
            <span className="plate-exp-label">EXP</span>
            <span className="plate-exp-bar">
              <span
                className="plate-exp-clip"
                style={{ width: `${Math.max(0, Math.min(1, expFraction)) * 100}%` }}
              >
                <img src={spriteUrl('ui/exp-bar.png')} alt="" draggable={false} className="plate-exp-fill-img" aria-hidden="true" />
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Sprite local do bundle. Com `animated`, usa o GIF Gen V vendorizado
 * (frente/costas, shiny real) — exceto em prefers-reduced-motion, sem
 * GIF para a forma ou se o GIF falhar: nesses casos cai para o PNG
 * estático (shiny frontal estático = filtro de cor + brilho).
 */
export const PokemonSprite = memo(function PokemonSprite({
  speciesId,
  shiny = false,
  silhouette = false,
  back = false,
  size = 96,
  className = '',
  alt = '',
  anchored = false,
  animated = false,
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
  /** GIF animado Gen V em batalha (inimigo/parceiro/captura/Mega). */
  animated?: boolean;
}) {
  const base = import.meta.env.BASE_URL ?? '/';
  const reducedMotion = usePrefersReducedMotion();
  const gifKey = `${speciesId}-${back}-${shiny}`;
  const [failedGifKey, setFailedGifKey] = useState<string | null>(null);
  const gifFailed = failedGifKey === gifKey;
  const front = spriteUrl(`pokemon/${speciesId}.png`);
  const staticSrc = back
    ? spriteUrl(`pokemon/back/${shiny ? 'shiny/' : ''}${speciesId}.png`)
    : front;
  const dims = (back ? ANIMATED_DIMS_BACK : ANIMATED_DIMS_FRONT)[speciesId];
  const useAnimated = animated && !silhouette && !reducedMotion && !gifFailed && dims !== undefined;
  const gifSrc = useAnimatedGif(
    useAnimated ? `${base}anim/${back ? 'back/' : ''}${shiny ? 'shiny/' : ''}${speciesId}.txt` : null,
  );
  const showingAnimated = useAnimated && gifSrc !== null;
  const src = showingAnimated ? gifSrc : staticSrc;
  // O GIF Gen V já vem recortado no conteúdo: dentro da caixa quadrada
  // responsiva, object-fit: contain + padding proporcional a
  // max(largura,altura)/96 mantém o tamanho relativo entre espécies
  // (Bulbasaur pequeno, Charizard grande) com os pés na base da caixa.
  const animPad = useAnimated
    ? Math.max(0, (1 - Math.max(dims[0], dims[1]) / 96) / 2) * 100
    : 0;
  // Revisão 18: sprite Mega grande preenche a caixa e o drop-shadow do
  // glow era cortado nas bordas retas dela (quadrado atrás do parceiro
  // em batalha). Respiro interno extra dá espaço pro glow respirar só
  // no contorno, em qualquer tamanho de sprite.
  const glowPad = className.includes('mega-contour-glow') ? 9 : 0;
  const img = (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      data-animated={showingAnimated || undefined}
      style={
        useAnimated || glowPad
          ? {
              padding: `${animPad * 2 + glowPad}% ${animPad + glowPad}% ${glowPad}%`,
              boxSizing: 'border-box',
            }
          : undefined
      }
      onError={(e) => {
        if (showingAnimated) {
          // GIF indisponível: volta ao PNG estático, sem hotlink.
          setFailedGifKey(gifKey);
        } else if (back && e.currentTarget.src !== front) {
          // Forma futura sem sprite de costas: frontal gracioso.
          e.currentTarget.src = front;
        }
      }}
      className={`pokemon-sprite ${showingAnimated ? 'is-animated' : ''} ${shiny && !back && !showingAnimated ? 'is-shiny' : ''} ${silhouette ? 'is-silhouette' : ''} ${className}`}
    />
  );
  if (!anchored) return img;
  // GIF recortado: pés já na base da caixa, sem deslocamento do PNG.
  const { dxPercent, dyPercent } = showingAnimated
    ? { dxPercent: 0, dyPercent: 0 }
    : spriteAnchorOffset(speciesId, back);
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
});

export const ItemIcon = memo(function ItemIcon({ itemId, size = 32 }: { itemId: string; size?: number }) {
  const item = itemById(itemId);
  if (!item.sprite) {
    return (
      <span className={`item-icon-css item-icon-${itemId}`} style={{ width: size, height: size }} aria-hidden="true" />
    );
  }
  return (
    <img
      src={spriteUrl(`items/${item.sprite}`)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      className="item-icon"
    />
  );
});

const TYPE_ICON_IDS: Record<PokemonType, number> = {
  Normal: 1, Lutador: 2, Voador: 3, Veneno: 4, Terra: 5, Pedra: 6,
  Inseto: 7, Fantasma: 8, Aço: 9, Fogo: 10, Água: 11, Planta: 12,
  Elétrico: 13, Psíquico: 14, Gelo: 15, Dragão: 16, Sombrio: 17, Fada: 18,
};

export const TypeChip = memo(function TypeChip({ type }: { type: PokemonType }) {
  return (
    <span className="type-chip" style={{ background: TYPE_COLORS[type] }} title={type}>
      <img src={spriteUrl(`types/${TYPE_ICON_IDS[type]}.png`)} alt="" width={52} height={11} loading="lazy" draggable={false} aria-hidden="true" />
      <span className="type-chip-label">{type}</span>
    </span>
  );
});

export function Modal({
  label,
  children,
  onClose,
}: {
  label: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  // Acessibilidade: foco entra no modal, Esc fecha quando há onClose e o
  // foco volta para quem abriu. Sem prender o jogador: overlay continua
  // com failsafe próprio nas animações.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const card = cardRef.current;
    const first = card?.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    (first ?? card)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) onClose();
      if (e.key !== 'Tab' || !card) return;
      const focusable = [...card.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="modal-veil"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={onClose}
    >
      <div ref={cardRef} tabIndex={-1} className="modal-card" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
