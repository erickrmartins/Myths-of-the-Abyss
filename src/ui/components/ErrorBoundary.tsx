import React from 'react';
import { clearSavedRun } from '../hooks/storageAdapter';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level React ErrorBoundary catching unexpected render/lifecycle faults cleanly (#54)
 * with safe recovery actions that clear corrupted saved state if needed.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erro inesperado de interface.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Unhandled application boundary error:', error, info);
  }

  private handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleResetAndReload = () => {
    clearSavedRun();
    if (typeof window !== 'undefined' && window.location) {
      window.location.reload();
      return;
    }
    this.handleRecover();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main
        role="alert"
        data-testid="app-error-boundary"
        style={{
          minHeight: '100dvh',
          width: '100%',
          background: 'radial-gradient(circle at 50% 42%, #1d2125 0%, #050608 75%)',
          color: '#cfd4d6',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          gap: 16,
        }}
      >
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', margin: 0 }}>
          A Sombra encontrou uma fenda no Abismo
        </h1>
        <p style={{ margin: 0, maxWidth: 520, color: '#9ea4a7', fontSize: '0.92rem' }}>
          Ocorreu uma falha inesperada na interface ({this.state.errorMessage}). Você pode tentar
          retomar ou reiniciar limpo removendo o checkpoint salvo.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={this.handleRecover}
            data-testid="error-boundary-retry-btn"
          >
            Tentar Retomar
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={this.handleResetAndReload}
            data-testid="error-boundary-reset-btn"
          >
            Limpar Save e Reiniciar
          </button>
        </div>
      </main>
    );
  }
}
