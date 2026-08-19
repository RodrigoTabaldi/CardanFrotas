import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

/**
 * Botão do produto.
 *
 * Sobre movimento: um gestor de frota clica nestes botões centenas de vezes
 * por dia. Por isso não há entrada animada, nem ripple, nem spring — só
 * 150ms de mudança de cor e um afundamento de 50ms no clique. Feedback que
 * se sente, mas nunca se nota.
 */
const variantesBotao = cva(
  [
    'relative inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'font-medium select-none',
    'transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out',
    'active:scale-[0.98] active:duration-[50ms]',
    'disabled:pointer-events-none disabled:opacity-50',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
    '[&_svg]:shrink-0 [&_svg]:pointer-events-none',
  ],
  {
    variants: {
      variante: {
        primary:
          'bg-[var(--color-primary)] text-[var(--color-primary-fg)] shadow-xs hover:bg-[var(--color-primary-hover)] hover:shadow-sm',
        secondary:
          'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] shadow-xs hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-border-strong)]',
        ghost:
          'bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]',
        danger:
          'bg-[var(--color-danger)] text-white shadow-xs hover:brightness-110 hover:shadow-sm',
        subtle:
          'bg-[var(--color-primary-subtle)] text-[var(--color-primary)] hover:brightness-95 dark:hover:brightness-125',
        link: 'bg-transparent text-[var(--color-primary)] underline-offset-4 hover:underline active:scale-100 px-0',
      },
      tamanho: {
        sm: 'h-8 px-3 text-[13px] rounded-md [&_svg]:size-3.5',
        md: 'h-10 px-4 text-sm rounded-md [&_svg]:size-4',
        lg: 'h-12 px-6 text-[15px] rounded-lg [&_svg]:size-[18px]',
        icone: 'h-10 w-10 rounded-md [&_svg]:size-4',
        'icone-sm': 'h-8 w-8 rounded-md [&_svg]:size-3.5',
      },
      larguraTotal: { true: 'w-full', false: '' },
    },
    defaultVariants: { variante: 'primary', tamanho: 'md', larguraTotal: false },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof variantesBotao> {
  carregando?: boolean
  icone?: ReactNode
  posicaoIcone?: 'esquerda' | 'direita'
  /** Renderiza no elemento filho (Link, a, …) preservando o estilo. */
  asChild?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variante,
    tamanho,
    larguraTotal,
    carregando = false,
    icone,
    posicaoIcone = 'esquerda',
    disabled,
    children,
    asChild = false,
    ...props
  },
  ref,
) {
  const Componente = asChild ? Slot : 'button'

  // Com asChild o Slot exige um único filho — não podemos injetar spinner/ícone
  const conteudo = asChild ? (
    children
  ) : (
    <>
      {carregando && <Loader2 className="animate-spin-fast" aria-hidden="true" />}
      {!carregando && icone && posicaoIcone === 'esquerda' && icone}
      {children}
      {!carregando && icone && posicaoIcone === 'direita' && icone}
    </>
  )

  return (
    <Componente
      ref={ref}
      className={cn(variantesBotao({ variante, tamanho, larguraTotal }), className)}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      {...props}
    >
      {conteudo}
    </Componente>
  )
})

export { variantesBotao }
