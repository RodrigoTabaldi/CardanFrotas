import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'
import { TopBar } from './TopBar'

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
 * Moldura padrão de uma página: TopBar sticky, cabeçalho e área de conteúdo
 * com largura máxima. Manter isto num só lugar é o que faz oito telas
 * diferentes parecerem o mesmo produto.
 */
export function PageShell({
  titulo,
  descricao,
  acoes,
  children,
  semPadding = false,
  className,
}: PageShellProps) {
  return (
    <>
      <TopBar titulo={titulo} />

      <div className={cn(semPadding ? 'flex flex-1 flex-col' : 'mx-auto w-full max-w-[1440px] p-4 lg:p-6', className)}>
        {!semPadding && (descricao || acoes) && (
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            {descricao && (
              <p className="max-w-2xl text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                {descricao}
              </p>
            )}
            {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
          </div>
        )}

        {children}
      </div>
    </>
  )
}
