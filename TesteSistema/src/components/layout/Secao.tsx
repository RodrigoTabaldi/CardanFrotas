import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

export interface SecaoProps {
  titulo?: string
  descricao?: string
  acao?: ReactNode
  children: ReactNode
  className?: string
  /** Envolve o conteúdo numa superfície. Reserve para o que precisa de recorte
   *  real — mapa, tabela rolável — e não como moldura decorativa. */
  emSuperficie?: boolean
}

/**
 * Seção de página.
 *
 * Título, fio e conteúdo — sem caixa. Um card só se justifica quando algo
 * precisa mesmo de recorte ou de fundo próprio; usá-lo como moldura padrão
 * transforma a página numa grade de retângulos equivalentes e apaga a
 * hierarquia que o conteúdo já tinha.
 */
export function Secao({
  titulo,
  descricao,
  acao,
  children,
  className,
  emSuperficie = false,
}: SecaoProps) {
  return (
    <section className={cn('mt-10 first:mt-0', className)}>
      {(titulo || acao) && (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pb-2.5">
          <div>
            {titulo && (
              <h2 className="font-display text-[15px] font-semibold tracking-[-0.014em]">
                {titulo}
              </h2>
            )}
            {descricao && (
              <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">{descricao}</p>
            )}
          </div>
          {acao && <div className="flex items-center gap-2">{acao}</div>}
        </div>
      )}

      {emSuperficie ? (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
          {children}
        </div>
      ) : (
        children
      )}
    </section>
  )
}
