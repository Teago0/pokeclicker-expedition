import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { KANTO_ROUTES } from '../data/kantoCampaign';
import { KantoMinimap } from './KantoMinimap';
import { RegionMinimap } from './RegionMinimap';
import type { RegionId } from '../types/game';

interface MapModalProps {
  currentRouteIndex: number;
  unlockedRouteIndex: number;
  badges: string[];
  capturedSpecies: Record<number, number>;
  onSelectRoute: (index: number) => void;
  onClose: () => void;
}

const REGION_LABELS: Record<RegionId, { title: string; subtitle: string; range: [number, number] }> = {
  kanto: {
    title: 'Kanto (Gen 1)',
    subtitle: 'Rotas 1–27 • Pallet até Caverna de Cerulean',
    range: [0, 26],
  },
  johto: {
    title: 'Johto (Gen 2)',
    subtitle: 'Rotas 28–45 • New Bark até Mt. Silver (Red)',
    range: [27, 44],
  },
  hoenn: {
    title: 'Hoenn (Gen 3)',
    subtitle: 'Rotas 46–63 • Littleroot até Pilar dos Céus (Rayquaza)',
    range: [45, 62],
  },
};

export const MapModal: React.FC<MapModalProps> = ({
  currentRouteIndex,
  unlockedRouteIndex,
  badges,
  capturedSpecies,
  onSelectRoute,
  onClose,
}) => {
  const initialRegion: RegionId =
    currentRouteIndex >= 45 ? 'hoenn' : currentRouteIndex >= 27 ? 'johto' : 'kanto';
  const [activeRegion, setActiveRegion] = useState<RegionId>(initialRegion);

  const [startIdx, endIdx] = REGION_LABELS[activeRegion].range;
  const johtoUnlocked = unlockedRouteIndex >= 27;
  const hoennUnlocked = unlockedRouteIndex >= 45;

  const regionRoutes = KANTO_ROUTES.map((route, idx) => ({ route, idx })).filter(
    ({ idx }) => idx >= startIdx && idx <= endIdx
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <div>
            <h2 className="font-display modal-title">
              🗺️ Mapa Mundial — {REGION_LABELS[activeRegion].title}
            </h2>
            <p className="modal-subtitle-sm">
              {REGION_LABELS[activeRegion].subtitle}
            </p>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        <div className="dex-filter-row" style={{ marginBottom: '0.65rem' }}>
          <button
            type="button"
            onClick={() => setActiveRegion('kanto')}
            className={`nb-btn dex-filter-btn ${activeRegion === 'kanto' ? 'nb-btn-primary' : ''}`}
          >
            🌿 Kanto (1–27)
          </button>
          <button
            type="button"
            onClick={() => setActiveRegion('johto')}
            className={`nb-btn dex-filter-btn ${activeRegion === 'johto' ? 'nb-btn-primary' : ''}`}
          >
            {!johtoUnlocked && <Lock className="icon-xs" />}
            🔔 Johto (28–45)
          </button>
          <button
            type="button"
            onClick={() => setActiveRegion('hoenn')}
            className={`nb-btn dex-filter-btn ${activeRegion === 'hoenn' ? 'nb-btn-primary' : ''}`}
          >
            {!hoennUnlocked && <Lock className="icon-xs" />}
            🌊 Hoenn (46–63)
          </button>
        </div>

        <div className="map-legend font-mono" aria-label="Legenda do mapa">
          <span><span className="map-legend-dot is-current" /> Você está aqui</span>
          <span><span className="map-legend-dot is-unlocked" /> Desbloqueada</span>
          <span><span className="map-legend-dot is-locked" /> Bloqueada</span>
          <span><span className="map-legend-dot is-gym" /> Ginásio / Liga</span>
        </div>

        {activeRegion === 'kanto' ? (
          <KantoMinimap
            currentRouteIndex={currentRouteIndex <= 26 ? currentRouteIndex : 0}
            unlockedRouteIndex={unlockedRouteIndex}
            badges={badges}
            capturedSpecies={capturedSpecies}
            onSelectRoute={(idx) => {
              onSelectRoute(idx);
              onClose();
            }}
          />
        ) : (
          <RegionMinimap
            region={activeRegion}
            currentRouteIndex={currentRouteIndex}
            unlockedRouteIndex={unlockedRouteIndex}
            badges={badges}
            capturedSpecies={capturedSpecies}
            onSelectRoute={(idx) => {
              onSelectRoute(idx);
              onClose();
            }}
          />
        )}

        <div className="map-routes-grid">
          {regionRoutes.map(({ route, idx }) => {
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
