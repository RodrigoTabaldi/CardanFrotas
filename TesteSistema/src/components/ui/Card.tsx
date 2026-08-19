import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interativo?: boolean
  selecionado?: boolean
  elevacao?: 'plano' | 'sm' | 'md' | 'lg'
}

const elevacoes = {
  plano: 'shadow-none',
  sm: 'shadow-[var(--card-shadow)]',
  md: 'shadow-[var(--shadow-md)]',
  lg: 'shadow-[var(--shadow-lg)]',
} as const

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, interativo, selecionado, elevacao = 'sm', ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      data-selecionado={selecionado || undefined}
      className={cn(
        'rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--card-bg)]',
        'transition-[box-shadow,border-color,transform] duration-150 ease-out',
        elevacoes[elevacao],
        interativo &&
          'cursor-pointer hover:-translate-y-1 hover:shadow-[var(--card-shadow-hover)] hover:border-[var(--color-border-strong)]',
        selecionado &&
          'border-[var(--color-primary)] ring-[3px] ring-[var(--color-ring)] hover:border-[var(--color-primary)]',
        className,
      )}
      {...props}
    />
  )
})

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardHeader({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn('flex items-start justify-between gap-4 p-5 pb-3', className)}
        {...props}
      />
    )
  },
)

export const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(
  function CardTitle({ className, ...props }, ref) {
    return (
      <h3
        ref={ref}
        className={cn('font-display text-base font-semibold tracking-tight', className)}
        {...props}
      />
    )
  },
)

export const CardDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(
  function CardDescription({ className, ...props }, ref) {
    return (
      <p ref={ref} className={cn('text-[13px] text-[var(--color-text-secondary)]', className)} {...props} />
    )
  },
)

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardContent({ className, ...props }, ref) {
    return <div ref={ref} className={cn('p-5 pt-0', className)} {...props} />
  },
)

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function CardFooter({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cn('flex items-center gap-2 border-t border-[var(--color-border)] p-4', className)}
        {...props}
      />
    )
  },
)
