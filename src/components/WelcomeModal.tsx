import React from 'react';
import { BookOpen, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { PokeballIcon } from './PokeballIcon';
import { PokemonSprite } from './PokemonSprite';

interface WelcomeModalProps {
  onClose: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box welcome-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="welcome-header">
          <div className="welcome-title-group">
            <PokeballIcon variant="poke" size={30} />
            <div>
              <h2 className="font-display modal-title">
                Bem-vindo ao PokéClicker Expedition!
              </h2>
              <p className="modal-subtitle-sm">
                Sua jornada incremental por Kanto, Johto e Hoenn (386 Pokémon + Megas)
              </p>
            </div>
          </div>
          <button
            className="nb-btn btn-icon-sm"
            onClick={onClose}
            aria-label="Fechar boas-vindas"
          >
            <X className="icon-sm" />
          </button>
        </div>

        <div className="welcome-hero-banner">
          <PokemonSprite pokemonId={25} name="Pikachu" animated={true} size={56} />
          <p className="welcome-intro-text">
            Derrote Pokémon selvagens, monte seu <strong>Time de Elite</strong>, colecione
            espécies raras, Shinies e <strong>Mega Evoluções</strong>, e avance pelos Ginásios
            de <strong>Kanto, Johto e Hoenn</strong>!
          </p>
        </div>

        <div className="welcome-guide-grid">
          <div className="nb-card-sm welcome-guide-card">
            <div className="welcome-card-head">
              <Swords className="icon-xs" style={{ color: '#EF4444' }} />
              <strong>1. Ataque &amp; Capture</strong>
            </div>
            <p>
              Clique no Pokémon inimigo (ou use <code>Espaço</code> / <code>Enter</code>) para
              causar dano. Cada derrota dá <strong>₽</strong>, <strong>XP</strong> e chance
              de captura para a Pokédex.
            </p>
          </div>

          <div className="nb-card-sm welcome-guide-card">
            <div className="welcome-card-head">
              <Sparkles className="icon-xs" style={{ color: '#FACC15' }} />
              <strong>2. Time Ativo &amp; Raridades</strong>
            </div>
            <p>
              Equipe até 6 Pokémon no <strong>Time Ativo</strong>. Espécies{' '}
              <strong>Raras, Épicas e Lendárias</strong> (e <strong>Shinies ✨</strong>) têm
              muito mais força e evoluem com XP!
            </p>
          </div>

          <div className="nb-card-sm welcome-guide-card">
            <div className="welcome-card-head">
              <BookOpen className="icon-xs" style={{ color: '#38BDF8' }} />
              <strong>3. PokéMart &amp; Pokébolas</strong>
            </div>
            <p>
              Compre <strong>Pokébolas especiais</strong> (<em>Dive, Net, Dusk, Luxury...</em>)
              com bônus por tipo, contrate aliados de DPS passivo e desbloqueie melhorias.
            </p>
          </div>

          <div className="nb-card-sm welcome-guide-card">
            <div className="welcome-card-head">
              <Trophy className="icon-xs" style={{ color: '#22C55E' }} />
              <strong>4. Ginásios, Roleta &amp; Atalhos</strong>
            </div>
            <p>
              Complete os abates da rota para desafiar o <strong>Ginásio</strong>, gire a{' '}
              <strong>Roleta</strong>, clique na <strong>Cápsula Dourada</strong> voadora e
              use <code>1</code>, <code>2</code>, <code>3</code> para skills!
            </p>
          </div>
        </div>

        <div className="welcome-footer">
          <span className="font-mono welcome-tip">
            Dica: você pode reabrir este guia a qualquer momento pelo botão <strong>?</strong>{' '}
            no topo.
          </span>
          <button
            type="button"
            className="nb-btn nb-btn-primary welcome-start-btn"
            onClick={onClose}
          >
            Começar Aventura!
          </button>
        </div>
      </div>
    </div>
  );
};
