import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

export function Spinner({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <Loader2
      className={cn('animate-spin-fast size-4 text-[var(--color-primary)]', className)}
      aria-hidden="true"
      {...props}
    />
  )
}

/**
 * Skeleton com a forma do conteúdo que vai substituí-lo. O objetivo é que a
 * página não salte quando os dados chegam — por isso as alturas espelham as
 * dos componentes reais.
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-skeleton rounded-md bg-[var(--color-surface-hover)]', className)}
      aria-hidden="true"
      {...props}
    />
  )
}

export function SkeletonKPI() {
  return (
    <div className="rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--card-bg)] p-5">
      <div className="flex items-start justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="size-9 rounded-lg" />
      </div>
      <Skeleton className="mt-4 h-8 w-28" />
      <Skeleton className="mt-2 h-3 w-16" />
    </div>
  )
}

export function SkeletonTabela({ linhas = 5, colunas = 5 }: { linhas?: number; colunas?: number }) {
  return (
    <div className="space-y-px" aria-hidden="true">
      {Array.from({ length: linhas }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5">
          {Array.from({ length: colunas }).map((_, j) => (
            <Skeleton
              key={j}
              className="h-3.5"
              // Larguras irregulares imitam texto real; barras idênticas
              // parecem uma tabela vazia, não uma carregando.
              style={{ width: j === 0 ? '18%' : `${10 + ((i + j) % 4) * 5}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export function SkeletonGrafico({ altura = 260 }: { altura?: number }) {
  const barras = [45, 70, 55, 85, 62, 90, 48, 75, 66, 82, 58, 71]

  return (
    <div className="flex items-end gap-2 px-1" style={{ height: altura }} aria-hidden="true">
      {barras.map((h, i) => (
        <Skeleton key={i} className="flex-1 rounded-t-sm" style={{ height: `${h}%` }} />
      ))}
    </div>
  )
}

export function LoadingFallback({ mensagem = 'Carregando…' }: { mensagem?: string }) {
  return (
    <div
      className="flex min-h-[50vh] flex-col items-center justify-center gap-3"
      role="status"
      aria-live="polite"
    >
      <Spinner className="size-7" />
      <p className="text-sm text-[var(--color-text-secondary)]">{mensagem}</p>
    </div>
  )
}

export interface ProgressBarProps {
  valor: number
  className?: string
  tom?: 'primary' | 'success' | 'warning' | 'danger'
  rotulo?: string
  mostrarValor?: boolean
}

const tonsBarra = {
  primary: 'bg-[var(--color-primary)]',
  success: 'bg-[var(--color-success)]',
  warning: 'bg-[var(--color-warning)]',
  danger: 'bg-[var(--color-danger)]',
} as const

export function ProgressBar({
  valor,
  className,
  tom = 'primary',
  rotulo,
  mostrarValor = false,
}: ProgressBarProps) {
  const limitado = Math.min(100, Math.max(0, valor))

  return (
    <div className={cn('w-full', className)}>
      {(rotulo || mostrarValor) && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          {rotulo && <span className="text-[var(--color-text-secondary)]">{rotulo}</span>}
          {mostrarValor && <span className="tabular font-medium">{limitado.toFixed(0)}%</span>}
        </div>
      )}

      <div
        role="progressbar"
        aria-valuenow={Math.round(limitado)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={rotulo}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-hover)]"
      >
        <div
          className={cn('h-full rounded-full transition-[width] duration-500 ease-out', tonsBarra[tom])}
          style={{ width: `${limitado}%` }}
        />
      </div>
    </div>
  )
}
