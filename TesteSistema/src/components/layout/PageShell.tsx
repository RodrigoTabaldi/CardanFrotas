import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

export interface PageShellProps {
  titulo: string
  descricao?: string
  acoes?: ReactNode
  children: ReactNode
  /** Ocupa toda a viewport sem padding — para a tela de mapa. */
  semPadding?: boolean
  className?: string
}

/**
 * Moldura padrão de uma página: título no corpo do conteúdo, não numa barra
 * fixa — a TopNav já é o elemento persistente. Manter isto num só lugar é o
 * que faz oito telas diferentes parecerem o mesmo produto.
 */
export function PageShell({
  titulo,
  descricao,
  acoes,
  children,
  semPadding = false,
  className,
}: PageShellProps) {
  if (semPadding) {
    return <div className={cn('flex flex-1 flex-col', className)}>{children}</div>
  }

  return (
    <div className={cn('mx-auto w-full max-w-[1440px] p-4 lg:p-6', className)}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight lg:text-[22px]">{titulo}</h1>
          {descricao && (
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
              {descricao}
            </p>
          )}
        </div>
        {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
      </div>

      {children}
    </div>
  )
}
