import * as AvatarPrimitive from '@radix-ui/react-avatar'
import { cn } from '@/utils/cn'
import { iniciais } from '@/utils/formatters'

const tamanhos = {
  sm: 'size-7 text-[11px]',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
} as const

export interface AvatarProps {
  nome: string
  url?: string
  tamanho?: keyof typeof tamanhos
  className?: string
}

/**
 * A cor de fundo deriva do nome, então a mesma pessoa recebe sempre o mesmo
 * tom — o que ajuda a reconhecê-la numa lista antes mesmo de ler o texto.
 */
function tomPorNome(nome: string): string {
  const soma = nome.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const tons = [
    'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]',
    'bg-[var(--color-success-subtle)] text-[var(--color-success-fg)]',
    'bg-[var(--color-warning-subtle)] text-[var(--color-warning-fg)]',
    'bg-[var(--color-info-subtle)] text-[var(--color-info-fg)]',
    'bg-[var(--color-forecast-subtle)] text-[var(--color-forecast-fg)]',
  ]
  return tons[soma % tons.length]
}

export function Avatar({ nome, url, tamanho = 'md', className }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full',
        tamanhos[tamanho],
        className,
      )}
    >
      {url && (
        <AvatarPrimitive.Image
          src={url}
          alt={nome}
          loading="lazy"
          className="size-full object-cover"
        />
      )}
      <AvatarPrimitive.Fallback
        delayMs={url ? 300 : 0}
        className={cn('flex size-full items-center justify-center font-semibold', tomPorNome(nome))}
      >
        {iniciais(nome)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  )
}
