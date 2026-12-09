import React from 'react';
import { SAVE_KEY } from '../utils/gameMath';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erro inesperado na interface do jogo.',
    };
  }

  handleExportRawSave = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || '';
      const bytes = new TextEncoder().encode(raw);
      let bin = '';
      for (const b of bytes) bin += String.fromCharCode(b);
      const encoded = btoa(bin);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(encoded);
      }
      const blob = new Blob([encoded], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pokeclicker-expedition-recovery-${Date.now()}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore export errors in crash screen
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#0b192c',
          color: '#f8fafc',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: 480,
            width: '100%',
            background: '#132743',
            border: '2px solid #2d5284',
            borderRadius: 14,
            padding: 24,
          }}
        >
          <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>
            Ops! Algo deu errado no PokéClicker
          </h1>
          <p style={{ fontSize: 14, color: '#cbd5e1', margin: '0 0 16px' }}>
            Seu progresso salvo no navegador está seguro. Você pode exportar um backup agora
            ou recarregar a página.
          </p>
          <pre
            style={{
              background: '#091424',
              padding: 12,
              borderRadius: 8,
              fontSize: 12,
              overflowX: 'auto',
              color: '#fca5a5',
              margin: '0 0 16px',
            }}
          >
            {this.state.errorMessage}
          </pre>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={this.handleExportRawSave}
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '1px solid #3b82f6',
                background: '#1d4ed8',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Exportar Backup do Save
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                border: '1px solid #eab308',
                background: '#facc15',
                color: '#0f172a',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Recarregar Jogo
            </button>
          </div>
        </div>
      </div>
    );
  }
}
