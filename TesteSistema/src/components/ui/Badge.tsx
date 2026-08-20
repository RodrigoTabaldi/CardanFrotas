import type { HTMLAttributes, ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/utils/cn'

/**
 * Cor nunca carrega o significado sozinha: todo badge de status recebe um
 * ícone ou um ponto, para que a informação sobreviva ao daltonismo e à
 * impressão em preto e branco.
 */
const variantesBadge = cva(
  'inline-flex items-center gap-1.5 font-medium whitespace-nowrap transition-colors duration-150',
  {
    variants: {
      tom: {
        success: '',
        warning: '',
        danger: '',
        info: '',
        neutral: '',
        forecast: '',
      },
      estilo: { soft: '', solid: '', outline: '' },
      tamanho: {
        sm: 'h-5 px-2 text-[11px] rounded-md',
        md: 'h-6 px-2.5 text-xs rounded-md',
      },
    },
    compoundVariants: [
      // soft — o padrão em tabelas e listas, onde o badge não deve gritar
      { tom: 'success', estilo: 'soft', class: 'bg-[var(--color-success-subtle)] text-[var(--color-success-fg)]' },
      { tom: 'warning', estilo: 'soft', class: 'bg-[var(--color-warning-subtle)] text-[var(--color-warning-fg)]' },
      { tom: 'danger', estilo: 'soft', class: 'bg-[var(--color-danger-subtle)] text-[var(--color-danger-fg)]' },
      { tom: 'info', estilo: 'soft', class: 'bg-[var(--color-info-subtle)] text-[var(--color-info-fg)]' },
      { tom: 'forecast', estilo: 'soft', class: 'bg-[var(--color-forecast-subtle)] text-[var(--color-forecast-fg)]' },
      { tom: 'neutral', estilo: 'soft', class: 'bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)]' },

      { tom: 'success', estilo: 'solid', class: 'bg-[var(--color-success)] text-white' },
      { tom: 'warning', estilo: 'solid', class: 'bg-[var(--color-warning)] text-white' },
      { tom: 'danger', estilo: 'solid', class: 'bg-[var(--color-danger)] text-white' },
      { tom: 'info', estilo: 'solid', class: 'bg-[var(--color-info)] text-white' },
      { tom: 'forecast', estilo: 'solid', class: 'bg-[var(--color-forecast)] text-white' },
      { tom: 'neutral', estilo: 'solid', class: 'bg-[var(--color-text-secondary)] text-white' },

      { tom: 'success', estilo: 'outline', class: 'border border-[var(--color-success)] text-[var(--color-success-fg)]' },
      { tom: 'warning', estilo: 'outline', class: 'border border-[var(--color-warning)] text-[var(--color-warning-fg)]' },
      { tom: 'danger', estilo: 'outline', class: 'border border-[var(--color-danger)] text-[var(--color-danger-fg)]' },
      { tom: 'info', estilo: 'outline', class: 'border border-[var(--color-info)] text-[var(--color-info-fg)]' },
      { tom: 'forecast', estilo: 'outline', class: 'border border-[var(--color-forecast)] text-[var(--color-forecast-fg)]' },
      { tom: 'neutral', estilo: 'outline', class: 'border border-[var(--color-border-strong)] text-[var(--color-text-secondary)]' },
    ],
    defaultVariants: { tom: 'neutral', estilo: 'soft', tamanho: 'md' },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof variantesBadge> {
  icone?: ReactNode
  /** Ponto colorido à esquerda — para status que não têm ícone próprio. */
  ponto?: boolean
  /** Anima o ponto, sinalizando um estado ao vivo (veículo em trânsito). */
  pulsante?: boolean
}

export function Badge({
  className,
  tom,
  estilo,
  tamanho,
  icone,
  ponto,
  pulsante,
  children,
  ...props
}: BadgeProps) {
  return (
    <span className={cn(variantesBadge({ tom, estilo, tamanho }), className)} {...props}>
      {ponto && (
        <span className="relative flex size-1.5" aria-hidden="true">
          {pulsante && (
            <span className="animate-pulse-ring absolute inline-flex size-full rounded-full bg-current" />
          )}
          <span className="relative inline-flex size-1.5 rounded-full bg-current" />
        </span>
      )}
      {icone}
      {children}
    </span>
  )
}

export { variantesBadge }
