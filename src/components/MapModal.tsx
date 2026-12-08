import React from 'react';
import { Lock, X } from 'lucide-react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import { KantoMinimap } from './KantoMinimap';

interface MapModalProps {
  currentRouteIndex: number;
  unlockedRouteIndex: number;
  badges: string[];
  capturedSpecies: Record<number, number>;
  onSelectRoute: (index: number) => void;
  onClose: () => void;
}

export const MapModal: React.FC<MapModalProps> = ({
  currentRouteIndex,
  unlockedRouteIndex,
  badges,
  capturedSpecies,
  onSelectRoute,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div>
            <h2 className="font-display modal-title">🗺️ Mapa da Região de Kanto</h2>
            <p className="modal-subtitle-sm">
              Passe o mouse nos pontos para ver os Pokémon ou clique para viajar!
            </p>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        <KantoMinimap
          currentRouteIndex={currentRouteIndex}
          unlockedRouteIndex={unlockedRouteIndex}
          badges={badges}
          capturedSpecies={capturedSpecies}
          onSelectRoute={(idx) => {
            onSelectRoute(idx);
            onClose();
          }}
        />

        <div className="map-routes-grid">
          {KANTO_ROUTES.map((route, idx) => {
            const unlocked = idx <= unlockedRouteIndex;
            const active = idx === currentRouteIndex;
            const won = badges.includes(route.id);
            return (
              <button
                key={route.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  onSelectRoute(idx);
                  onClose();
                }}
                className={`nb-btn map-route-btn ${active ? 'nb-btn-primary' : ''}`}
              >
                {!unlocked && <Lock className="icon-xs" />}
                <span>
                  {route.order}. {route.name}
                </span>
                {won && <span>{route.badgeIcon || '🏅'}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
