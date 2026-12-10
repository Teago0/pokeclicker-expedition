import React, { useMemo, useRef, useState } from 'react';
import { Crown, RotateCcw, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import { SKILL_TREE_NODES } from '../data/shopAndSkills';
import type { GameState, SkillBranch } from '../types/game';
import { calculateRebirthPoints, canRebirth } from '../utils/gameMath';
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

  // Pan & Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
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

  const clampPan = (x: number, y: number) => ({
    x: Math.min(260, Math.max(-260, x)),
    y: Math.min(200, Math.max(-200, y)),
  });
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
    setPan(
      clampPan(
        dragRef.current.origX + (e.clientX - dragRef.current.startX),
        dragRef.current.origY + (e.clientY - dragRef.current.startY)
      )
    );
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
            className="constellation-canvas"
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
                onClick={() => setZoom((z) => Math.min(1.75, +(z + 0.15).toFixed(2)))}
                title="Aproximar"
              >
                <ZoomIn className="icon-xs" />
              </button>
              <button
                type="button"
                className="nb-btn btn-icon-sm"
                onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.15).toFixed(2)))}
                title="Afastar"
              >
                <ZoomOut className="icon-xs" />
              </button>
              <button
                type="button"
                className="nb-btn btn-icon-sm"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                title="Centralizar"
              >
                <RotateCcw className="icon-xs" />
              </button>
            </div>

            <div
              className="constellation-transform-layer"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
            >
              <svg viewBox="0 0 600 520" preserveAspectRatio="none" className="constellation-svg">
                {/* Subtle Kanto Map Grid Rings */}
                <circle cx="300" cy="260" r="95" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                <circle cx="300" cy="260" r="185" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                <circle cx="300" cy="260" r="250" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />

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
                  return (
                    <g key={`${parent.id}-${node.id}`}>
                      {(lit || onPath) && (
                        <line
                          x1={parent.x}
                          y1={parent.y}
                          x2={node.x}
                          y2={node.y}
                          stroke={color}
                          strokeWidth={onPath ? 11 : 9}
                          strokeLinecap="round"
                          opacity={onPath ? 0.4 : 0.22}
                        />
                      )}
                      <line
                        x1={parent.x}
                        y1={parent.y}
                        x2={node.x}
                        y2={node.y}
                        stroke={lit ? color : available ? '#94A3B8' : '#1E293B'}
                        strokeWidth={lit ? 4.5 : 2.5}
                        strokeLinecap="round"
                        strokeDasharray={available && !lit ? '3 7' : undefined}
                        className={available && !lit ? 'energy-flow-line available-link' : undefined}
                      />
                      {lit && (
                        <line
                          x1={parent.x}
                          y1={parent.y}
                          x2={node.x}
                          y2={node.y}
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
                    } ${rank > 0 ? 'owned' : ''} ${available ? 'available-pulse' : ''} ${
                      !unlocked ? 'locked' : ''
                    } ${isSelected ? 'selected' : ''} ${maxed ? 'maxed' : ''} ${
                      justBoughtId === node.id ? 'just-unlocked' : ''
                    }`}
                    style={
                      {
                        left: `${(node.x / 600) * 100}%`,
                        top: `${(node.y / 520) * 100}%`,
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
