import React from 'react';
import { Crown, Sparkles, Trophy, X } from 'lucide-react';
import { getPokemonById } from '../data/kantoPokedex';
import type { HallOfFameEntry } from '../types/game';
import { PokeballIcon } from './PokeballIcon';
import { PokemonSprite } from './PokemonSprite';

interface HallOfFameModalProps {
  entry: HallOfFameEntry;
  historyCount: number;
  onClose: () => void;
  onOpenSkillTree: () => void;
}

export const HallOfFameModal: React.FC<HallOfFameModalProps> = ({
  entry,
  historyCount,
  onClose,
  onOpenSkillTree,
}) => {
  const uniqueIds = Array.from(new Set([entry.partnerId, ...entry.squadIds])).slice(0, 6);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-lg hof-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hof-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Trophy className="icon-md" style={{ color: '#FACC15' }} />
            <div>
              <h2 className="font-display modal-title" style={{ color: '#FEF08A' }}>
                BEM-VINDO AO HALL DA FAMA DE KANTO!
              </h2>
              <p className="modal-subtitle-sm">
                Campeão Blue derrotado! Registro Oficial #{historyCount} • {entry.badgesCount}/8 Insígnias
              </p>
            </div>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        <div className="hof-squad-stage">
          {uniqueIds.map((pid, idx) => {
            const info = getPokemonById(pid);
            return (
              <div key={`${pid}-${idx}`} className="nb-card-sm hof-poke-card">
                <PokeballIcon variant="master" size={14} />
                <PokemonSprite pokemonId={pid} name={info.name} animated={true} size={64} />
                <strong className="font-display">{info.name}</strong>
                <span className="font-mono" style={{ fontSize: '0.68rem', color: '#FACC15' }}>
                  {pid === entry.partnerId ? 'Parceiro Líder' : 'Time Campeão'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="hof-footer">
          <p className="modal-subtitle-sm">
            Seu time foi eternizado! Você pode continuar explorando Cerulean Cave ou fazer um{' '}
            <strong>Rebirth</strong> na constelação de Talentos.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="nb-btn" onClick={onClose}>
              Continuar Jogando
            </button>
            <button
              type="button"
              className="nb-btn nb-btn-primary"
              onClick={() => {
                onClose();
                onOpenSkillTree();
              }}
            >
              <Crown className="icon-xs" />
              <span>Abrir Talentos &amp; Rebirth</span>
              <Sparkles className="icon-xs" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
