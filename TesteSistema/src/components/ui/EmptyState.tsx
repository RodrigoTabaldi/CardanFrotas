import type { ReactNode } from 'react'
import { PackageOpen } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface EmptyStateProps {
  titulo: string
  descricao?: string
  icone?: ReactNode
  acao?: ReactNode
  className?: string
}

/**
 * Estado vazio.
 *
 * A ilustração e o texto entram escalonados (0ms → 60ms → 120ms), o que dá
 * ao vazio a leitura de "terminamos de procurar" em vez de "quebrou".
 */
export function EmptyState({ titulo, descricao, icone, acao, className }: EmptyStateProps) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}
    >
      <div
        className="animate-fade-in mb-4 flex size-14 items-center justify-center rounded-2xl bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] [&_svg]:size-6"
        aria-hidden="true"
      >
        {icone ?? <PackageOpen />}
      </div>

      <h3
        className="animate-slide-up font-display text-base font-semibold"
        style={{ animationDelay: '60ms' }}
      >
        {titulo}
      </h3>

      {descricao && (
        <p
          className="animate-slide-up mt-1.5 max-w-sm text-[13px] leading-relaxed text-[var(--color-text-secondary)]"
          style={{ animationDelay: '120ms' }}
        >
          {descricao}
        </p>
      )}

      {acao && (
        <div className="animate-slide-up mt-5" style={{ animationDelay: '180ms' }}>
          {acao}
        </div>
      )}
    </div>
  )
}
