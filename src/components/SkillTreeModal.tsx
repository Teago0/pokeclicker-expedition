import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Crown, RotateCcw, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import { SKILL_TREE_NODES } from '../data/shopAndSkills';
import type { GameState, SkillBranch } from '../types/game';
import { calculateRebirthPoints, canRebirth } from '../utils/gameMath';
import {
  CONSTELLATION_WORLD_H,
  CONSTELLATION_WORLD_W,
  clampConstellationPan,
  clampConstellationZoom,
  computeConstellationFitZoom,
  zoomConstellationAtCursor,
  type ConstellationView,
} from '../utils/constellationView';
import { ItemSprite } from './ItemSprite';

interface SkillTreeModalProps {
  state: GameState;
  onClose: () => void;
  onBuySkillNode: (nodeId: string) => void;
  onConfirmRebirth: () => void;
}

const BRANCH_COLORS: Record<SkillBranch, string> = {
  center: '#FACC15',
  north: '#EF4444',
  east: '#3B82F6',
  south: '#22C55E',
  west: '#A855F7',
};


/*
 * Layout da Constelação (só apresentação — custos/efeitos ficam nos dados).
 * Inspirado em árvores de referência (Path of Exile 2 / Grim Dawn Devotion):
 * mundo amplo com pan/zoom, centro forte, clusters radiais afastados e
 * muito espaço negativo entre os ramos. Coordenadas num mundo de 900x700,
 * bem maior que o antigo 600x520, para nós/labels/pips não colidirem.
 */
const WORLD_W = CONSTELLATION_WORLD_W;
const WORLD_H = CONSTELLATION_WORLD_H;
const NODE_LAYOUT: Record<string, { x: number; y: number; label?: 'above' | 'left' | 'right' }> = {
  'center-root': { x: 450, y: 350 },
  'n-1': { x: 450, y: 212 },
  'n-2a': { x: 312, y: 118 },
  'n-2b': { x: 588, y: 118 },
  'n-3': { x: 450, y: 48 },
  'n-4-mega': { x: 248, y: 52 },
  'e-1': { x: 602, y: 350 },
  'e-2a': { x: 722, y: 222 },
  'e-2b': { x: 722, y: 478 },
  'e-3': { x: 838, y: 350, label: 'right' },
  'e-4-mega': { x: 838, y: 168, label: 'right' },
  's-1': { x: 450, y: 488 },
  's-2a': { x: 312, y: 582 },
  's-2b': { x: 588, y: 582 },
  's-3': { x: 450, y: 656, label: 'above' },
  's-4-tycoon': { x: 228, y: 650, label: 'above' },
  'w-1': { x: 298, y: 350 },
  'w-2a': { x: 178, y: 222 },
  'w-2b': { x: 178, y: 478 },
  'w-3': { x: 62, y: 350, label: 'left' },
  'w-4-master': { x: 62, y: 168, label: 'left' },
};
const layoutOf = (node: { id: string; x: number; y: number }) =>
  NODE_LAYOUT[node.id] ?? { x: node.x, y: node.y };

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  state,
  onClose,
  onBuySkillNode,
  onConfirmRebirth,
}) => {
  const [confirmingRebirth, setConfirmingRebirth] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('center-root');
  const [justBoughtId, setJustBoughtId] = useState<string | null>(null);
  const burstTimeoutRef = useRef<number | null>(null);

  const buyNode = (nodeId: string) => {
    onBuySkillNode(nodeId);
    setJustBoughtId(nodeId);
    if (burstTimeoutRef.current) window.clearTimeout(burstTimeoutRef.current);
    burstTimeoutRef.current = window.setTimeout(() => setJustBoughtId(null), 900);
  };

  // Pan & Zoom state — zoom inicial enquadra o mundo inteiro no canvas.
  const canvasRef = useRef<HTMLDivElement>(null);
  const [fitZoom, setFitZoom] = useState(0.72);
  // Zoom e pan juntos: o scroll ajusta os dois de uma vez (âncora no cursor).
  const [view, setView] = useState<ConstellationView>({ zoom: 0.72, pan: { x: 0, y: 0 } });
  const { zoom, pan } = view;
  // Espelho síncrono para o listener de wheel (não-passivo, fora do React)
  // sempre partir da vista atual, mesmo em eventos rápidos em sequência.
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);
  // Enquanto o jogador não mexer (pan/zoom manual), a árvore abre e
  // permanece centrada/enquadrada: recalcula o fit após o mount e em
  // resize do canvas (ex.: modal animando, rotação no mobile).
  const userMovedRef = useRef(false);
  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const applyFit = () => {
      const fit = computeConstellationFitZoom(el.clientWidth, el.clientHeight);
      setFitZoom(fit);
      if (!userMovedRef.current) {
        setView({ zoom: fit, pan: { x: 0, y: 0 } });
      }
    };
    applyFit();
    const observer = new ResizeObserver(applyFit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Scroll do mouse (e Ctrl+scroll/pinch de trackpad) dá zoom ancorado no
  // cursor. Listener nativo não-passivo: o onWheel do React é passivo e não
  // impediria a página/modal de rolar junto.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cursor = {
        x: e.clientX - rect.left - el.clientLeft - el.clientWidth / 2,
        y: e.clientY - rect.top - el.clientTop - el.clientHeight / 2,
      };
      const next = zoomConstellationAtCursor(
        viewRef.current,
        cursor,
        e.deltaY,
        e.deltaMode,
        e.ctrlKey
      );
      if (next === viewRef.current) return;
      userMovedRef.current = true;
      viewRef.current = next;
      setView(next);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const rebirthReady = canRebirth(state);
  const potentialMp = calculateRebirthPoints(state);

  const selectedNode =
    SKILL_TREE_NODES.find((n) => n.id === selectedNodeId) || SKILL_TREE_NODES[0];
  const selectedRank = state.skillTree[selectedNode.id] || 0;
  const selectedParentRank = selectedNode.parentId
    ? state.skillTree[selectedNode.parentId] || 0
    : 1;
  const selectedRebirthLocked =
    !!selectedNode.minRebirths && state.totalRebirths < selectedNode.minRebirths;
  const selectedUnlocked = selectedParentRank > 0 && !selectedRebirthLocked;
  const selectedMaxed = selectedRank >= selectedNode.maxRank;
  const selectedAffordable =
    selectedUnlocked &&
    !selectedMaxed &&
    state.masterPoints >= selectedNode.cost;

  const totalRanks = SKILL_TREE_NODES.reduce((sum, n) => sum + n.maxRank, 0);
  const ownedRanks = SKILL_TREE_NODES.reduce(
    (sum, n) => sum + Math.min(n.maxRank, state.skillTree[n.id] || 0),
    0
  );
  const ancestorIds = useMemo(() => {
    const ids = new Set<string>();
    let cursor = SKILL_TREE_NODES.find((n) => n.id === selectedNodeId);
    while (cursor?.parentId) {
      ids.add(cursor.id);
      cursor = SKILL_TREE_NODES.find((n) => n.id === cursor!.parentId);
    }
    return ids;
  }, [selectedNodeId]);

  const curBonusPct = Math.round(selectedRank * selectedNode.valuePerRank * 100);
  const nextBonusPct = Math.round(
    Math.min(selectedNode.maxRank, selectedRank + 1) * selectedNode.valuePerRank * 100
  );

  const clampPan = (x: number, y: number) => clampConstellationPan({ x, y });
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    userMovedRef.current = true;
    setView((v) => ({
      ...v,
      pan: clampPan(
        dragRef.current.origX + (e.clientX - dragRef.current.startX),
        dragRef.current.origY + (e.clientY - dragRef.current.startY)
      ),
    }));
  };
  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div>
            <h2 className="font-display modal-title">
              🏛️ Hall da Fama &amp; Constelação de Talentos
            </h2>
            <p className="modal-subtitle-sm">
              Rebirths: <strong>{state.totalRebirths}</strong> • Pontos de Mestre:{' '}
              <strong className="mp-highlight">{state.masterPoints} PM</strong>
            </p>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        {/* Rebirth Banner */}
        <div className="nb-card-sm rebirth-banner">
          <div className="rebirth-info">
            <div className="rebirth-title-row">
              <Crown className="icon-sm" style={{ color: '#FACC15' }} />
              <strong className="font-display">Rebirth (Hall da Fama)</strong>
            </div>
            <p className="rebirth-desc">
              {rebirthReady ? (
                <>
                  Renasça agora para ganhar{' '}
                  <strong className="mp-highlight">+{potentialMp} PM</strong>! Mantém
                  Pokédex, Shinies, time, Ovos, Conquistas e a Constelação — e volta
                  forte o bastante para quebrar as travas de ginásio.
                </>
              ) : (
                <>
                  Desbloqueado após vencer o <strong>Ginásio de Celadon (Erika)</strong> —
                  renascer é a chave para as travas de Fuchsia, Saffron e além.
                </>
              )}
            </p>
          </div>

          <div className="rebirth-actions">
            {!confirmingRebirth ? (
              <button
                className="nb-btn nb-btn-primary"
                disabled={!rebirthReady}
                onClick={() => setConfirmingRebirth(true)}
              >
                <Sparkles className="icon-xs" />
                <span>Renascer (+{potentialMp} PM)</span>
              </button>
            ) : (
              <div className="confirm-reset-actions">
                <button className="nb-btn" onClick={() => setConfirmingRebirth(false)}>
                  Cancelar
                </button>
                <button
                  className="nb-btn nb-btn-red"
                  onClick={() => {
                    onConfirmRebirth();
                    setConfirmingRebirth(false);
                  }}
                >
                  Confirmar Rebirth!
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Interactive Pan & Zoom Constellation Map */}
        <div className="constellation-wrap">
          <div className="constellation-compass font-display">
            <span className="compass-n">⬆ Força &amp; Crítico</span>
            <span className="compass-e">Equipe &amp; Velocidade ➡</span>
            <span className="compass-s">⬇ Economia &amp; Missões</span>
            <span className="compass-w">⬅ Sorte, Ovos &amp; Shinies</span>
          </div>

          <div className="constellation-progress" aria-label={`Constelação ${ownedRanks} de ${totalRanks} ranks`}>
            <span className="font-mono">Constelação {ownedRanks}/{totalRanks}</span>
            <div className="constellation-progress-track">
              <div
                className="constellation-progress-fill"
                style={{ width: `${Math.round((ownedRanks / Math.max(1, totalRanks)) * 100)}%` }}
              />
            </div>
            <span className="font-pixel">{Math.round((ownedRanks / Math.max(1, totalRanks)) * 100)}%</span>
          </div>

          <div
            ref={canvasRef}
            className={`constellation-canvas ${zoom >= 0.98 ? 'zoom-high' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            {/* Zoom Controls */}
            <div className="constellation-zoom-controls">
              <button
                type="button"
                className="nb-btn btn-icon-sm"
                onClick={() => { userMovedRef.current = true; setView((v) => ({ ...v, zoom: clampConstellationZoom(+(v.zoom + 0.12).toFixed(2)) })); }}
                title="Aproximar"
              >
                <ZoomIn className="icon-xs" />
              </button>
              <button
                type="button"
                className="nb-btn btn-icon-sm"
                onClick={() => { userMovedRef.current = true; setView((v) => ({ ...v, zoom: clampConstellationZoom(+(v.zoom - 0.12).toFixed(2)) })); }}
                title="Afastar"
              >
                <ZoomOut className="icon-xs" />
              </button>
              <button
                type="button"
                className="nb-btn btn-icon-sm"
                onClick={() => {
                  userMovedRef.current = false;
                  const el = canvasRef.current;
                  const fit = el
                    ? computeConstellationFitZoom(el.clientWidth, el.clientHeight)
                    : fitZoom;
                  setFitZoom(fit);
                  setView({ zoom: fit, pan: { x: 0, y: 0 } });
                }}
                title="Centralizar"
              >
                <RotateCcw className="icon-xs" />
              </button>
            </div>

            <span className="constellation-hint font-mono">
              Scroll dá zoom • arraste para explorar • selecione um nó para ver o nome
            </span>
            <div
              className="constellation-transform-layer"
              style={{
                width: WORLD_W,
                height: WORLD_H,
                transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
            >
              <svg viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} preserveAspectRatio="none" className="constellation-svg">
                {/* Subtle Kanto Map Grid Rings */}
                <circle cx="450" cy="350" r="152" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                <circle cx="450" cy="350" r="292" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                <circle cx="450" cy="350" r="392" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />

                {/* Energized Connector Lines */}
                {SKILL_TREE_NODES.map((node) => {
                  if (!node.parentId) return null;
                  const parent = SKILL_TREE_NODES.find((p) => p.id === node.parentId);
                  if (!parent) return null;
                  const nodeRank = state.skillTree[node.id] || 0;
                  const parentRank = state.skillTree[parent.id] || 0;
                  const lit = nodeRank > 0 && parentRank > 0;
                  const available = parentRank > 0 && nodeRank === 0;
                  const color = BRANCH_COLORS[node.branch];

                  const onPath = ancestorIds.has(node.id);
                  const from = layoutOf(parent);
                  const to = layoutOf(node);
                  return (
                    <g key={`${parent.id}-${node.id}`}>
                      {(lit || onPath) && (
                        <line
                          x1={from.x}
                          y1={from.y}
                          x2={to.x}
                          y2={to.y}
                          stroke={color}
                          strokeWidth={onPath ? 11 : 9}
                          strokeLinecap="round"
                          opacity={onPath ? 0.4 : 0.22}
                        />
                      )}
                      <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={lit ? color : available ? '#94A3B8' : '#1E293B'}
                        strokeWidth={lit ? 4.5 : 2.5}
                        strokeLinecap="round"
                        strokeDasharray={available && !lit ? '3 7' : undefined}
                        className={available && !lit ? 'energy-flow-line available-link' : undefined}
                      />
                      {lit && (
                        <line
                          x1={from.x}
                          y1={from.y}
                          x2={to.x}
                          y2={to.y}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                          strokeDasharray="6 10"
                          strokeLinecap="round"
                          className="energy-flow-line"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Interactive Nodes */}
              {SKILL_TREE_NODES.map((node) => {
                const rank = state.skillTree[node.id] || 0;
                const parentRank = node.parentId
                  ? state.skillTree[node.parentId] || 0
                  : 1;
                const rebirthLocked =
                  !!node.minRebirths && state.totalRebirths < node.minRebirths;
                const unlocked = parentRank > 0 && !rebirthLocked;
                const maxed = rank >= node.maxRank;
                const available = unlocked && !maxed && state.masterPoints >= node.cost;
                const isSelected = selectedNodeId === node.id;
                const pos = layoutOf(node);
                // Como nas referências: label permanente só em keystones,
                // centro, próximo passo disponível e selecionado. Os demais
                // aparecem ao aproximar (zoom-high), passar o mouse ou focar;
                // o nome completo está sempre no inspetor.
                const labelVisible =
                  node.tier === 'keystone' || isSelected || available;

                return (
                  <button
                    key={node.id}
                    type="button"
                    onMouseEnter={() => setSelectedNodeId(node.id)}
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      if (available && node.id !== 'center-root') {
                        buyNode(node.id);
                      }
                    }}
                    className={`constellation-node tier-${node.tier} branch-${node.branch} ${
                      node.maxRank > 1 ? 'has-pips' : ''
                    } ${node.id === 'center-root' ? 'is-center' : ''} ${
                      labelVisible ? 'label-visible' : ''
                    } ${pos.label ? `label-${pos.label}` : ''} ${
                      rank > 0 ? 'owned' : ''
                    } ${available ? 'available-pulse' : ''} ${
                      !unlocked ? 'locked' : ''
                    } ${isSelected ? 'selected' : ''} ${maxed ? 'maxed' : ''} ${
                      justBoughtId === node.id ? 'just-unlocked' : ''
                    }`}
                    style={
                      {
                        left: pos.x,
                        top: pos.y,
                        '--branch': BRANCH_COLORS[node.branch],
                        borderColor:
                          rank > 0 ? BRANCH_COLORS[node.branch] : undefined,
                      } as React.CSSProperties
                    }
                    title={`${node.name} (${rank}/${node.maxRank})`}
                  >
                    <span className="c-node-icon">
                      <ItemSprite
                        itemSlug={node.itemSlug}
                        fallbackEmoji={node.icon}
                        alt={node.name}
                        size={node.tier === 'keystone' ? 28 : 22}
                      />
                    </span>
                    <span className="c-node-label font-mono">{node.shortName}</span>
                    {rebirthLocked ? (
                      <span className="c-node-rank font-pixel" style={{ color: '#FACC15' }}>
                        🔒 R{node.minRebirths}+
                      </span>
                    ) : node.id !== 'center-root' ? (
                      <span className="c-node-rank font-pixel">
                        {maxed ? 'MAX' : `${rank}/${node.maxRank}`}
                      </span>
                    ) : null}
                    {node.id !== 'center-root' && node.maxRank > 1 && (
                      <span className="c-node-pips" aria-hidden="true">
                        {Array.from({ length: node.maxRank }, (_, i) => (
                          <span key={i} className={i < rank ? 'pip on' : 'pip'} />
                        ))}
                      </span>
                    )}
                    {justBoughtId === node.id && (
                      <span className="c-node-burst" aria-hidden="true">
                        {Array.from({ length: 8 }, (_, i) => (
                          <span key={i} style={{ '--burst-angle': `${i * 45}deg` } as React.CSSProperties} />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rich Selected Node Inspector: Atual -> Próximo Nível */}
          <div
            key={selectedNode.id}
            className="nb-card-sm constellation-inspector"
            style={{ '--branch': BRANCH_COLORS[selectedNode.branch] } as React.CSSProperties}
          >
            <div className="c-insp-left">
              <span className="c-insp-icon">
                <ItemSprite
                  itemSlug={selectedNode.itemSlug}
                  fallbackEmoji={selectedNode.icon}
                  alt={selectedNode.name}
                  size={34}
                />
              </span>
              <div>
                <div className="c-insp-title-row">
                  <strong className="font-display">{selectedNode.name}</strong>
                  <span className="font-mono level-tag">
                    {selectedNode.tier.toUpperCase()} • Nv.{selectedRank}/
                    {selectedNode.maxRank}
                  </span>
                </div>
                <p className="c-insp-desc">{selectedNode.description}</p>
                {selectedNode.id !== 'center-root' && (
                  <p className="font-mono c-insp-compare">
                    Atual: <strong>+{curBonusPct}%</strong> → Próximo:{' '}
                    <strong className="mp-highlight">+{nextBonusPct}%</strong>
                  </p>
                )}
              </div>
            </div>

            {selectedNode.id !== 'center-root' && (
              <button
                className={`nb-btn ${selectedAffordable ? 'nb-btn-primary' : ''}`}
                disabled={!selectedAffordable}
                onClick={() => buyNode(selectedNode.id)}
              >
                {selectedMaxed
                  ? 'Máximo ✓'
                  : selectedRebirthLocked
                  ? `🔒 Requer Rebirth ${selectedNode.minRebirths}+`
                  : !selectedUnlocked
                  ? 'Bloqueado'
                  : `Desbloquear (${selectedNode.cost} PM)`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
