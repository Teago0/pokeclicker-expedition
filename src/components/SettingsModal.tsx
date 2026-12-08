import React, { useState } from 'react';
import { Copy, Download, Moon, RotateCcw, Sun, Trash2, Upload, X } from 'lucide-react';
import type { GameSettings, GameState } from '../types/game';
import { exportSaveString, importSaveString } from '../utils/gameMath';

interface SettingsModalProps {
  state: GameState;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onImportState: (newState: GameState) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  onUpdateSettings,
  onImportState,
  onResetSave,
  onClose,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmStep, setConfirmStep] = useState<0 | 1 | 2>(0);

  const handleExport = async () => {
    const str = exportSaveString(state);
    try {
      await navigator.clipboard.writeText(str);
      setStatusMsg('Save copiado para a área de transferência!');
    } catch {
      setImportText(str);
      setStatusMsg('String de save gerada abaixo — copie manualmente.');
    }
  };

  const handleImport = () => {
    const parsed = importSaveString(importText);
    if (!parsed) {
      setStatusMsg('String de save inválida.');
      return;
    }
    onImportState(parsed);
    setStatusMsg('Save importado com sucesso!');
    setImportText('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box modal-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-top-bar">
          <h2 className="font-display modal-title">⚙️ Configurações</h2>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        {/* Temporary Quick Reset Button for Testing */}
        <div className="settings-section" style={{ marginBottom: 10 }}>
          <button
            type="button"
            className="nb-btn nb-btn-red"
            style={{ width: '100%', justifyContent: 'center', gap: 6 }}
            onClick={() => {
              try {
                localStorage.removeItem('pokeclicker_kanto_welcome_v2');
              } catch {
                // ignore storage errors
              }
              onResetSave();
              window.location.reload();
            }}
          >
            <RotateCcw className="icon-xs" />
            <span>🧪 Reiniciar Save do Zero (Teste Rápido)</span>
          </button>
        </div>

        {/* Theme Switcher */}
        <div className="settings-section">
          <h3 className="subsection-title">Aparência do PokéGear</h3>
          <div className="theme-toggle-row">
            <button
              className={`nb-btn theme-btn ${
                state.settings.theme === 'light' ? 'nb-btn-primary' : ''
              }`}
              onClick={() => onUpdateSettings({ theme: 'light' })}
            >
              <Sun className="icon-xs" />
              <span>Tema Claro (PokéGear)</span>
            </button>
            <button
              className={`nb-btn theme-btn ${
                state.settings.theme === 'rotom-dark' ? 'nb-btn-primary' : ''
              }`}
              onClick={() => onUpdateSettings({ theme: 'rotom-dark' })}
            >
              <Moon className="icon-xs" />
              <span>Modo Rotom Dark</span>
            </button>
          </div>
        </div>

        {/* Time of Day Cycle */}
        <div className="settings-section">
          <h3 className="subsection-title">Ambiente da Arena</h3>
          <div className="theme-toggle-row" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {(
              [
                ['auto', 'Auto'],
                ['day', 'Dia'],
                ['sunset', 'Pôr do Sol'],
                ['night', 'Noite'],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                className={`nb-btn theme-btn ${
                  (state.settings.timeOfDay || 'auto') === val ? 'nb-btn-primary' : ''
                }`}
                onClick={() => onUpdateSettings({ timeOfDay: val })}
              >
                <span>{lbl}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Keyboard Shortcuts Legend */}
        <div className="settings-section">
          <h3 className="subsection-title">Atalhos de Teclado (PC)</h3>
          <p className="modal-subtitle-sm font-mono">
            Espaço / Enter: Atacar • 1 / 2 / 3: Habilidades • ← / →: Navegar Rotas
          </p>
        </div>

        {/* Gameplay Toggles */}
        <div className="settings-section">
          <h3 className="subsection-title">Controles de Jogo</h3>
          <label className="setting-toggle-row">
            <span>Avançar rota automaticamente ao liberar</span>
            <input
              type="checkbox"
              checked={state.settings.autoAdvanceRoute}
              onChange={(e) =>
                onUpdateSettings({ autoAdvanceRoute: e.target.checked })
              }
            />
          </label>
          <label className="setting-toggle-row">
            <span>Notificações de captura na arena</span>
            <input
              type="checkbox"
              checked={state.settings.showCaptureToasts}
              onChange={(e) =>
                onUpdateSettings({ showCaptureToasts: e.target.checked })
              }
            />
          </label>
          <label className="setting-toggle-row">
            <span>Números de dano flutuantes</span>
            <input
              type="checkbox"
              checked={state.settings.showFloatingDamage}
              onChange={(e) =>
                onUpdateSettings({ showFloatingDamage: e.target.checked })
              }
            />
          </label>
          <label className="setting-toggle-row">
            <span>Efeitos sonoros</span>
            <input
              type="checkbox"
              checked={state.settings.soundEnabled}
              onChange={(e) =>
                onUpdateSettings({ soundEnabled: e.target.checked })
              }
            />
          </label>
          <label className="setting-toggle-row">
            <span>Volume ({Math.round(state.settings.volume * 100)}%)</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={state.settings.volume}
              onChange={(e) =>
                onUpdateSettings({ volume: Number(e.target.value) })
              }
            />
          </label>
        </div>

        {/* Save Management */}
        <div className="settings-section">
          <h3 className="subsection-title">Gerenciamento de Save</h3>
          <div className="save-btn-row">
            <button className="nb-btn" onClick={handleExport}>
              <Copy className="icon-xs" />
              <span>Exportar Save (Base64)</span>
            </button>
            <button
              className="nb-btn"
              onClick={handleImport}
              disabled={!importText.trim()}
            >
              <Upload className="icon-xs" />
              <span>Importar Save</span>
            </button>
          </div>
          <textarea
            className="save-textarea font-mono"
            rows={2}
            placeholder="Cole aqui a string Base64 para importar um save..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          {statusMsg && <p className="settings-status-msg">{statusMsg}</p>}
        </div>

        {/* Double-confirmation Reset */}
        <div className="reset-zone">
          {confirmStep === 0 && (
            <button
              className="nb-btn nb-btn-red reset-btn"
              onClick={() => setConfirmStep(1)}
            >
              <Trash2 className="icon-xs" />
              <span>Reset Total do Save</span>
            </button>
          )}
          {confirmStep === 1 && (
            <div className="confirm-reset-row">
              <span>Atenção: isso apaga Pokédex, Shinies e Skill Tree!</span>
              <div className="confirm-reset-actions">
                <button className="nb-btn" onClick={() => setConfirmStep(0)}>
                  Cancelar
                </button>
                <button
                  className="nb-btn nb-btn-red"
                  onClick={() => setConfirmStep(2)}
                >
                  Continuar
                </button>
              </div>
            </div>
          )}
          {confirmStep === 2 && (
            <div className="confirm-reset-row">
              <span>Última confirmação: apagar tudo permanentemente?</span>
              <div className="confirm-reset-actions">
                <button className="nb-btn" onClick={() => setConfirmStep(0)}>
                  Não, voltar
                </button>
                <button className="nb-btn nb-btn-red" onClick={onResetSave}>
                  <Download className="icon-xs" /> Apagar Tudo Agora
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
