import React from 'react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
class ErrorBoundary extends (React.Component as any) {
  constructor(props: Props) {
    super(props);
    (this as any).state = { hasError: false, error: null } as State;
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    const { hasError, error } = (this as any).state as State;
    const { children, fallback } = (this as any).props as Props;

    if (hasError) {
      return fallback ?? (
        <div
          className="min-h-[100dvh] flex items-center justify-center font-sans"
          style={{ background: 'linear-gradient(135deg, #070714 0%, #0d0b2a 55%, #1a0533 100%)' }}
        >
          <div className="glass-card p-10 max-w-md w-full text-center mx-4">
            <div className="text-5xl mb-5">⚠️</div>
            <h2 className="text-xl font-bold text-white mb-2">Algo deu errado</h2>
            <p className="text-white/45 text-sm mb-6">
              {(error as Error)?.message || 'Erro inesperado. Recarregue a página.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn-primary-glass px-6 py-3 rounded-xl text-sm font-bold"
            >
              Recarregar
            </button>
          </div>
        </div>
      );
    }
    return children;
  }
}

export default ErrorBoundary;
