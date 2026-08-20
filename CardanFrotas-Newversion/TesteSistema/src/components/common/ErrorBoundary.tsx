import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'
import { logger } from '@/utils/logger'
import { Button } from '@/components/ui/Button'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  erro: Error | null
}

/**
 * Última linha de defesa contra tela branca.
 *
 * Um erro de render numa tela não pode derrubar o sistema inteiro para um
 * despachante no meio do turno — mostramos o que aconteceu e um caminho de
 * volta. Em produção, `componentDidCatch` é onde o Sentry entra.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { erro: null }

  static getDerivedStateFromError(erro: Error): State {
    return { erro }
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    logger.error('Erro não tratado na árvore de componentes', {
      mensagem: erro.message,
      componente: info.componentStack,
    })
  }

  private recarregar = () => {
    this.setState({ erro: null })
  }

  render() {
    if (!this.state.erro) return this.props.children
    if (this.props.fallback) return this.props.fallback

    return (
      <div
        role="alert"
        className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center"
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-[var(--color-danger-subtle)] text-[var(--color-danger)]">
          <AlertTriangle className="size-6" />
        </span>

        <div>
          <h2 className="font-display text-lg font-semibold">Algo deu errado nesta tela</h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">
            O restante do sistema continua funcionando. Tente carregar a tela novamente — se
            persistir, avise o suporte informando o horário.
          </p>
        </div>

        {import.meta.env.DEV && (
          <pre className="scrollbar-slim max-w-xl overflow-auto rounded-lg bg-[var(--color-surface-sunken)] p-3 text-left text-xs text-[var(--color-danger-fg)]">
            {this.state.erro.message}
          </pre>
        )}

        <div className="flex gap-2">
          <Button variante="secondary" onClick={() => window.location.assign('/dashboard')}>
            Ir para o dashboard
          </Button>
          <Button icone={<RotateCw />} onClick={this.recarregar}>
            Tentar novamente
          </Button>
        </div>
      </div>
    )
  }
}
