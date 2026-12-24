import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { APP_VERSION } from '../config/version';
import { spriteUrl } from '../config/spriteBase';
import { BALANCE, clickDamage, clickUpgradeCost, memberDps, partnerMaxHp, rouletteBatchCost, xpForNextLevel } from '../config/balance';
import { nextSlotCost, priceOf, rouletteCostStage, rouletteDayKey, rouletteFreeReady } from '../core/economy';
import { teamAutoDamageUnlocked } from '../core/engine';
import { prestigeAvailable, prestigeReward } from '../core/prestige';
import type { GameState } from '../core/types';
import { BALL_IDS, ITEMS, itemById, type BallId } from '../data/items';
import { IMPROVEMENTS } from '../data/improvements';
import { isLevitating } from '../data/levitation';
import { MEGA_STONES, stonesForSpecies } from '../data/mega';
import { SPECIES, speciesById } from '../data/pokemon';
import { GYM_STAGES, STAGES, stageByIndex } from '../data/routes';
import { celebrateWithConfetti, isRareRoulettePrize } from '../fx/juice';
import { exportSave, previewImportResult } from '../platform/savefile';
import { useGameStore } from '../store/gameStore';
import { formatDecimal, formatMoney } from './format';
import { MegaCinematic } from './progression';
import { useNowMs } from './useNow';
import {
  CommandButton,
  DialogueBox,
  ItemIcon,
  MenuIcon,
  PokemonSprite,
  SegmentedBar,
  TypeChip,
  UiSprite,
} from './components';

/** Painéis dos menus (equipe, mochila/loja, Pokédex, roleta, jornada, menu). */

function memberDpsLabel(speciesId: number, level: number, shiny: boolean): string {
  return formatDecimal(memberDps(speciesById(speciesId).power, level, shiny));
}

function TeamPanelView({ state }: { state: GameState }) {
  const setPartner = useGameStore((s) => s.setPartner);
  const swapWithBox = useGameStore((s) => s.swapWithBox);
  const bringFromBox = useGameStore((s) => s.bringFromBox);
  const autoTeam = useGameStore((s) => s.autoTeam);
  const buySlot = useGameStore((s) => s.buySlot);
  const applyItem = useGameStore((s) => s.useItem);
  const [selected, setSelected] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuView, setMenuView] = useState<'menu' | 'dados' | 'apelido' | 'trocar' | 'item'>('menu');
  const [nicknameDraft, setNicknameDraft] = useState('');
  const renameMember = useGameStore((s) => s.renameMember);
  const pendingFocusIndex = useRef<number | null>(null);
  const slotCost = nextSlotCost(state);
  const selectedIndex = state.team.length ? Math.min(selected, state.team.length - 1) : 0;
  const selectedMember = state.team[selectedIndex];
  const selectedSpecies = selectedMember ? speciesById(selectedMember.speciesId) : null;

  useEffect(() => {
    const index = pendingFocusIndex.current;
    if (index === null) return;
    pendingFocusIndex.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    document
      .querySelector<HTMLButtonElement>(`[data-team-select-index="${index}"]`)
      ?.focus();
  }, [state.team, state.box]);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2 className="title-font">Equipe</h2>
        <span className="panel-sub">
          {state.team.length}/{state.slotsUnlocked} slots · {teamAutoDamageUnlocked(state) ? 'o time ataca sozinho' : 'capture 1 Pokémon p/ dano automático'}
        </span>
      </div>
      <div className="team-list" role="group" aria-label="Selecionar membro do time para troca com a Caixa">
        {state.team.map((member, index) => {
          const species = speciesById(member.speciesId);
          const evo = species.evolution;
          const stoneReady = evo?.kind === 'item' && (state.inventory[evo.itemId] ?? 0) > 0;
          return (
            <article
              key={`${member.speciesId}-${index}`}
              className={`member-card ${index === state.partnerIndex ? 'is-partner' : ''} ${index === selectedIndex ? 'is-selected' : ''}`}
              onClick={() => { setSelected(index); setMenuOpen(true); setMenuView('menu'); }}
            >
              <button
                type="button"
                className="member-select"
                data-team-select-index={index}
                aria-pressed={index === selectedIndex}
                aria-label={`Selecionar ${species.name}, nível ${member.level}${member.shiny ? ', shiny' : ''}${index === state.partnerIndex ? ', parceiro' : ''}, para troca com a Caixa`}
                onClick={() => setSelected(index)}
              >
              <MenuIcon speciesId={member.speciesId} size={56} />
              <span className="member-info">
                <strong>
                  {member.nickname || species.name}
                  {member.shiny && <span className="shiny-mark"> ✦</span>}
                  {index === state.partnerIndex && <span className="partner-tag">PARCEIRO</span>}
                </strong>
                <span className="member-meta">
                  Nv {member.level} · {teamAutoDamageUnlocked(state) ? `DPS ${memberDpsLabel(member.speciesId, member.level, member.shiny)}` : 'DPS bloqueado'}
                </span>
                <span className="party-hp-row">
                  <span className="party-hp-label">PS</span>
                  <span className="party-hp-bar" aria-hidden="true"><i /></span>
                  <span className="tabular">{partnerMaxHp(member.level, species.power)}/{partnerMaxHp(member.level, species.power)}</span>
                </span>
                <span className="type-row">
                  {species.types.map((t) => (
                    <TypeChip key={t} type={t} />
                  ))}
                </span>
                <SegmentedBar
                  fraction={member.xp / xpForNextLevel(member.level)}
                  color="var(--blue)"
                />
                {evo?.kind === 'level' && (
                  <span className="member-hint">
                    Evolui para {speciesById(evo.toId).name} no Nv {evo.level}
                  </span>
                )}
                {evo?.kind === 'item' && (
                  <span className="member-hint">
                    Evolui para {speciesById(evo.toId).name} com {itemById(evo.itemId).name}
                  </span>
                )}
              </span>
              </button>
              <div className="member-actions">
                {index !== state.partnerIndex && (
                  <CommandButton aria-label={`Tornar ${species.name} o parceiro`} onClick={() => setPartner(index)}>Parceiro</CommandButton>
                )}
                {stoneReady && evo?.kind === 'item' && (
                  <CommandButton aria-label={`Evoluir ${species.name} com ${itemById(evo.itemId).name}`} onClick={() => applyItem(evo.itemId, index)}>Evoluir!</CommandButton>
                )}
                {(state.inventory['rare-candy'] ?? 0) > 0 && (
                  <CommandButton aria-label={`Usar Rare Candy em ${species.name} (restam ${state.inventory['rare-candy']})`} onClick={() => applyItem('rare-candy', index)}>
                    Candy ×{state.inventory['rare-candy']}
                  </CommandButton>
                )}
              </div>
            </article>
          );
        })}
        {Array.from({ length: Math.max(0, state.slotsUnlocked - state.team.length) }, (_, i) => (
          <div key={`empty-${i}`} className="member-card is-empty-slot" aria-hidden="true">
            <span className="empty-slot-ball" />
            <span>Slot vazio</span>
          </div>
        ))}
        {slotCost !== null && (
          <CommandButton
            className="slot-buy"
            disabled={state.money < slotCost}
            onClick={buySlot}
          >
            Abrir slot {state.slotsUnlocked + 1} do time —{' '}
            <span className={state.money < slotCost ? 'cost-unaffordable' : ''}>
              ₽ {formatMoney(slotCost)}
            </span>
          </CommandButton>
        )}
      </div>
      {state.eggs.length > 0 && (
        <div className="egg-mini-list">
          <h3 className="title-font column-title">Ovos</h3>
          {state.eggs.map((egg, i) => (
            <div
              key={i}
              className="egg-mini"
              role="group"
              aria-label={`Ovo, ${Math.floor(egg.stepsDone)} de ${egg.stepsNeeded} passos para chocar`}
            >
              <span className="item-icon-css item-icon-egg" aria-hidden="true" />
              <SegmentedBar fraction={egg.stepsDone / egg.stepsNeeded} color="var(--yellow)" />
              <span className="tabular" aria-hidden="true">
                {Math.floor(egg.stepsDone)}/{egg.stepsNeeded}
              </span>
            </div>
          ))}
        </div>
      )}
      {menuOpen && selectedMember && selectedSpecies && (
        <div className="party-context" role="menu" aria-label={`Ações para ${selectedMember.nickname || selectedSpecies.name}`}>
          <p className="party-context-question">O que fazer com {selectedMember.nickname || selectedSpecies.name}?</p>
          <div className="party-context-actions">
            <button type="button" onClick={() => setMenuView('dados')}>Dados</button>
            <button type="button" onClick={() => { setNicknameDraft(selectedMember.nickname ?? ''); setMenuView('apelido'); }}>Apelido</button>
            <button type="button" onClick={() => setMenuView('trocar')}>Trocar</button>
            <button type="button" onClick={() => setMenuView('item')}>Item</button>
            <button type="button" onClick={() => setMenuOpen(false)}>Sair</button>
          </div>
          {menuView === 'dados' && (
            <div className="summary-pills" aria-label="Resumo do Pokémon">
              <span className="summary-pill is-up">Poder {selectedSpecies.power}</span>
              <span className="summary-pill">DPS {memberDpsLabel(selectedMember.speciesId, selectedMember.level, selectedMember.shiny)}</span>
              <span className="summary-pill is-down">Captura {Math.round(selectedSpecies.captureChance * 100)}%</span>
              <span className="summary-pill">Item: Nenhum{selectedMember.shiny ? ' · ★ shiny' : ''}</span>
            </div>
          )}
          {menuView === 'apelido' && (
            <form className="nickname-form" onSubmit={(e) => { e.preventDefault(); renameMember(selected, nicknameDraft); setMenuView('menu'); }}>
              <label>
                Apelido (máx. 12)
                <input value={nicknameDraft} maxLength={12} onChange={(e) => setNicknameDraft(e.target.value)} placeholder={selectedSpecies.name} />
              </label>
              <button type="submit">Salvar</button>
              <button type="button" onClick={() => { renameMember(selected, ''); setNicknameDraft(''); }}>Limpar</button>
            </form>
          )}
          {menuView === 'trocar' && (
            <p className="panel-hint">
              {state.box.length === 0
                ? 'A Caixa está vazia: capture outro Pokémon para trocar.'
                : 'Toque num Pokémon da Caixa abaixo para trocar com o selecionado.'}
            </p>
          )}
          {menuView === 'item' && (
            <div className="party-context-actions">
              {(state.inventory['rare-candy'] ?? 0) > 0 ? (
                <button type="button" onClick={() => applyItem('rare-candy', selected)}>Rare Candy ×{state.inventory['rare-candy']}</button>
              ) : <span className="panel-hint">Nenhum item aplicável agora.</span>}
            </div>
          )}
        </div>
      )}
      <div className="panel-actions">
        <CommandButton onClick={autoTeam}>Equipar melhor time</CommandButton>
      </div>
      <h3 className="title-font panel-subtitle">Caixa ({state.box.length})</h3>
      {state.box.length === 0 ? (
        <p className="panel-empty">Capturados além dos slots ficam aqui, esperando a vez.</p>
      ) : (
        <div className="box-grid">
          {state.box.map((member, index) => {
            const species = speciesById(member.speciesId);
            const hasSlot = state.team.length < state.slotsUnlocked;
            const selectedSpecies = selectedMember ? speciesById(selectedMember.speciesId) : null;
            return (
              <button
                key={`${member.speciesId}-${index}`}
                type="button"
                className="box-member"
                aria-label={hasSlot || !selectedMember || !selectedSpecies
                  ? `Trazer ${species.name}, nível ${member.level}${member.shiny ? ', shiny' : ''}, da Caixa para o time`
                  : `Trocar ${species.name}, nível ${member.level}${member.shiny ? ', shiny' : ''}, da Caixa com ${selectedSpecies.name}, nível ${selectedMember.level}${selectedMember.shiny ? ', shiny' : ''}, do time`}
                onClick={(event) => {
                  if (document.activeElement === event.currentTarget) {
                    pendingFocusIndex.current = hasSlot ? state.team.length : selectedIndex;
                  }
                  if (hasSlot) bringFromBox(index);
                  else swapWithBox(selectedIndex, index);
                }}
              >
                <PokemonSprite speciesId={member.speciesId} shiny={member.shiny} size={48} alt="" />
                <span>
                  {species.name}
                  {member.shiny && ' ✦'}
                </span>
                <span className="member-meta">Nv {member.level}</span>
              </button>
            );
          })}
        </div>
      )}
      {!state.team.length && <DialogueBox>Escolha seu inicial para montar o time.</DialogueBox>}
    </div>
  );
}

/**
 * Tick de batalha troca `state` a cada 100 ms, mas Equipe/Box só lê as
 * fatias abaixo. Comparar só o que a tela mostra evita reconstruir uma
 * Box grande quando só HP/relógio/moeda irrelevante mudaram. Dinheiro e
 * inventário entram pelo efeito visível (consegue abrir slot? tem pedra/
 * Candy?), não pelo objeto inteiro: gastar Pokébola não re-renderiza a Box.
 */
function teamPanelPropsEqual(
  prev: { state: GameState },
  next: { state: GameState },
): boolean {
  const a = prev.state;
  const b = next.state;
  if (
    a.team !== b.team ||
    a.box !== b.box ||
    a.partnerIndex !== b.partnerIndex ||
    a.slotsUnlocked !== b.slotsUnlocked ||
    a.totalCaptures !== b.totalCaptures ||
    a.dexCaught !== b.dexCaught ||
    a.badges !== b.badges ||
    a.leagueWins !== b.leagueWins ||
    a.claimedGoals !== b.claimedGoals
  ) {
    return false;
  }
  const slotCost = nextSlotCost(b);
  if (slotCost !== null && (a.money < slotCost) !== (b.money < slotCost)) return false;
  if ((a.inventory['rare-candy'] ?? 0) !== (b.inventory['rare-candy'] ?? 0)) return false;
  for (const member of b.team) {
    const evo = speciesById(member.speciesId).evolution;
    if (
      evo?.kind === 'item' &&
      (a.inventory[evo.itemId] ?? 0) !== (b.inventory[evo.itemId] ?? 0)
    ) {
      return false;
    }
  }
  return true;
}

export const TeamPanel = memo(TeamPanelView, teamPanelPropsEqual);

export function BagPanel({ state }: { state: GameState }) {
  const buyItem = useGameStore((s) => s.buyItem);
  const buyClickUpgrade = useGameStore((s) => s.buyClickUpgrade);
  const buyImprovement = useGameStore((s) => s.buyImprovement);
  const applyItem = useGameStore((s) => s.useItem);
  const setBall = useGameStore((s) => s.setBall);
  const shopOpen = state.maxStageUnlocked >= BALANCE.unlocks.shopStage;
  const [bagTab, setBagTab] = useState<'loja' | 'itens' | 'pedras'>('loja');
  const upgradeCost = clickUpgradeCost(state.clickUpgradeLevel);
  const partnerMember = state.team[state.partnerIndex];
  const commonBallCount = BALL_IDS
    .filter((ball) => ball !== 'master-ball')
    .reduce((total, ball) => total + (state.inventory[ball] ?? 0), 0);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2 className="title-font"><UiSprite name="bag.png" className="panel-head-sprite" width={30} height={39} /> Mochila</h2>
        <span className="panel-sub">₽ {formatMoney(state.money)}</span>
      </div>
      <div className="bag-subtabs" role="tablist" aria-label="Seções da mochila">
        <button type="button" role="tab" aria-selected={bagTab === 'loja'} className={bagTab === 'loja' ? 'is-selected' : ''} onClick={() => setBagTab('loja')}>
          Loja / PokéMart
        </button>
        <button type="button" role="tab" aria-selected={bagTab === 'itens'} className={bagTab === 'itens' ? 'is-selected' : ''} onClick={() => setBagTab('itens')}>
          Itens
        </button>
        <button type="button" role="tab" aria-selected={bagTab === 'pedras'} className={bagTab === 'pedras' ? 'is-selected' : ''} onClick={() => setBagTab('pedras')}>
          Mega Stones {state.megaStones.length}/17
        </button>
      </div>
      {bagTab === 'loja' && (<>
      <h3 className="title-font panel-subtitle">Bola de captura</h3>
      <div className="ball-row" role="radiogroup" aria-label="Bola escolhida">
        {BALL_IDS.map((ball) => {
          const count = state.inventory[ball] ?? 0;
          return (
            <button
              key={ball}
              type="button"
              role="radio"
              aria-checked={state.selectedBall === ball}
              className={`ball-choice ${state.selectedBall === ball ? 'is-selected' : ''} ${count === 0 ? 'is-empty' : ''}`}
              disabled={count === 0}
              title={count === 0 ? 'Sem estoque — compre na PokéMart abaixo para selecionar' : undefined}
              onClick={() => setBall(ball as BallId)}
            >
              <ItemIcon itemId={ball} size={36} />
              <span>{itemById(ball).name}</span>
              <strong className="tabular">×{count}</strong>
            </button>
          );
        })}
      </div>
      <p className="panel-hint">
        A bola comum escolhida é arremessada a cada selvagem derrotado (e
        consumida). A Master Ball NUNCA sai sozinha: só no botão Capturar,
        com ela selecionada de propósito. Guarde para um lendário.
      </p>
      {commonBallCount === 0 && shopOpen && (
        <div className="panel-empty bag-no-balls" role="status">
          <p>Sem bolas comuns: a captura automática fica parada e a Master Ball continua guardada.</p>
          <button
            type="button"
            className="filter-chip"
            onClick={() => document.getElementById('bag-shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            Comprar bolas na PokéMart ↓
          </button>
        </div>
      )}

      <h3 id="bag-shop" className="title-font panel-subtitle">PokéMart</h3>
      {!shopOpen ? (
        <DialogueBox>
          A loja abre ao chegar em {stageByIndex(BALANCE.unlocks.shopStage).name}. Junte ₽ derrotando selvagens!
        </DialogueBox>
      ) : (
        <>
          <div className="item-list">
            <div className="item-row highlight">
              <span className="item-icon-css item-icon-upgrade" aria-hidden="true" />
              <div className="item-info">
                <strong>
                  Treino de clique Nv {state.clickUpgradeLevel}
                  {partnerMember &&
                    ` · dano ${formatDecimal(clickDamage(state.clickUpgradeLevel, partnerMember.level, speciesById(partnerMember.speciesId).power))}`}
                </strong>
                <span>+1 de dano por clique. Marcos dobram nos Nv 10/25/50/100.</span>
              </div>
              <CommandButton disabled={state.money < upgradeCost} onClick={buyClickUpgrade}>
                ₽ {formatMoney(upgradeCost)}
              </CommandButton>
            </div>
            {ITEMS.filter((item) => priceOf(state, item.id) > 0).map((item) => {
              const price = priceOf(state, item.id);
              return (
                <div key={item.id} className="item-row">
                  <ItemIcon itemId={item.id} />
                  <div className="item-info">
                    <strong>{item.name} <span className="tabular">×{state.inventory[item.id] ?? 0}</span></strong>
                    <span>{item.description}</span>
                  </div>
                  <div className="buy-buttons">
                    <CommandButton disabled={state.money < price} onClick={() => buyItem(item.id, 1)}>
                      ₽ {formatMoney(price)}
                    </CommandButton>
                    {item.kind === 'ball' && (
                      <CommandButton disabled={state.money < price * 10} onClick={() => buyItem(item.id, 10)}>
                        ×10
                      </CommandButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <h3 className="title-font panel-subtitle">Melhorias do mapa</h3>
          <div className="item-list">
            {IMPROVEMENTS.map((improvement) => {
              const owned = state.improvements.includes(improvement.id);
              const price = BALANCE.improvements[improvement.id].price;
              return (
                <div key={improvement.id} className="item-row">
                  <span className="improvement-sign" aria-hidden="true">{improvement.sign}</span>
                  <div className="item-info">
                    <strong>{improvement.name}</strong>
                    <span>{improvement.description}</span>
                  </div>
                  {owned ? (
                    <span className="owned-tag">CONSTRUÍDO</span>
                  ) : (
                    <CommandButton
                      disabled={state.money < price}
                      onClick={() => buyImprovement(improvement.id)}
                    >
                      ₽ {formatMoney(price)}
                    </CommandButton>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      </>)}
      {bagTab === 'itens' && (<>
      <h3 className="title-font panel-subtitle">Itens</h3>
      <div className="item-list">
        {ITEMS.filter((item) => item.kind !== 'ball').map((item) => {
          const count = state.inventory[item.id] ?? 0;
          if (count === 0) return null;
          const usable = ['x-attack', 'lucky-egg', 'egg', 'oran-berry', 'sacred-ash', 'rare-candy'].includes(item.id);
          const evoTarget =
            item.kind === 'stone'
              ? state.team.findIndex(
                  (m) => speciesById(m.speciesId).evolution?.kind === 'item' &&
                    (speciesById(m.speciesId).evolution as { itemId?: string }).itemId === item.id,
                )
              : -1;
          return (
            <div key={item.id} className="item-row">
              <ItemIcon itemId={item.id} />
              <div className="item-info">
                <strong>
                  {item.name} <span className="tabular">×{count}</span>
                </strong>
                <span>{item.description}</span>
              </div>
              {usable && (
                <CommandButton disabled={count === 0} onClick={() => applyItem(item.id)}>
                  Usar{item.id === 'rare-candy' ? ' no parceiro' : ''}
                </CommandButton>
              )}
              {item.kind === 'stone' && (
                <CommandButton
                  disabled={evoTarget < 0}
                  onClick={() => applyItem(item.id, evoTarget)}
                >
                  {evoTarget >= 0
                    ? `Evoluir ${speciesById(state.team[evoTarget].speciesId).name}!`
                    : 'Sem alvo no time'}
                </CommandButton>
              )}
            </div>
          );
        })}
      </div>

      {ITEMS.every((item) => item.kind === 'ball' || (state.inventory[item.id] ?? 0) === 0) && (
        <p className="panel-hint">Nenhum item na mochila ainda — compre na aba Loja / PokéMart.</p>
      )}
      </>)}
      {bagTab === 'pedras' && (<>
      <h3 className="title-font panel-subtitle">Mega Stones {state.megaStones.length}/17</h3>
      <p className="panel-hint">
        {state.keyStone
          ? 'Equipe a pedra do parceiro no botão Progresso, no topo e carregue o medidor Mega clicando.'
          : 'Pedras misteriosas podem vir antes da Key Stone (Sr. Fuji, 4ª insígnia).'}
      </p>
      <div className="item-list">
        {MEGA_STONES.map((stone) => {
          const owned = state.megaStones.includes(stone.id);
          return (
            <div key={stone.id} className="item-row">
              <PokemonSprite speciesId={stone.megaSpriteId} silhouette={!owned} size={44} alt={owned ? stone.megaName : 'Mega misteriosa'} />
              <div className="item-info">
                <strong>{owned ? stone.name : '???'}</strong>
                <span>{owned ? `${stone.megaName} · ${speciesById(stone.speciesId).name}` : stone.hint}</span>
              </div>
              {owned && <span className="owned-tag">NA MOCHILA</span>}
            </div>
          );
        })}
      </div>
      </>)}
    </div>
  );
}

type DexFilter = 'todos' | 'capturados' | 'vistos' | 'faltam' | 'shiny';

function DexPanelView({ state, onSelect }: { state: GameState; onSelect?: (speciesId: number) => void }) {
  const [filter, setFilter] = useState<DexFilter>('todos');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [page, setPage] = useState(0);

  const visible = useMemo(
    () =>
      SPECIES.filter((species) => species.id <= 151).filter((species) => {
        if (search && !species.name.toLowerCase().includes(search.toLowerCase())) return false;
        const caught = state.dexCaught.includes(species.id);
        const seen = state.dexSeen.includes(species.id);
        if (filter === 'capturados') return caught;
        if (filter === 'vistos') return seen && !caught;
        if (filter === 'faltam') return !caught;
        if (filter === 'shiny') return state.dexShiny.includes(species.id);
        return true;
      }),
    [filter, search, state.dexCaught, state.dexSeen, state.dexShiny],
  );


  const pageSize = 30;
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const paged = visible.slice(safePage * pageSize, safePage * pageSize + pageSize);
  return (
    <div className="panel dex-panel-gen3">
      <div className="panel-head dex-head-gen3">
        <h2 className="title-font">Pokédex</h2>
        <span className="dex-counters" aria-label="Contadores da Pokédex">
          <span>Vistos: {state.dexSeen.filter((id) => id <= 151).length}</span>
          <span>Capturados: {state.dexCaught.filter((id) => id <= 151).length}/151</span>
          <span>Shiny: {state.dexShiny.length} ✦</span>
        </span>
      </div>
      <div className="dex-controls">
        <input
          type="search"
          placeholder="Buscar espécie…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          aria-label="Buscar espécie"
        />
        <div className="filter-row" role="group" aria-label="Filtrar Pokédex">
          {(['todos', 'capturados', 'vistos', 'faltam', 'shiny'] as DexFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              className={`filter-chip ${filter === f ? 'is-selected' : ''}`}
              onClick={() => { setFilter(f); setPage(0); }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      {visible.length === 0 && (
        <div className="panel-empty" role="status">
          <p>Nenhuma espécie encontrada com essa busca/filtro.</p>
          {(search || filter !== 'todos') && (
            <button
              type="button"
              className="filter-chip"
              onClick={() => { setSearch(''); setFilter('todos'); setPage(0); }}
            >
              Limpar busca e filtro
            </button>
          )}
        </div>
      )}
      <div className="dex-grid">
        {paged.map((species) => {
          const caught = state.dexCaught.includes(species.id);
          const seen = state.dexSeen.includes(species.id);
          const shiny = state.dexShiny.includes(species.id);
          return (
            <button
              key={species.id}
              type="button"
              className={`dex-cell ${caught ? 'is-caught' : seen ? 'is-seen' : 'is-unknown'} ${selectedId === species.id ? 'is-selected' : ''}`}
              onClick={() => { setSelectedId(species.id); onSelect?.(species.id); }}
              aria-label={seen ? `${species.name}, número ${species.id}${caught ? ', capturado' : ', visto'}${shiny ? ', shiny' : ''}` : `Espécie desconhecida, número ${species.id}`}
              title={seen ? species.name : '???'}
            >
              <PokemonSprite
                speciesId={species.id}
                shiny={shiny}
                silhouette={!seen}
                size={52}
                alt={seen ? species.name : 'desconhecido'}
              />
              <span className="dex-name">
                {seen ? species.name : '???'}
                {shiny && ' ✦'}
              </span>
              <span className="dex-id">{caught && <UiSprite name="dex-caught-ball.png" className="dex-caught-sprite" width={14} height={14} />}#{String(species.id).padStart(3, '0')}</span>
            </button>
          );
        })}
      </div>
      {pageCount > 1 && (
        <nav className="dex-pagination" aria-label="Páginas da Pokédex">
          <button type="button" disabled={safePage <= 0} onClick={() => setPage(safePage - 1)}>‹ PG ANT</button>
          <span className="tabular">Página {safePage + 1}/{pageCount}</span>
          <button type="button" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>PG SEG ›</button>
        </nav>
      )}
    </div>
  );
}

/** Pokédex só depende da coleção registrada; HP/tick não remonta a grade. */
function dexPanelPropsEqual(
  prev: { state: GameState; onSelect?: (speciesId: number) => void },
  next: { state: GameState; onSelect?: (speciesId: number) => void },
): boolean {
  return (
    prev.onSelect === next.onSelect &&
    prev.state.dexSeen === next.state.dexSeen &&
    prev.state.dexCaught === next.state.dexCaught &&
    prev.state.dexShiny === next.state.dexShiny
  );
}

export const DexPanel = memo(DexPanelView, dexPanelPropsEqual);

/**
 * Tela de detalhe da Pokédex na ÁREA PRINCIPAL (palco/comandos), pedido
 * do Thiago: clicar na lista abre aqui — sprite grande animado e infos —
 * sem precisar subir o painel de volta. A lista continua montada ao
 * lado, então a posição de scroll dela não se perde. A batalha segue
 * rodando atrás (idle); voltar retoma a tela de batalha.
 */
export function DexDetailScreen({
  state,
  speciesId,
  onClose,
  onNavigate,
}: {
  state: GameState;
  speciesId: number;
  onClose: () => void;
  onNavigate: (speciesId: number) => void;
}) {
  const species = speciesById(speciesId);
  const seen = state.dexSeen.includes(species.id);
  const caught = state.dexCaught.includes(species.id);
  const hasShiny = state.dexShiny.includes(species.id);
  const [showShiny, setShowShiny] = useState(false);
  const shiny = hasShiny && showShiny;
  // Revisão 14 — Mega na Pokédex: SÓ visualização. Estado local, nada
  // é consumido, parceiro/Mega de batalha e save não são tocados.
  // Charizard/Mewtwo X/Y: vale a pedra possuída; se tiver as duas,
  // a escolha existente (selectedMegaStone) manda no padrão e a troca
  // aqui é só da prévia, sem gravar nada.
  const ownedStones = stonesForSpecies(species.id).filter((stone) =>
    state.megaStones.includes(stone.id),
  );
  const [previewStoneId, setPreviewStoneId] = useState<string | null>(null);
  const [megaOn, setMegaOn] = useState(false);
  const [megaCinematic, setMegaCinematic] = useState(false);
  // Trocar de Pokémon (anterior/próximo) volta à forma normal.
  const [detailSpeciesId, setDetailSpeciesId] = useState(speciesId);
  if (detailSpeciesId !== speciesId) {
    setDetailSpeciesId(speciesId);
    setPreviewStoneId(null);
    setMegaOn(false);
    setMegaCinematic(false);
    setShowShiny(false);
  }
  // Espécie ainda não vista não vaza Mega Stone/X/Y nem nome da forma.
  const previewStone = !seen ? null :
    ownedStones.find((stone) => stone.id === previewStoneId) ??
    ownedStones.find((stone) => stone.id === state.selectedMegaStone) ??
    ownedStones[0] ??
    null;
  const showMega = megaOn && previewStone !== null;
  const evolvesFrom = SPECIES.find((s) => s.evolution?.toId === species.id);
  const habitats = STAGES.filter((stage) => stage.spawnIds.includes(species.id));
  const profileAxes = [
    { label: 'Poder', value: Math.min(1, species.power / 60) },
    { label: 'Captura', value: Math.min(1, species.captureChance / 0.3) },
    { label: 'Raridade', value: species.legendary ? 1 : 1 - species.captureChance },
    { label: 'Evolução', value: species.evolution ? 0.65 : 1 },
    { label: 'Tipos', value: species.types.length / 2 },
    { label: 'Shiny', value: hasShiny ? 1 : 0.25 },
  ];
  const radarPoint = (value: number, index: number) => {
    const angle = (Math.PI * 2 * index) / profileAxes.length - Math.PI / 2;
    return `${80 + Math.cos(angle) * 58 * value},${80 + Math.sin(angle) * 58 * value}`;
  };
  const radarPolygon = profileAxes.map((axis, i) => radarPoint(axis.value, i)).join(' ');
  const radarGrid = profileAxes.map((_, i) => radarPoint(1, i)).join(' ');
  const evoText = !species.evolution
    ? 'Não evolui.'
    : species.evolution.kind === 'level'
      ? `Evolui para ${speciesById(species.evolution.toId).name} no Nv ${species.evolution.level}.`
      : `Evolui para ${speciesById(species.evolution.toId).name} com ${itemById(species.evolution.itemId).name}.`;
  return (
    <section className="dex-detail-screen" aria-label={`Pokédex: ${seen ? species.name : 'desconhecido'}`}>
      <div className="dex-detail-head">
        <button type="button" className="dex-detail-back" onClick={onClose}>
          ← Voltar à batalha
        </button>
        <span className="dex-detail-paused">Batalha pausada enquanto você lê</span>
        <span className="dex-detail-number tabular">
          #{String(species.id).padStart(3, '0')} / 151
        </span>
        <span className="dex-detail-nav">
          <button
            type="button"
            aria-label="Pokémon anterior"
            disabled={species.id <= 1}
            onClick={() => onNavigate(species.id - 1)}
          >
            ‹ Anterior
          </button>
          <button
            type="button"
            aria-label="Próximo Pokémon"
            disabled={species.id >= 151}
            onClick={() => onNavigate(species.id + 1)}
          >
            Próximo ›
          </button>
        </span>
      </div>
      <div className="dex-detail-body">
        <div className="dex-detail-sprite">
          <PokemonSprite
            speciesId={showMega ? previewStone.megaSpriteId : species.id}
            shiny={shiny}
            silhouette={!seen}
            size={264}
            alt={showMega ? previewStone.megaName : seen ? species.name : 'desconhecido'}
            animated={seen}
            anchored
            className={`${showMega ? 'mega-contour-glow' : ''} ${
              isLevitating(showMega ? previewStone.megaSpriteId : species.id)
                ? 'is-levitating'
                : 'is-grounded'
            }`}
          />
          <span className="dex-detail-platform" aria-hidden="true" />
          {seen && previewStone && !megaOn && (
            <button
              type="button"
              className="dex-mega-toggle"
              onClick={() => setMegaCinematic(true)}
            >
              ✦ Mega Evoluir ({previewStone.name})
            </button>
          )}
          {seen && previewStone && megaOn && (
            <button
              type="button"
              className="dex-mega-toggle is-on"
              onClick={() => setMegaOn(false)}
            >
              Desativar Mega
            </button>
          )}
          {seen && ownedStones.length > 1 && (
            <span className="dex-mega-stones" role="group" aria-label="Escolher Mega Stone da prévia">
              {ownedStones.map((stone) => (
                <button
                  key={stone.id}
                  type="button"
                  aria-pressed={previewStone?.id === stone.id}
                  className={previewStone?.id === stone.id ? 'is-selected' : ''}
                  onClick={() => setPreviewStoneId(stone.id)}
                >
                  {stone.name}
                </button>
              ))}
            </span>
          )}
          {hasShiny && (
            <button
              type="button"
              className={`dex-shiny-toggle ${showShiny ? 'is-on' : ''}`}
              onClick={() => setShowShiny((v) => !v)}
            >
              {showShiny ? '✦ Shiny' : 'Ver shiny ✦'}
            </button>
          )}
        </div>
        <div className="dex-detail-info">
          <h2 className="title-font dex-detail-name">
            {showMega ? previewStone.megaName : seen ? species.name : '???'}
            {species.legendary && seen && !showMega ? ' · Lendário' : ''}
            {hasShiny ? ' ✦' : ''}
          </h2>
          {seen ? (
            <span className="type-row">
              {(showMega ? previewStone.megaTypes : species.types).map((t) => (
                <TypeChip key={t} type={t} />
              ))}
            </span>
          ) : (
            <span className="dex-detail-unknown">Tipo desconhecido</span>
          )}
          {seen && (
            <>
              <div className="summary-pills dex-summary-pills" aria-label="Características">
                <span className="summary-pill is-up">Poder {species.power}</span>
                <span className="summary-pill is-down">Captura {Math.round(species.captureChance * 100)}%</span>
                <span className="summary-pill">Item: {previewStone ? previewStone.name : 'Nenhum'}</span>
                {hasShiny && <span className="summary-pill is-star">★ shiny registrado</span>}
              </div>
              <figure className="stat-radar" aria-label="Radar de perfil da espécie">
                <svg viewBox="0 0 160 160" role="img" aria-label={profileAxes.map((a) => `${a.label} ${Math.round(a.value * 100)}%`).join(', ')}>
                  <polygon points={radarGrid} className="radar-grid" />
                  <polygon points={radarPolygon} className="radar-shape" />
                  {profileAxes.map((axis, i) => {
                    const [x, y] = radarPoint(1.18, i).split(',').map(Number);
                    return <text key={axis.label} x={x} y={y} textAnchor="middle" dominantBaseline="middle">{axis.label}</text>;
                  })}
                </svg>
                <figcaption>Perfil derivado dos dados do jogo</figcaption>
              </figure>
            </>
          )}
          <dl className="dex-detail-facts">
            <div>
              <dt>Status</dt>
              <dd>{caught ? 'Capturado!' : seen ? 'Visto, ainda não capturado.' : 'Ainda não encontrado em Kanto.'}</dd>
            </div>
            <div>
              <dt>Chance base de captura</dt>
              <dd>{seen ? `${Math.round(species.captureChance * 100)}%` : '???'}</dd>
            </div>
            <div>
              <dt>Evolução</dt>
              <dd>
                {seen ? evoText : '???'}
                {seen && evolvesFrom ? ` Vem de ${evolvesFrom.name}.` : ''}
              </dd>
            </div>
            <div>
              <dt>Onde aparece selvagem</dt>
              <dd>
                {habitats.length > 0
                  ? habitats
                      .map((stage) =>
                        stage.kind === 'route' || stage.kind === 'bonus'
                          ? stage.name
                          : `entorno de ${stage.name}`,
                      )
                      .join(' · ')
                  : 'Não aparece selvagem — evolua ou receba de presente.'}
              </dd>
            </div>
            {previewStone && (
              <div>
                <dt>Mega Stone</dt>
                <dd>
                  Você tem {ownedStones.map((stone) => stone.name).join(' e ')} — use
                  Mega Evoluir para ver {previewStone.megaName} aqui na Pokédex
                  (só visualização, não gasta nada).
                </dd>
              </div>
            )}
            {hasShiny && (
              <div>
                <dt>Shiny</dt>
                <dd>Você já registrou a forma shiny ✦ desta espécie.</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
      {state.team.length > 0 && (
        <nav className="dex-party-strip" aria-label="Seu time">
          {state.team.map((member, index) => (
            <button
              key={`${member.speciesId}-${index}`}
              type="button"
              className={member.speciesId === species.id ? 'is-selected' : ''}
              onClick={() => onNavigate(member.speciesId)}
              title={member.nickname || speciesById(member.speciesId).name}
            >
              <PokemonSprite speciesId={member.speciesId} shiny={member.shiny} size={40} alt="" />
              <span>{member.nickname || speciesById(member.speciesId).name}</span>
            </button>
          ))}
        </nav>
      )}
      {megaCinematic && previewStone && (
        <MegaCinematic
          speciesId={species.id}
          megaSpriteId={previewStone.megaSpriteId}
          megaName={previewStone.megaName}
          shiny={shiny}
          skippable
          onDone={() => {
            setMegaCinematic(false);
            setMegaOn(true);
          }}
        />
      )}
    </section>
  );
}

type RouletteVisual = { color: string; dark: string; icon?: string; glyph?: string; short: string };

const ROULETTE_VISUALS: Record<string, RouletteVisual> = {
  money: { color: '#f8d030', dark: '#a16207', glyph: '₽', short: '₽' },
  damage: { color: '#e3350d', dark: '#7f1d1d', icon: 'items/x-attack.png', short: 'Dano' },
  'money-buff': { color: '#f59e0b', dark: '#92400e', icon: 'items/amulet-coin.png', short: '₽ 2×' },
  balls: { color: '#2a75bb', dark: '#123c69', icon: 'items/great-ball.png', short: 'Great' },
  candy: { color: '#58c854', dark: '#166534', icon: 'items/rare-candy.png', short: 'Candy' },
  egg: { color: '#f7ead0', dark: '#8a6d3b', icon: 'items/lucky-egg.png', short: 'Ovo' },
  shiny: { color: '#facc15', dark: '#854d0e', glyph: '✦', short: 'Shiny' },
  'x-attack': { color: '#f85838', dark: '#7f1d1d', icon: 'items/x-attack.png', short: 'X-Atk ×2' },
  'money-jackpot': { color: '#a855f7', dark: '#581c87', glyph: '₽₽', short: 'Bônus 3×' },
  'master-ball': { color: '#7c3aed', dark: '#2e1065', icon: 'items/master-ball.png', short: 'Master' },
};

function rouletteVisual(id: string): RouletteVisual {
  return ROULETTE_VISUALS[id] ?? { color: '#94a3b8', dark: '#334155', glyph: '?', short: id };
}

function polar(cx: number, cy: number, radius: number, degrees: number) {
  const rad = ((degrees - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
}

function slicePath(start: number, end: number) {
  const outerStart = polar(120, 120, 112, start);
  const outerEnd = polar(120, 120, 112, end);
  const innerEnd = polar(120, 120, 43, end);
  const innerStart = polar(120, 120, 43, start);
  const large = end - start > 180 ? 1 : 0;
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A 112 112 0 ${large} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A 43 43 0 ${large} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

function RoulettePrizeIcon({ prizeId, size = 30 }: { prizeId: string; size?: number }) {
  const visual = rouletteVisual(prizeId);
  if (visual.icon) {
    return (
      <img
        src={spriteUrl(visual.icon)}
        alt=""
        width={size}
        height={size}
        draggable={false}
        className="roulette-prize-icon"
        aria-hidden="true"
      />
    );
  }
  return (
    <span className="roulette-prize-icon roulette-prize-glyph" style={{ width: size, height: size }} aria-hidden="true">
      {visual.glyph}
    </span>
  );
}

export function RoulettePanel({ state }: { state: GameState }) {
  const spinRoulette = useGameStore((s) => s.spinRoulette);
  const [qty, setQty] = useState(1);
  const now = useNowMs();
  const [spinning, setSpinning] = useState(false);
  const [summary, setSummary] = useState<{ label: string; count: number }[] | null>(null);
  const [lastCost, setLastCost] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [spinMs, setSpinMs] = useState(0);
  const [wonIds, setWonIds] = useState<string[]>([]);
  const spinTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (spinTimer.current !== null) window.clearTimeout(spinTimer.current);
  }, []);

  const freeReady = rouletteFreeReady(state, now);
  const cooldownLeft = Math.max(0, Math.ceil((state.roulette.freeReadyAt - now) / 1000));
  const today = rouletteDayKey(now);
  const extrasToday = state.roulette.extrasDay === today ? state.roulette.extrasToday : 0;
  const batchCost = rouletteBatchCost(qty, extrasToday, rouletteCostStage(state));

  const slices = useMemo(() => {
    const prizes = BALANCE.roulette.prizes;
    const total = prizes.reduce((a, p) => a + p.weight, 0);
    let acc = 0;
    return prizes.map((prize) => {
      const start = (acc / total) * 360;
      acc += prize.weight;
      const end = (acc / total) * 360;
      return { prize, start, end, mid: (start + end) / 2, visual: rouletteVisual(prize.id) };
    });
  }, []);

  const spin = (spins: number) => {
    if (spinning) return;
    const result = spinRoulette(spins);
    if (!result.ok) return;
    const won = result.summary
      .map((entry) => BALANCE.roulette.prizes.find((prize) => prize.label === entry.label)?.id)
      .filter((id): id is string => Boolean(id));
    const landing = slices.find((slice) => slice.prize.id === won[0]) ?? slices[0];
    // Giro contínuo com ease-out longo (CSS) até a fatia do prêmio: sem
    // loop na roda inteira e sem salto no fim. Lote gira um pouco mais.
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const totalMs = reducedMotion ? 60 : Math.min(4200, 3200 + spins * 10);
    setSummary(null);
    setWonIds([]);
    setLastCost(result.cost);
    setSpinMs(totalMs);
    setSpinning(true);
    setRotation((current) => {
      const normalized = ((current % 360) + 360) % 360;
      const target = (360 - landing.mid) % 360;
      const delta = (target - normalized + 360) % 360;
      return current + 360 * 5 + delta;
    });
    if (spinTimer.current !== null) window.clearTimeout(spinTimer.current);
    spinTimer.current = window.setTimeout(() => {
      spinTimer.current = null;
      setSpinning(false);
      setWonIds(won);
      setSummary(result.summary);
      if (won.some(isRareRoulettePrize)) void celebrateWithConfetti('roulette');
    }, totalMs + 60);
  };

  return (
    <div className="panel roulette-panel">
      <div className="panel-head">
        <h2 className="title-font">Poké-Roleta</h2>
        <span className="panel-sub">Game Corner · giro grátis + extras em ₽</span>
      </div>
      <div className="roulette-stage">
        <div className={`roulette-wheel ${spinning ? 'is-spinning' : ''}`} role="img" aria-label="Roleta de prêmios">
          <span className="roulette-pointer" aria-hidden="true" />
          <svg viewBox="0 0 240 240" className="roulette-svg" aria-hidden="true">
            <circle cx="120" cy="120" r="117" className="roulette-rim" />
            {Array.from({ length: 20 }, (_, i) => {
              const p = polar(120, 120, 116, i * 18);
              return <circle key={i} cx={p.x} cy={p.y} r="4.2" className={`roulette-light ${i % 2 ? 'is-alt' : ''}`} />;
            })}
            <g
              className="roulette-rotor"
              style={{
                transform: `rotate(${rotation}deg)`,
                transitionDuration: `${spinMs}ms`,
              }}
            >
              {slices.map(({ prize, start, end, mid, visual }) => {
                const icon = polar(120, 120, prize.weight >= 8 ? 70 : 84, mid);
                const iconSize = prize.weight >= 8 ? 30 : 19;
                const label = polar(120, 120, 96, mid);
                const won = wonIds.includes(prize.id);
                return (
                  <g key={prize.id} className={`roulette-slice ${won ? 'is-won' : ''}`}>
                    <path d={slicePath(start, end)} fill={visual.color} stroke="#060b16" strokeWidth="3" />
                    <path d={slicePath(start + 1.2, end - 1.2)} fill="none" stroke="rgb(255 255 255 / 0.38)" strokeWidth="2" />
                    {visual.icon ? (
                      <image
                        href={spriteUrl(visual.icon)}
                        x={icon.x - iconSize / 2}
                        y={icon.y - iconSize / 2}
                        width={iconSize}
                        height={iconSize}
                        className="roulette-prize-icon"
                      />
                    ) : (
                      <text x={icon.x} y={icon.y + 8} textAnchor="middle" className="roulette-slice-glyph">
                        {visual.glyph}
                      </text>
                    )}
                    {prize.weight >= 8 && (
                      <text
                        x={label.x}
                        y={label.y + 4}
                        textAnchor="middle"
                        className="roulette-slice-label"
                        transform={`rotate(${mid} ${label.x} ${label.y})`}
                      >
                        {visual.short}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
            <circle cx="120" cy="120" r="42" className="roulette-hub-ring" />
            <path d="M78 120a42 42 0 0 1 84 0z" className="roulette-hub-top" />
            <path d="M78 120a42 42 0 0 0 84 0z" className="roulette-hub-bottom" />
            <rect x="78" y="115" width="84" height="10" className="roulette-hub-band" />
            <circle cx="120" cy="120" r="15" className="roulette-hub-button" />
            <circle cx="120" cy="120" r="7" className="roulette-hub-core" />
          </svg>
        </div>
        <div className="roulette-controls">
          <CommandButton disabled={!freeReady || spinning} onClick={() => spin(1)}>
            {spinning ? 'Girando…' : freeReady ? 'Giro grátis!' : `Giro grátis em ${cooldownLeft}s`}
          </CommandButton>
          <div className="qty-row" role="radiogroup" aria-label="Quantidade de giros">
            {[1, 10, 25, 50, 100].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={qty === n}
                className={`filter-chip ${qty === n ? 'is-selected' : ''}`}
                onClick={() => setQty(n)}
              >
                ×{n}
              </button>
            ))}
          </div>
          <CommandButton disabled={spinning || state.money < batchCost} onClick={() => spin(qty)}>
            Girar ×{qty} — ₽ {formatMoney(batchCost)}
          </CommandButton>
          <span className="panel-hint">
            O ponteiro para no prêmio do giro; em lote, as fatias ganhas acendem.
            Buffs repetidos somam duração.
          </span>
        </div>
      </div>
      {summary && !spinning && (
        <DialogueBox>
          <div className="roulette-summary" aria-live="polite">
            <strong>Você ganhou{lastCost > 0 ? ` (custou ₽ ${formatMoney(lastCost)})` : ' no giro grátis'}:</strong>
            <ul className="summary-list roulette-summary-list">
              {summary.map((entry) => {
                const prize = BALANCE.roulette.prizes.find((p) => p.label === entry.label);
                return (
                  <li key={entry.label} style={{ borderColor: prize ? rouletteVisual(prize.id).dark : undefined }}>
                    {prize && <RoulettePrizeIcon prizeId={prize.id} size={28} />}
                    <span>{entry.label}{entry.count > 1 && ` ×${entry.count}`}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </DialogueBox>
      )}
      <h3 className="title-font panel-subtitle">Prêmios</h3>
      <ul className="prize-legend roulette-legend">
        {slices.map(({ prize, visual }) => (
          <li key={prize.id} className={wonIds.includes(prize.id) ? 'is-won' : ''}>
            <span className="roulette-legend-swatch" style={{ background: visual.color }} aria-hidden="true" />
            <RoulettePrizeIcon prizeId={prize.id} size={26} />
            <span className="roulette-legend-label">{prize.label}</span>
            <span className="tabular">{prize.weight}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function JourneyPanel({ state, onTravel }: { state: GameState; onTravel?: () => void }) {
  const travel = useGameStore((s) => s.travel);
  const toggleAutoAdvance = useGameStore((s) => s.toggleAutoAdvance);
  return (
    <div className="panel">
      <div className="panel-head">
        <h2 className="title-font">Jornada</h2>
        <span className="panel-sub">
          {state.badges.length}/8 insígnias
          {state.leagueWins > 0 && ` · Liga vencida ×${state.leagueWins}`}
        </span>
      </div>
      <div className="badge-row" aria-label="Insígnias">
        {GYM_STAGES.map((gym) => {
          const earned = gym.badge ? state.badges.includes(gym.badge) : false;
          return (
            <span key={gym.id} className={`badge-chip ${earned ? 'is-earned' : ''}`} title={gym.badge}>
              <img
                src={spriteUrl(`badges/${GYM_STAGES.indexOf(gym) + 1}.png`)}
                alt=""
                width={22}
                height={22}
                loading="lazy"
                draggable={false}
                aria-hidden="true"
              />
              {gym.badge}
            </span>
          );
        })}
      </div>
      <label className="toggle-row">
        <input type="checkbox" checked={state.autoAdvance} onChange={toggleAutoAdvance} />
        Avançar de rota automaticamente (para antes de ginásio/Liga)
      </label>
      <ol className="journey-list">
        {STAGES.map((stage) => {
          const unlocked = stage.index <= state.maxStageUnlocked;
          const cleared = state.clearedStages.includes(stage.index);
          const current = stage.index === state.stage;
          const kindLabel =
            stage.kind === 'gym'
              ? `Ginásio · ${stage.leader}`
              : stage.kind === 'elite'
                ? 'Elite Four'
                : stage.kind === 'champion'
                  ? 'Campeão'
                  : stage.kind === 'bonus'
                    ? 'Pós-Liga'
                    : 'Rota';
          return (
            <li key={stage.id}>
              <button
                type="button"
                className={`journey-stop is-${stage.kind} ${current ? 'is-current' : ''} ${cleared ? 'is-cleared' : ''} ${unlocked ? '' : 'is-locked'}`}
                disabled={!unlocked}
                onClick={() => { travel(stage.index); onTravel?.(); }}
              >
                <span className="journey-marker" aria-hidden="true">
                  {current ? <UiSprite name="party-ball.png" className="journey-ball" width={26} height={26} /> : cleared
                      ? '✓'
                      : !unlocked
                        ? '✕'
                        : stage.kind === 'gym'
                          ? '◆'
                          : stage.kind === 'elite' || stage.kind === 'champion'
                            ? '♛'
                            : stage.kind === 'bonus'
                              ? '★'
                              : '●'}
                </span>
                <span className="journey-info">
                  <strong>{unlocked ? stage.name : '???'}</strong>
                  <span>
                    {kindLabel}
                    {stage.badge && ` · ${stage.badge}`}
                    {unlocked && ` · Nv ${stage.level}`}
                  </span>
                </span>
                {current && <span className="owned-tag">VOCÊ ESTÁ AQUI</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <DialogueBox>
        <strong>Cartão de Treinador</strong>
        {state.legacyTitle && ' · Veterano de Kanto'}
        <br />
        Pokédex {state.dexCaught.filter((id) => id <= 151).length}/151 · {formatMoney(state.totalKos)} KOs ·{' '}
        {formatMoney(state.totalCaptures)} capturas · {formatMoney(state.totalClicks)} cliques
        {prestigeAvailable(state) &&
          ` · Rebirth desbloqueado (${prestigeReward(state)} PM) no botão Progresso, no topo.`}
      </DialogueBox>
    </div>
  );
}

export function MenuPanel({ state }: { state: GameState }) {
  const settings = useGameStore((s) => s.settings);
  const setMuted = useGameStore((s) => s.setMuted);
  const setVolume = useGameStore((s) => s.setVolume);
  const setZzfxEnabled = useGameStore((s) => s.setZzfxEnabled);
  const importState = useGameStore((s) => s.importState);
  const resetGame = useGameStore((s) => s.resetGame);
  const showToast = useGameStore((s) => s.showToast);
  const setTutorialOpen = useGameStore((s) => s.setTutorialOpen);
  const acquireUiPause = useGameStore((s) => s.acquireUiPause);
  const releaseUiPause = useGameStore((s) => s.releaseUiPause);
  const adm = useGameStore((s) => s.adm);
  const admGrant = useGameStore((s) => s.admGrant);
  const [importCode, setImportCode] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetWord, setResetWord] = useState('');
  const [confirmImport, setConfirmImport] = useState(false);
  const [backupCode, setBackupCode] = useState('');
  const previewResult = importCode.trim() ? previewImportResult(importCode) : null;
  const preview = previewResult?.ok ? previewResult.preview : null;
  const exportCode = exportSave(state, state.lastSeenAt);
  // Zona de Perigo aberta pausa o loop: o backup exibido é o save atual
  // e nenhum progresso automático fica fora dele enquanto confirma.
  useEffect(() => {
    if (!confirmReset) return;
    acquireUiPause('danger-zone');
    return () => releaseUiPause('danger-zone');
  }, [confirmReset, acquireUiPause, releaseUiPause]);
  const copyCode = async (code: string, okText: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(okText);
    } catch {
      showToast('Não consegui copiar automaticamente — selecione o código e copie manualmente.');
    }
  };
  const stage = stageByIndex(state.stage);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2 className="title-font">Menu</h2>
        <span className="panel-sub">{stage.name}</span>
      </div>
      <div className="menu-section">
        <h3 className="title-font panel-subtitle">Som</h3>
        <label className="toggle-row">
          <input type="checkbox" checked={settings.muted} onChange={(e) => setMuted(e.target.checked)} />
          Silenciar efeitos
        </label>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={settings.zzfxEnabled}
            disabled={settings.muted}
            onChange={(e) => setZzfxEnabled(e.target.checked)}
          />
          Efeitos retrô ZzFX (opcional)
        </label>
        <label className="toggle-row">
          Volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            disabled={settings.muted}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="Volume"
          />
        </label>
      </div>
      <div className="menu-section">
        <h3 className="title-font panel-subtitle">Tutorial</h3>
        <CommandButton className="menu-action" onClick={() => setTutorialOpen(true)}>Rever tutorial</CommandButton>
      </div>
      <div className="menu-section">
        <h3 className="title-font panel-subtitle">Save</h3>
        <label>
          Exportar (copie e guarde)
          <textarea readOnly rows={3} value={exportCode} onFocus={(e) => e.target.select()} />
        </label>
        <div className="panel-actions">
          <CommandButton className="menu-action" onClick={() => void copyCode(exportCode, 'Save copiado! Guarde em lugar seguro.')}>
            Copiar save
          </CommandButton>
        </div>
        <label>
          Importar
          <textarea
            rows={3}
            value={importCode}
            onChange={(e) => {
              setImportCode(e.target.value);
              setConfirmImport(false);
              setBackupCode('');
            }}
            placeholder="Cole o código do save…"
          />
        </label>
        {importCode.trim() &&
          (preview ? (
            <DialogueBox>
              Prévia: {preview.badges} insígnias · Pokédex {preview.pokedex} · etapa {preview.stage}.
              {!confirmImport ? (
                <div className="modal-actions">
                  <CommandButton
                    onClick={() => {
                      // Backup do save atual ANTES de qualquer substituição:
                      // coleção é sagrada, importar nunca é um clique só.
                      setBackupCode(exportCode);
                      setConfirmImport(true);
                    }}
                  >
                    Revisar substituição…
                  </CommandButton>
                </div>
              ) : (
                <>
                  <p>
                    Isso substitui o save atual deste navegador pelo código colado.
                    Guarde o backup abaixo se quiser voltar atrás.
                  </p>
                  <label>
                    Backup do save atual
                    <textarea readOnly rows={3} value={backupCode} onFocus={(e) => e.target.select()} />
                  </label>
                  <div className="modal-actions">
                    <CommandButton onClick={() => void copyCode(backupCode, 'Backup do save atual copiado!')}>
                      Copiar backup
                    </CommandButton>
                    <CommandButton
                      onClick={() => {
                        setConfirmImport(false);
                        setBackupCode('');
                      }}
                    >
                      Cancelar
                    </CommandButton>
                    <CommandButton
                      onClick={() => {
                        if (!importState(preview.state)) {
                          showToast(
                            'Não consegui gravar o save importado nos dois slots — o save atual foi mantido. Copie o backup e tente de novo.',
                          );
                          return;
                        }
                        setImportCode('');
                        setConfirmImport(false);
                        setBackupCode('');
                        showToast('Save importado!');
                      }}
                    >
                      Confirmar: substituir save atual
                    </CommandButton>
                  </div>
                </>
              )}
            </DialogueBox>
          ) : (
            <p className="panel-hint">
              {previewResult && !previewResult.ok && previewResult.reason === 'future-schema'
                ? 'Este save é de uma versão mais nova do jogo. Atualize o jogo para importá-lo sem perder a coleção.'
                : 'Código inválido.'}
            </p>
          ))}
      </div>
      <div className="menu-section danger-zone">
        <h3 className="title-font panel-subtitle">Zona de Perigo</h3>
        <p className="panel-hint">
          Apagar o save é irreversível neste navegador. A coleção é sagrada:
          guarde o backup antes e confirme digitando REINICIAR (maiúsculas ou minúsculas).
        </p>
        {!confirmReset ? (
          <CommandButton
            className="menu-action danger-action"
            onClick={() => {
              setResetWord('');
              setConfirmReset(true);
            }}
          >
            Apagar save e recomeçar…
          </CommandButton>
        ) : (
          <DialogueBox>
            <p>
              Tem certeza? Isso apaga o progresso deste navegador. Guarde o
              backup abaixo se quiser voltar atrás.
            </p>
            <label>
              Backup do save atual
              <textarea readOnly rows={3} value={exportCode} onFocus={(e) => e.target.select()} />
            </label>
            <div className="modal-actions">
              <CommandButton onClick={() => void copyCode(exportCode, 'Backup do save atual copiado!')}>
                Copiar backup
              </CommandButton>
            </div>
            <label>
              Digite REINICIAR para confirmar
              <input
                type="text"
                value={resetWord}
                onChange={(e) => setResetWord(e.target.value)}
                autoComplete="off"
                aria-label="Digite REINICIAR para confirmar"
              />
            </label>
            <div className="modal-actions">
              <CommandButton
                onClick={() => {
                  setConfirmReset(false);
                  setResetWord('');
                }}
              >
                Cancelar
              </CommandButton>
              <CommandButton
                disabled={resetWord.trim().toUpperCase() !== 'REINICIAR'}
                onClick={() => {
                  if (!resetGame()) {
                    showToast(
                      'Não consegui gravar o recomeço nos dois slots — o save atual foi mantido. Copie o backup e tente de novo.',
                    );
                    return;
                  }
                  setConfirmReset(false);
                  setResetWord('');
                }}
              >
                Apagar tudo
              </CommandButton>
            </div>
          </DialogueBox>
        )}
      </div>
      {adm && (
        <div className="menu-section adm-panel">
          <h3 className="title-font panel-subtitle">ADM — ferramenta de teste (isolado do save)</h3>
          <div className="panel-actions">
            <CommandButton onClick={() => admGrant('money')}>+₽ 1.000.000</CommandButton>
            <CommandButton onClick={() => admGrant('balls')}>+Bolas</CommandButton>
            <CommandButton onClick={() => admGrant('level')}>Parceiro +10 Nv</CommandButton>
            <CommandButton onClick={() => admGrant('unlock')}>Desbloquear mapa</CommandButton>
            <CommandButton onClick={() => admGrant('pm')}>+60 PM / Rebirth</CommandButton>
            <CommandButton onClick={() => admGrant('mega')}>Kit Mega completo</CommandButton>
          </div>
        </div>
      )}
      <footer className="fan-note">
        <span className="build-version">{APP_VERSION}</span>
        <br />
        Projeto de fã, sem fins lucrativos. Pokémon © Nintendo/Game Freak/Creatures.
        Dados via PokéAPI (snapshot local). Fontes Silkscreen e Chakra Petch (OFL).
      </footer>
    </div>
  );
}
