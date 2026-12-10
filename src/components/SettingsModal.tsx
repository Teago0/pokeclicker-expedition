import React, { useState } from 'react';
import {
  Copy,
  Database,
  Gamepad2,
  HeartHandshake,
  Moon,
  Monitor,
  Palette,
  Sun,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type { GameSettings, GameState } from '../types/game';
import { exportSaveString, importSaveString } from '../utils/gameMath';

interface SettingsModalProps {
  state: GameState;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onImportState: (newState: GameState) => void;
  onResetSave: () => void;
  onOpenWelcome?: () => void;
  onClose: () => void;
}

type SettingsCategory = 'appearance' | 'accessibility' | 'audio' | 'gameplay' | 'data';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  onUpdateSettings,
  onImportState,
  onResetSave,
  onOpenWelcome,
  onClose,
}) => {
  const [cat, setCat] = useState<SettingsCategory>('appearance');
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmStep, setConfirmStep] = useState<0 | 1>(0);
  const [resetPhrase, setResetPhrase] = useState('');

  const handleExport = async () => {
    const str = exportSaveString(state);
    try {
      await navigator.clipboard.writeText(str);
      setStatusMsg('Save copiado para a área de transferência!');
    } catch {
      setImportText(str);
      setStatusMsg('Save gerado no campo abaixo.');
    }
  };

  const handleImport = () => {
    const imported = importSaveString(importText);
    if (!imported) {
      setStatusMsg('Código inválido! Verifique a string Base64.');
      return;
    }
    onImportState(imported);
    setStatusMsg('Save importado com sucesso!');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="nb-card modal-box switch-settings-shell"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Switch OS Header */}
        <div className="switch-os-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Monitor className="icon-md" style={{ color: '#38BDF8' }} />
            <h2 className="font-display modal-title">Configurações do Sistema</h2>
          </div>
          <button className="nb-btn btn-icon-sm" onClick={onClose} aria-label="Fechar">
            <X className="icon-sm" />
          </button>
        </div>

        <div className="switch-os-body">
          {/* Left Category Sidebar */}
          <aside className="switch-os-sidebar">
            {(
              [
                ['appearance', 'Aparência & Tema', Palette],
                ['accessibility', 'Acessibilidade', HeartHandshake],
                ['audio', 'Áudio & Efeitos', Volume2],
                ['gameplay', 'Jogabilidade', Gamepad2],
                ['data', 'Dados & Save', Database],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                className={`switch-os-nav-btn ${cat === id ? 'active' : ''}`}
                onClick={() => setCat(id)}
              >
                <Icon className="icon-xs" />
                <span>{label}</span>
              </button>
            ))}
          </aside>

          {/* Right Settings Content Pane */}
          <div className="switch-os-pane">
            {cat === 'appearance' && (
              <div className="switch-os-section">
                <h3 className="subsection-title">Tema Visual do Console</h3>
                <div className="switch-theme-cards">
                  {(
                    [
                      ['rotom-dark', 'Menu DS Escuro', '#30363F', '#D92B20', Monitor],
                      ['oled-night', 'Modo Noturno OLED', '#050811', '#84CC16', Moon],
                      ['light', 'Menu Clássico Creme', '#FFF8E7', '#D92B20', Sun],
                    ] as const
                  ).map(([themeId, label, bgPreview, accent, Icon]) => {
                    const active = state.settings.theme === themeId;
                    return (
                      <button
                        key={themeId}
                        type="button"
                        className={`switch-theme-card ${active ? 'active' : ''}`}
                        onClick={() => onUpdateSettings({ theme: themeId })}
                      >
                        <div
                          className="switch-theme-swatch"
                          style={{ background: bgPreview, borderColor: accent }}
                        >
                          <Icon className="icon-sm" style={{ color: accent }} />
                        </div>
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <h3 className="subsection-title" style={{ marginTop: 14 }}>
                  Clima / Horário da Arena
                </h3>
                <div className="switch-seg-tabs">
                  {(
                    [
                      ['auto', 'Automático'],
                      ['day', 'Dia'],
                      ['sunset', 'Pôr do Sol'],
                      ['night', 'Noite'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      className={`switch-seg-btn ${
                        (state.settings.timeOfDay || 'auto') === val ? 'active' : ''
                      }`}
                      onClick={() => onUpdateSettings({ timeOfDay: val })}
                    >
                      <span>{lbl}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {cat === 'accessibility' && (
              <div className="switch-os-section">
                <h3 className="subsection-title">Auxílio Motor &amp; Conforto Visual</h3>

                <label className="switch-toggle-row">
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.84rem' }}>
                      Auto-Clique de Acessibilidade (2 cliques/s)
                    </strong>
                    <small style={{ color: 'var(--text-secondary)', fontSize: '0.73rem' }}>
                      Ataque leve contínuo (85% do dano base, combo até 1.4×) para evitar esforço repetitivo sem ficar apelão.
                    </small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(state.settings.assistAutoClick)}
                    className={`switch-pill-toggle ${state.settings.assistAutoClick ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ assistAutoClick: !state.settings.assistAutoClick })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <label className="switch-toggle-row">
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.84rem' }}>
                      Segurar para Atacar (Mouse ou Espaço)
                    </strong>
                    <small style={{ color: 'var(--text-secondary)', fontSize: '0.73rem' }}>
                      Mantenha o clique pressionado no inimigo ou segure Espaço para atacar sem martelar o botão.
                    </small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.holdToAttack ?? true}
                    className={`switch-pill-toggle ${(state.settings.holdToAttack ?? true) ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ holdToAttack: !(state.settings.holdToAttack ?? true) })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <label className="switch-toggle-row">
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.84rem' }}>
                      Coleta Assistida de Bônus Voador &amp; Presentes
                    </strong>
                    <small style={{ color: 'var(--text-secondary)', fontSize: '0.73rem' }}>
                      Coleta automaticamente o Bônus Voador e Presentes após 2,5s na tela (com 75% de eficiência).
                    </small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(state.settings.assistAutoCollect)}
                    className={`switch-pill-toggle ${state.settings.assistAutoCollect ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ assistAutoCollect: !state.settings.assistAutoCollect })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <label className="switch-toggle-row">
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.84rem' }}>
                      Reduzir Tremores e Flashes (Conforto Visual)
                    </strong>
                    <small style={{ color: 'var(--text-secondary)', fontSize: '0.73rem' }}>
                      Desativa o tremor de tela em críticos, flashes intensos e reduz partículas.
                    </small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(state.settings.reducedMotion)}
                    className={`switch-pill-toggle ${state.settings.reducedMotion ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ reducedMotion: !state.settings.reducedMotion })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <label className="switch-toggle-row">
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.84rem' }}>
                      Modo de Alto Contraste &amp; Leitura Nítida
                    </strong>
                    <small style={{ color: 'var(--text-secondary)', fontSize: '0.73rem' }}>
                      Aumenta o contraste de textos secundários e reforça contornos dos painéis.
                    </small>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(state.settings.highContrastText)}
                    className={`switch-pill-toggle ${state.settings.highContrastText ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ highContrastText: !state.settings.highContrastText })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>
              </div>
            )}

            {cat === 'audio' && (
              <div className="switch-os-section">
                <h3 className="subsection-title">Efeitos Sonoros &amp; Volume</h3>
                <label className="switch-toggle-row">
                  <span>Ativar Efeitos Sonoros de Batalha</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.soundEnabled}
                    className={`switch-pill-toggle ${state.settings.soundEnabled ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ soundEnabled: !state.settings.soundEnabled })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <div className="switch-slider-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span>Volume Geral</span>
                    <strong className="font-mono" style={{ color: '#38BDF8' }}>
                      {Math.round(state.settings.volume * 100)}%
                    </strong>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={state.settings.volume}
                    onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            )}

            {cat === 'gameplay' && (
              <div className="switch-os-section">
                <h3 className="subsection-title">Preferências de Combate</h3>
                <label className="switch-toggle-row">
                  <span>Avançar rota automaticamente ao liberar</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.autoAdvanceRoute}
                    className={`switch-pill-toggle ${state.settings.autoAdvanceRoute ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ autoAdvanceRoute: !state.settings.autoAdvanceRoute })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <label className="switch-toggle-row">
                  <span>Notificações de captura na arena</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.showCaptureToasts}
                    className={`switch-pill-toggle ${state.settings.showCaptureToasts ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ showCaptureToasts: !state.settings.showCaptureToasts })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <label className="switch-toggle-row">
                  <span>Números de dano flutuantes</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.settings.showFloatingDamage}
                    className={`switch-pill-toggle ${state.settings.showFloatingDamage ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ showFloatingDamage: !state.settings.showFloatingDamage })
                    }
                  >
                    <span className="switch-pill-knob" />
                  </button>
                </label>

                <div className="switch-toggle-row">
                  <span>Notação Numérica</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`nb-btn btn-mini ${
                        (state.settings.numberNotation || 'compact') === 'compact'
                          ? 'nb-btn-primary'
                          : ''
                      }`}
                      onClick={() => onUpdateSettings({ numberNotation: 'compact' })}
                    >
                      Compacta (1,5M)
                    </button>
                    <button
                      type="button"
                      className={`nb-btn btn-mini ${
                        state.settings.numberNotation === 'scientific'
                          ? 'nb-btn-primary'
                          : ''
                      }`}
                      onClick={() => onUpdateSettings({ numberNotation: 'scientific' })}
                    >
                      Científica (1,50e6)
                    </button>
                  </div>
                </div>

                <div className="nb-card-sm" style={{ padding: 10, marginTop: 10 }}>
                  <strong>Atalhos de Teclado (PC)</strong>
                  <p className="modal-subtitle-sm font-mono" style={{ marginTop: 4 }}>
                    Espaço / Enter: Atacar • 1 / 2 / 3: Skills • ← / →: Rotas • P: Pokédex • M: Mapa
                  </p>
                  {onOpenWelcome && (
                    <button
                      type="button"
                      className="nb-btn btn-mini"
                      style={{ marginTop: 8 }}
                      onClick={onOpenWelcome}
                    >
                      Abrir Guia &amp; Boas-vindas
                    </button>
                  )}
                </div>
              </div>
            )}

            {cat === 'data' && (
              <div className="switch-os-section">
                <h3 className="subsection-title">Gerenciamento de Save &amp; Testes</h3>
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

                <div className="reset-zone" style={{ marginTop: 12 }}>
                  <p className="reset-warning" role="note">
                    Atenção: o reset apaga permanentemente todo o progresso deste save
                    (Pokédex, insígnias, itens e Rebirths). Exporte o save antes se quiser voltar.
                  </p>
                  {confirmStep === 0 && (
                    <button
                      type="button"
                      className="nb-btn nb-btn-red reset-btn"
                      onClick={() => {
                        setResetPhrase('');
                        setConfirmStep(1);
                      }}
                    >
                      <Trash2 className="icon-xs" />
                      <span>Reset Total com Confirmação</span>
                    </button>
                  )}
                  {confirmStep >= 1 && (
                    <div className="confirm-reset-row">
                      <span>
                        Para confirmar a exclusão permanente, digite <strong>RESETAR</strong> abaixo:
                      </span>
                      <input
                        type="text"
                        value={resetPhrase}
                        onChange={(e) => setResetPhrase(e.target.value)}
                        placeholder="Digite RESETAR"
                        aria-label="Digite RESETAR para confirmar"
                        style={{
                          padding: '6px 10px',
                          borderRadius: 6,
                          border: '1px solid #475569',
                          background: '#0f172a',
                          color: '#f8fafc',
                        }}
                      />
                      <div className="confirm-reset-actions">
                        <button
                          type="button"
                          className="nb-btn"
                          onClick={() => {
                            setResetPhrase('');
                            setConfirmStep(0);
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="nb-btn nb-btn-red"
                          disabled={resetPhrase.trim().toUpperCase() !== 'RESETAR'}
                          onClick={onResetSave}
                        >
                          Apagar Tudo
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
