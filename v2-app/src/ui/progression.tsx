import { useEffect, useMemo, useRef, useState } from 'react';
import { BALANCE } from '../config/balance';
import { prestigeAvailable, prestigeReward } from '../core/prestige';
import { stoneAction } from '../core/progression';
import { hasTalent, keystoneActive, talentCost, talentState } from '../core/talents';
import type { GameState } from '../core/types';
import { MEGA_STONES } from '../data/mega';
import { speciesById } from '../data/pokemon';
import { TALENT_BRANCHES, TALENTS, talentById, type TalentDef } from '../data/talents';
import { useGameStore } from '../store/gameStore';
import { AnimationOverlay } from './animationOverlay';
import { CommandButton, DialogueBox, PokemonSprite, SegmentedBar } from './components';
import { formatMoney } from './format';

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Cinemática Mega (protótipo Fase 3): carga → bola preta → rachadura →
 *  quebra → flash → revelação com brilho no contorno → shake. Pulável
 *  após a 1ª vez; reduced-motion encurta tudo. */
export function MegaCinematic({
  speciesId,
  megaSpriteId,
  megaName,
  shiny,
  skippable,
  onDone,
}: {
  speciesId: number;
  megaSpriteId: number;
  megaName: string;
  shiny: boolean;
  skippable: boolean;
  onDone: () => void;
}) {
  const fast = reducedMotion();
  return (
    <AnimationOverlay
      label={`Mega Evolução: ${megaName}`}
      className="cinematic mega-cinematic"
      expectedMs={fast ? 500 : 3300}
      hardDeadlineMs={fast ? 2000 : 5600}
      skippable={skippable}
      onDone={onDone}
    >
      <div className="mega-stage" aria-hidden="true">
      <div className="mega-charge">
        <PokemonSprite speciesId={speciesId} shiny={shiny} size={210} className="mega-charge-sprite" alt="" animated />
        <span className="mega-sparks">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`mega-spark spark-${i}`} />
          ))}
        </span>
      </div>
      <div className="mega-infall" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className={`mega-infall-particle infall-${i}`} />
        ))}
      </div>
      <div className="mega-black-ball" aria-hidden="true">
        <span className="mega-ball-core" />
        <span className="mega-crack crack-a">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <path d="M100 6 L92 44 L108 74 L96 104 L104 132" />
            <path d="M92 44 L66 62 L48 58" />
            <path d="M108 74 L138 88 L160 82" />
            <path d="M96 104 L70 122 L54 146" />
          </svg>
        </span>
        <span className="mega-crack crack-b">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <path d="M8 118 L44 106 L76 118 L104 104 L140 116 L176 100" />
            <path d="M76 118 L84 148 L74 172" />
            <path d="M140 116 L152 142 L146 168" />
            <path d="M44 106 L34 80 L44 58" />
          </svg>
        </span>
        <span className="mega-crack crack-c">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <path d="M150 18 L136 52 L148 84 L132 112 L142 146 L128 184" />
            <path d="M148 84 L176 96 L192 92" />
            <path d="M132 112 L104 128 L88 154" />
          </svg>
        </span>
        <span className="mega-crack crack-d">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <path d="M30 168 L62 146 L92 152 L118 132 L150 140" />
            <path d="M62 146 L58 118 L70 96" />
            <path d="M118 132 L126 104 L118 78" />
          </svg>
        </span>
        <span className="mega-ball-glow" />
      </div>
      <div className="mega-light-rays" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`mega-ray ray-${i}`} />
        ))}
      </div>
      <div className="mega-shards" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={`mega-shard shard-${i}`} />
        ))}
      </div>
      <div className="mega-flash" aria-hidden="true" />
      <div className="mega-reveal" aria-hidden="true">
        <PokemonSprite speciesId={megaSpriteId} shiny={shiny} size={236} className="mega-contour-glow" alt="" anchored animated />
        <span className="mega-reveal-stars">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={`mega-star star-${i}`}>✦</span>
          ))}
        </span>
      </div>
      </div>
      <DialogueBox>
        <strong>{megaName}!</strong> O vínculo com seu parceiro rompeu os limites!
      </DialogueBox>
    </AnimationOverlay>
  );
}

/** Cena do Rebirth: escurecimento → resumo → nova jornada → Rota 1. */
export function RebirthScene({
  pmGained,
  runNumber,
  skippable,
  onMidpoint,
  onDone,
}: {
  pmGained: number;
  runNumber: number;
  skippable: boolean;
  onMidpoint: () => void;
  onDone: () => void;
}) {
  const fast = reducedMotion();
  return (
    <AnimationOverlay
      label="Rebirth"
      className="cinematic rebirth-scene"
      expectedMs={fast ? 600 : 4000}
      hardDeadlineMs={fast ? 2500 : 7000}
      midpointMs={fast ? 200 : 1900}
      onMidpoint={onMidpoint}
      skippable={skippable}
      onDone={onDone}
    >
      <div className="rebirth-darken" aria-hidden="true" />
      <div className="rebirth-stars" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className={`rebirth-star rstar-${i}`}>✦</span>
        ))}
      </div>
      <div className="rebirth-dawn" aria-hidden="true">
        <span className="rebirth-sun" />
        <span className="rebirth-hills" />
      </div>
      <div className="rebirth-summary">
        <DialogueBox>
          <strong>Jornada {runNumber} concluída.</strong>
          <br />+{pmGained} PM · Pokédex, shinies, insígnias, Mega Stones e talentos
          permanecem com você.
        </DialogueBox>
      </div>
      <p className="rebirth-new-journey title-font">Uma nova jornada começa…</p>
    </AnimationOverlay>
  );
}

// --- Árvore de Talentos: mapa de jornada com fogueira central ---

const BRANCH_ANGLE: Record<string, number> = {
  impeto: -90,
  estrada: 0,
  colecao: 90,
  mochila: 180,
};

function nodePosition(def: TalentDef): { x: number; y: number } {
  const angle = ((BRANCH_ANGLE[def.branch] + (def.tier % 2 === 0 ? 14 : -14)) * Math.PI) / 180;
  const radius = 62 + def.tier * 58;
  return { x: 320 + Math.cos(angle) * radius, y: 260 + Math.sin(angle) * radius };
}

function TalentTree({ state }: { state: GameState }) {
  const buyTalent = useGameStore((s) => s.buyTalent);
  const setActiveKeystone = useGameStore((s) => s.setActiveKeystone);
  const respecTalents = useGameStore((s) => s.respecTalents);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const [burstId, setBurstId] = useState<string | null>(null);
  const drag = useRef<{ startX: number; startY: number; x: number; y: number } | null>(null);
  // Marco 3.1: câmera com limites — a árvore nunca se perde fora da tela.
  const clampView = (v: { scale: number; x: number; y: number }) => ({
    scale: Math.min(1.8, Math.max(0.6, v.scale)),
    x: Math.min(280, Math.max(-280, v.x)),
    y: Math.min(220, Math.max(-220, v.y)),
  });
  const selected = selectedId ? talentById(selectedId) : null;
  // Revisão 14 — roda do mouse sobre o mapa dá zoom SEM scrollar a
  // página/painel. O onWheel do React é passivo (preventDefault não
  // segura o scroll), então o listener é nativo e não-passivo.
  const mapRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setView((v) => clampView({ ...v, scale: v.scale + (e.deltaY < 0 ? 0.1 : -0.1) }));
    };
    map.addEventListener('wheel', onWheel, { passive: false });
    return () => map.removeEventListener('wheel', onWheel);
    // clampView é puro e estável o bastante; listener montado 1x.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connections = useMemo(
    () =>
      TALENTS.filter((t) => t.tier > 1).map((t) => {
        const prev = TALENTS.find((p) => p.branch === t.branch && p.tier === t.tier - 1)!;
        return { from: nodePosition(prev), to: nodePosition(t), owned: state.talents.includes(t.id) };
      }),
    [state.talents],
  );

  return (
    <div className="talent-tree-wrap">
      <div className="talent-tree-tools">
        <button type="button" onClick={() => setView((v) => clampView({ ...v, scale: v.scale + 0.2 }))}>
          Zoom +
        </button>
        <button type="button" onClick={() => setView((v) => clampView({ ...v, scale: v.scale - 0.2 }))}>
          Zoom −
        </button>
        <button type="button" onClick={() => setView({ scale: 1, x: 0, y: 0 })}>
          Centralizar na Fogueira
        </button>
        <span className="panel-sub">arraste, use a roda do mouse ou as setas do teclado</span>
      </div>
      <div
        ref={mapRef}
        className="talent-map"
        role="group"
        aria-label="Mapa da árvore de talentos"
        onPointerDown={(e) => {
          drag.current = { startX: e.clientX, startY: e.clientY, x: view.x, y: view.y };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          setView((v) =>
            clampView({
              ...v,
              x: drag.current!.x + (e.clientX - drag.current!.startX),
              y: drag.current!.y + (e.clientY - drag.current!.startY),
            }),
          );
        }}
        tabIndex={0}
        onKeyDown={(e) => {
          const step = 36;
          if (e.key === 'ArrowLeft') setView((v) => clampView({ ...v, x: v.x + step }));
          else if (e.key === 'ArrowRight') setView((v) => clampView({ ...v, x: v.x - step }));
          else if (e.key === 'ArrowUp') setView((v) => clampView({ ...v, y: v.y + step }));
          else if (e.key === 'ArrowDown') setView((v) => clampView({ ...v, y: v.y - step }));
          else if (e.key === '+' || e.key === '=') setView((v) => clampView({ ...v, scale: v.scale + 0.2 }));
          else if (e.key === '-') setView((v) => clampView({ ...v, scale: v.scale - 0.2 }));
          else if (e.key === '0') setView({ scale: 1, x: 0, y: 0 });
          else return;
          e.preventDefault();
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerLeave={() => {
          drag.current = null;
        }}
      >
        <div
          className="talent-map-inner"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        >
          <svg className="talent-lines" viewBox="0 0 640 520" aria-hidden="true">
            {connections.map((line, i) => (
              <line
                key={i}
                x1={line.from.x}
                y1={line.from.y}
                x2={line.to.x}
                y2={line.to.y}
                className={line.owned ? 'talent-line is-owned' : 'talent-line'}
              />
            ))}
          </svg>
          <div className="talent-campfire" aria-hidden="true">
            <span className="campfire-glow" />
            <span className="campfire-flame" />
            <span className="campfire-logs" />
            <span className="campfire-label">acampamento</span>
          </div>
          {TALENT_BRANCHES.map((branch) => {
            const first = TALENTS.find((t) => t.branch === branch.id && t.tier === 4)!;
            const pos = nodePosition(first);
            return (
              <span
                key={branch.id}
                className="talent-branch-label title-font"
                style={{ left: pos.x, top: pos.y + 34 }}
              >
                {branch.name}
              </span>
            );
          })}
          {TALENTS.map((def) => {
            const pos = nodePosition(def);
            const status = talentState(state, def.id);
            const isActiveKeystone = state.activeKeystone === def.id;
            return (
              <button
                key={def.id}
                type="button"
                className={`talent-node is-${status} ${def.keystone ? 'is-keystone' : ''} ${
                  isActiveKeystone ? 'is-active-keystone' : ''
                } ${selectedId === def.id ? 'is-selected' : ''}`}
                style={{ left: pos.x, top: pos.y }}
                aria-label={`${def.name} — ${status === 'owned' ? 'comprado' : status === 'available' ? `disponível por ${talentCost(def.id)} PM` : 'bloqueado'}${isActiveKeystone ? ', Keystone ativo' : ''}`}
                onClick={() => setSelectedId(def.id)}
              >
                <span aria-hidden="true">{def.icon}</span>
                {burstId === def.id && (
                  <span className="talent-burst" aria-hidden="true">
                    {Array.from({ length: 8 }, (_, i) => (
                      <span key={i} className={`talent-spark tspark-${i}`}>✦</span>
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {selected ? (
        <DialogueBox>
          <strong>
            {selected.icon} {selected.name}
            {selected.keystone ? ' · Keystone' : ''} — {talentCost(selected.id)} PM
          </strong>
          <p>{selected.description}</p>
          <p className="panel-hint">
            {talentState(state, selected.id) === 'owned'
              ? state.activeKeystone === selected.id
                ? 'Keystone ativo nesta run.'
                : 'Comprado.'
              : talentState(state, selected.id) === 'available'
                ? `Disponível. Você tem ${state.masterPoints} PM.`
                : 'Bloqueado: compre o nó anterior do ramo.'}
          </p>
          <div className="modal-actions">
            {talentState(state, selected.id) === 'available' && (
              <CommandButton
                disabled={state.masterPoints < talentCost(selected.id)}
                onClick={() => {
                  buyTalent(selected.id);
                  setBurstId(selected.id);
                  setTimeout(() => setBurstId(null), 1100);
                }}
              >
                Comprar por {talentCost(selected.id)} PM
              </CommandButton>
            )}
            {selected.keystone &&
              hasTalent(state, selected.id) &&
              state.activeKeystone !== selected.id && (
                <CommandButton
                  disabled={!state.betweenRuns}
                  onClick={() => setActiveKeystone(selected.id)}
                >
                  {state.betweenRuns ? 'Ativar este Keystone' : 'Keystone troca só entre runs'}
                </CommandButton>
              )}
          </div>
        </DialogueBox>
      ) : (
        <p className="panel-hint">
          Toque num nó do mapa. 16 talentos, 60 PM no total — 1 Keystone ativo por run.
        </p>
      )}
      <div className="modal-actions">
        <CommandButton disabled={!state.betweenRuns || state.talents.length === 0} onClick={respecTalents}>
          {state.betweenRuns ? 'Respec grátis (devolve os PM)' : 'Respec liberado entre runs'}
        </CommandButton>
      </div>
    </div>
  );
}

// --- Painel Progresso: pedras, talentos, automação e Rebirth ---

export function ProgressPanel({
  state,
  onRebirthRequest,
}: {
  state: GameState;
  onRebirthRequest: () => void;
}) {
  const claimStone = useGameStore((s) => s.claimStone);
  const challengeStone = useGameStore((s) => s.challengeStone);
  const selectMegaStone = useGameStore((s) => s.selectMegaStone);
  const beginRun = useGameStore((s) => s.beginRun);
  const setTargetSpecies = useGameStore((s) => s.setTargetSpecies);
  const setOfflineFocus = useGameStore((s) => s.setOfflineFocus);
  const savePreset = useGameStore((s) => s.savePreset);
  const loadPreset = useGameStore((s) => s.loadPreset);
  const togglePiloto = useGameStore((s) => s.togglePiloto);
  const setMartSettings = useGameStore((s) => s.setMartSettings);
  const setAutoCaptureSettings = useGameStore((s) => s.setAutoCaptureSettings);
  const partnerMember = state.team[state.partnerIndex];

  return (
    <div className="panel">
      <div className="panel-head">
        <h2 className="title-font">Progresso</h2>
        <span className="panel-sub tabular">
          {state.masterPoints} PM · Jornada {state.runNumber}
          {state.keyStone ? ' · Key Stone ✓' : ''}
        </span>
      </div>

      {state.betweenRuns && (
        <DialogueBox>
          <strong>Entre jornadas.</strong> Ajuste talentos e o Keystone ativo com calma —
          respec é grátis agora e trava quando a jornada começar.
          <div className="modal-actions">
            <CommandButton onClick={beginRun}>Começar jornada {state.runNumber}</CommandButton>
          </div>
        </DialogueBox>
      )}

      <h3 className="title-font panel-subtitle">
        Mega Stones {state.megaStones.length}/17
      </h3>
      {!state.keyStone && (
        <p className="panel-hint">
          Pedras misteriosas podem aparecer antes da Key Stone. O Sr. Fuji a entrega na
          4ª insígnia, junto da pedra do seu inicial.
        </p>
      )}
      <div className="stone-grid">
        {MEGA_STONES.map((stone) => {
          const owned = state.megaStones.includes(stone.id);
          const action = stoneAction(state, stone.id);
          const partnerCanUse = partnerMember?.speciesId === stone.speciesId;
          return (
            <article key={stone.id} className={`stone-card ${owned ? 'is-owned' : 'is-locked'}`}>
              <PokemonSprite
                speciesId={stone.megaSpriteId}
                silhouette={!owned}
                size={64}
                alt={owned ? stone.megaName : 'Mega misteriosa'}
              />
              <strong>{owned ? stone.name : '???'}</strong>
              <span>
                {owned
                  ? `${stone.megaName} · ${speciesById(stone.speciesId).name}`
                  : action.detail}
              </span>
              {owned && partnerCanUse && state.keyStone && (
                <button
                  type="button"
                  className="filter-chip"
                  disabled={state.selectedMegaStone === stone.id}
                  onClick={() => selectMegaStone(stone.id)}
                >
                  {state.selectedMegaStone === stone.id ? 'Equipada no parceiro' : 'Equipar no parceiro'}
                </button>
              )}
              {!owned && action.kind === 'challenge' && (
                <button type="button" className="filter-chip" onClick={() => challengeStone(stone.id)}>
                  {action.label} — {action.detail}
                </button>
              )}
              {!owned && (action.kind === 'claim' || action.kind === 'shop' || action.kind === 'free' || action.kind === 'fuji') && (
                <button type="button" className="filter-chip" onClick={() => claimStone(stone.id)}>
                  {action.label}
                </button>
              )}
              {!owned && action.kind === 'locked' && <span className="stone-locked-label">{action.label}</span>}
            </article>
          );
        })}
      </div>

      <h3 className="title-font panel-subtitle">Árvore de Talentos</h3>
      <TalentTree state={state} />

      {(hasTalent(state, 'brilho-familiar') || keystoneActive(state, 'lenda-viva') || hasTalent(state, 'isca-da-rota') || hasTalent(state, 'registro-vivo')) && (
        <div className="menu-section">
          <h3 className="title-font panel-subtitle">Contadores da jornada</h3>
          {hasTalent(state, 'registro-vivo') && (
            <p className="panel-hint">
              Registro Vivo (pity de captura):{' '}
              {Object.entries(state.capturePity)
                .filter(([, count]) => count > 0)
                .map(([id, count]) => `${speciesById(Number(id)).name} ${count}`)
                .join(' · ') || 'nenhuma espécie acumulando ainda'}
              . Captura garantida no teto ({BALANCE.talents.capturePityCommon} comum /{' '}
              {BALANCE.talents.capturePityRare} rara).
            </p>
          )}
          {hasTalent(state, 'brilho-familiar') && (
            <>
              <p className="panel-hint">
                Brilho Familiar: pity de shiny {Math.min(Math.max(0, Math.floor(state.shinyPityDefeats) || 0), BALANCE.talents.shinyPityCapDefeats)}/
                {BALANCE.talents.shinyPityCapDefeats} derrotas
                {state.shinyEscapeMark &&
                  ` · shiny marcado reaparece em ${state.shinyEscapeMark.encountersLeft} encontros`}
              </p>
              <SegmentedBar
                fraction={Math.max(0, state.shinyPityDefeats || 0) / BALANCE.talents.shinyPityCapDefeats}
                color="var(--yellow)"
              />
            </>
          )}
          {keystoneActive(state, 'lenda-viva') && (
            <p className="panel-hint">
              Lenda Viva: {Math.max(0, state.runSpeciesCaught.length) % BALANCE.talents.lendaSpeciesPerCandy}/
              {BALANCE.talents.lendaSpeciesPerCandy} espécies distintas nesta run para o próximo
              Rare Candy ({state.runSpeciesCaught.length} no total da run).
            </p>
          )}
          {hasTalent(state, 'isca-da-rota') && (
            <label className="toggle-row">
              Isca da Rota — alvo:
              <select
                value={state.targetSpeciesId ?? ''}
                onChange={(e) =>
                  setTargetSpecies(e.target.value ? Number(e.target.value) : null)
                }
                aria-label="Espécie alvo da Isca da Rota"
              >
                <option value="">nenhum</option>
                {state.dexSeen
                  .filter((id) => id <= 151)
                  .map((id) => (
                    <option key={id} value={id}>
                      {speciesById(id).name}
                    </option>
                  ))}
              </select>
              {state.targetSpeciesId && (
                <span className="tabular">{state.targetEncounters} encontros com o alvo</span>
              )}
            </label>
          )}
        </div>
      )}

      {(hasTalent(state, 'foco-da-equipe') ||
        hasTalent(state, 'equipe-pronta') ||
        hasTalent(state, 'piloto-de-rota') ||
        hasTalent(state, 'mart-expresso') ||
        keystoneActive(state, 'rotina-de-mestre')) && (
        <div className="menu-section">
          <h3 className="title-font panel-subtitle">Automação conquistada</h3>
          {hasTalent(state, 'foco-da-equipe') && (
            <label className="toggle-row">
              Foco offline:
              <select
                value={state.offlineFocus}
                onChange={(e) => setOfflineFocus(e.target.value as GameState['offlineFocus'])}
                aria-label="Foco offline"
              >
                <option value="money">₽</option>
                <option value="xp">XP</option>
                <option value="capture">Capturas</option>
              </select>
            </label>
          )}
          {hasTalent(state, 'equipe-pronta') && (
            <div className="modal-actions">
              {[0, 1].map((slot) => (
                <span key={slot} className="preset-actions">
                  <CommandButton onClick={() => savePreset(slot)}>Salvar preset {slot + 1}</CommandButton>
                  <CommandButton disabled={!state.teamPresets[slot]} onClick={() => loadPreset(slot)}>
                    Usar preset {slot + 1}
                  </CommandButton>
                </span>
              ))}
            </div>
          )}
          {hasTalent(state, 'piloto-de-rota') && (
            <label className="toggle-row">
              <input type="checkbox" checked={state.pilotoEnabled} onChange={togglePiloto} />
              Piloto de Rota ligado (sobe rotas fáceis, para antes de chefe e shiny)
            </label>
          )}
          {hasTalent(state, 'mart-expresso') && (
            <label className="toggle-row">
              Mart Expresso — manter Pokébolas:
              <input
                type="number"
                min={0}
                value={state.martTarget}
                aria-label="Estoque alvo de Pokébolas"
                onChange={(e) => setMartSettings(Number(e.target.value), state.martSpendCap)}
              />
              teto ₽/run:
              <input
                type="number"
                min={0}
                value={state.martSpendCap}
                aria-label="Teto de gasto do Mart Expresso"
                onChange={(e) => setMartSettings(state.martTarget, Number(e.target.value))}
              />
              <span className="tabular">gasto ₽ {formatMoney(state.martSpentThisRun)}</span>
            </label>
          )}
          {keystoneActive(state, 'rotina-de-mestre') && (
            <label className="toggle-row">
              Auto-captura de registrados — bola:
              <select
                value={state.autoCaptureBall}
                aria-label="Bola da auto-captura"
                onChange={(e) =>
                  setAutoCaptureSettings(
                    e.target.value as GameState['autoCaptureBall'],
                    state.autoCaptureSpendCap,
                  )
                }
              >
                <option value="poke-ball">Pokébola</option>
                <option value="great-ball">Great Ball</option>
                <option value="ultra-ball">Ultra Ball</option>
              </select>
              teto ₽/run:
              <input
                type="number"
                min={0}
                value={state.autoCaptureSpendCap}
                aria-label="Teto de gasto da auto-captura"
                onChange={(e) =>
                  setAutoCaptureSettings(state.autoCaptureBall, Number(e.target.value))
                }
              />
              <span className="tabular">gasto ₽ {formatMoney(state.autoCaptureSpentThisRun)}</span>
            </label>
          )}
        </div>
      )}

      <div className="menu-section">
        <h3 className="title-font panel-subtitle">Rebirth</h3>
        {prestigeAvailable(state) ? (
          <DialogueBox>
            <p>
              <strong>Você venceu a Liga nesta jornada.</strong> Renascer rende{' '}
              <strong>{prestigeReward(state)} PM</strong> para a árvore de talentos.
            </p>
            <p>
              <strong>Reseta:</strong> ₽, rota, níveis do time e itens da mochila.
              <br />
              <strong>Fica para sempre:</strong> Pokédex, shinies, registro de insígnias,
              Mega Stones, Key Stone, PM e talentos.
            </p>
            <div className="modal-actions">
              <CommandButton onClick={onRebirthRequest}>Renascer por {prestigeReward(state)} PM</CommandButton>
            </div>
          </DialogueBox>
        ) : (
          <p className="panel-hint">
            O Rebirth abre depois de vencer a Liga — é opcional, nunca necessário para
            passar de ginásio. Nada fica trancado atrás de PM.
          </p>
        )}
      </div>
    </div>
  );
}
