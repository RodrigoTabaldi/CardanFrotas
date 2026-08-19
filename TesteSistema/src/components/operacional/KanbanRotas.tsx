import { useState } from 'react'
import type { Rota, StatusRota } from '@/types'
import { cn } from '@/utils/cn'
import { STATUS_ROTA } from '@/utils/constants'
import { formatarMoeda } from '@/utils/formatters'
import { useAlterarStatusRota } from '@/hooks/useRotas'
import { RotaCard } from './RotaCard'

const COLUNAS: StatusRota[] = ['planejada', 'iniciada', 'entregue', 'cancelada']

/**
 * Transições permitidas. Uma rota entregue não volta a "planejada", e uma
 * cancelada não é reaberta — quem precisa disso cria uma nova rota, e o
 * histórico da original fica preservado para auditoria.
 */
const TRANSICOES: Record<StatusRota, StatusRota[]> = {
  planejada: ['iniciada', 'cancelada'],
  iniciada: ['entregue', 'cancelada'],
  atrasada: ['entregue', 'cancelada'],
  entregue: [],
  cancelada: [],
}

export interface KanbanRotasProps {
  rotas: Rota[]
  aoAbrir: (rota: Rota) => void
}

export function KanbanRotas({ rotas, aoAbrir }: KanbanRotasProps) {
  const alterarStatus = useAlterarStatusRota()
  const [arrastando, setArrastando] = useState<Rota | null>(null)
  const [colunaAlvo, setColunaAlvo] = useState<StatusRota | null>(null)

  function podeSoltar(destino: StatusRota): boolean {
    if (!arrastando) return false
    if (arrastando.status === destino) return false
    return TRANSICOES[arrastando.status].includes(destino)
  }

  function soltar(destino: StatusRota) {
    if (arrastando && podeSoltar(destino)) {
      alterarStatus.mutate({ id: arrastando.id, status: destino })
    }
    setArrastando(null)
    setColunaAlvo(null)
  }

  return (
    <div className="scrollbar-slim -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:px-0">
      {COLUNAS.map((coluna) => {
        // "atrasada" é uma rota iniciada que estourou o prazo — mesma coluna,
        // destacada dentro dela, em vez de uma quinta coluna quase sempre vazia
        const itens = rotas.filter((r) =>
          coluna === 'iniciada' ? r.status === 'iniciada' || r.status === 'atrasada' : r.status === coluna,
        )
        const total = itens.reduce((acc, r) => acc + r.valorFrete, 0)
        const aceita = podeSoltar(coluna)
        const destacada = colunaAlvo === coluna && aceita

        return (
          <section
            key={coluna}
            onDragOver={(e) => {
              if (!aceita) return
              e.preventDefault()
              setColunaAlvo(coluna)
            }}
            onDragLeave={() => setColunaAlvo((c) => (c === coluna ? null : c))}
            onDrop={(e) => {
              e.preventDefault()
              soltar(coluna)
            }}
            className={cn(
              'flex w-[280px] shrink-0 flex-col rounded-xl border bg-[var(--color-surface-sunken)] transition-colors duration-150',
              destacada
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]'
                : 'border-[var(--color-border)]',
              arrastando && !aceita && arrastando.status !== coluna && 'opacity-45',
            )}
            aria-label={`${STATUS_ROTA[coluna].rotulo} — ${itens.length} rotas`}
          >
            <header className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-3 py-2.5">
              <span className="flex items-center gap-2 text-[13px] font-semibold">
                <span
                  className={cn(
                    'size-2 rounded-full',
                    coluna === 'planejada' && 'bg-[var(--color-text-muted)]',
                    coluna === 'iniciada' && 'bg-[var(--color-info)]',
                    coluna === 'entregue' && 'bg-[var(--color-success)]',
                    coluna === 'cancelada' && 'bg-[var(--color-danger)]',
                  )}
                  aria-hidden="true"
                />
                {STATUS_ROTA[coluna].rotulo}
                <span className="tabular rounded bg-[var(--color-surface-hover)] px-1.5 text-[11px] text-[var(--color-text-secondary)]">
                  {itens.length}
                </span>
              </span>
              <span className="tabular text-[11px] text-[var(--color-text-muted)]">
                {formatarMoeda(total)}
              </span>
            </header>

            <div className="scrollbar-slim flex max-h-[calc(100dvh-320px)] flex-col gap-2 overflow-y-auto p-2">
              {itens.length === 0 && (
                <p className="px-2 py-6 text-center text-xs text-[var(--color-text-muted)]">
                  {destacada ? 'Solte aqui' : 'Nenhuma rota'}
                </p>
              )}

              {itens.map((rota) => (
                <RotaCard
                  key={rota.id}
                  rota={rota}
                  compacto
                  aoAbrir={aoAbrir}
                  draggable={TRANSICOES[rota.status].length > 0}
                  onDragStart={() => setArrastando(rota)}
                  className={cn(
                    arrastando?.id === rota.id && 'opacity-50 shadow-xl',
                    rota.status === 'atrasada' &&
                      'border-l-2 border-l-[var(--color-warning)]',
                  )}
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
