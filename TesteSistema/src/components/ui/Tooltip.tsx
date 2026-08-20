import type { ReactNode } from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { cn } from '@/utils/cn'

export const TooltipProvider = TooltipPrimitive.Provider

export interface TooltipProps {
  conteudo: ReactNode
  children: ReactNode
  lado?: 'top' | 'right' | 'bottom' | 'left'
  /** ms antes de aparecer — 500 evita tooltips piscando ao varrer a tela. */
  atraso?: number
}

export function Tooltip({ conteudo, children, lado = 'top', atraso = 500 }: TooltipProps) {
  if (!conteudo) return <>{children}</>

  return (
    <TooltipPrimitive.Root delayDuration={atraso}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={lado}
          sideOffset={6}
          collisionPadding={12}
          className={cn(
            'z-[var(--z-tooltip)] max-w-[250px] rounded-md px-2.5 py-1.5',
            'bg-[var(--grafite-950)] text-xs leading-snug text-[var(--osso-50)] shadow-[var(--shadow-lg)]',
            'dark:bg-[var(--color-surface-raised)] dark:text-[var(--color-text)] dark:border dark:border-[var(--color-border)]',
            'data-[state=delayed-open]:animate-scale-in',
          )}
        >
          {conteudo}
          <TooltipPrimitive.Arrow className="fill-[var(--grafite-950)] dark:fill-[var(--color-surface-raised)]" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
