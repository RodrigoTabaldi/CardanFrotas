import { NavLink } from 'react-router-dom'
import { cn } from '@/utils/cn'
import { useAuth } from '@/hooks/useAuth'
import { NAVEGACAO_MOBILE } from './navegacao'

/**
 * Barra inferior do mobile.
 *
 * Fica acima do inset seguro do iOS e some em telas grandes, onde a sidebar
 * assume. Os alvos têm 44px de altura mínima — o piso do WCAG para toque.
 */
export function BottomNav() {
  const { temPermissao } = useAuth()
  const itens = NAVEGACAO_MOBILE.filter((item) => temPermissao(item.permissao))

  if (itens.length === 0) return null

  return (
    <nav
      className={cn(
        'fixed inset-x-0 bottom-0 z-[var(--z-sidebar)] flex lg:hidden',
        'border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md',
        'pb-[env(safe-area-inset-bottom)]',
      )}
      aria-label="Navegação principal"
    >
      {itens.map((item) => {
        const Icone = item.icone

        return (
          <NavLink
            key={item.href}
            to={item.href}
            end={item.exata}
            className={({ isActive }) =>
              cn(
                'flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 px-1 py-2',
                'text-[10px] font-medium transition-colors duration-150',
                isActive
                  ? 'text-[var(--color-primary)]'
                  : 'text-[var(--color-text-muted)] active:text-[var(--color-text-secondary)]',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative">
                  <Icone className="size-5" aria-hidden="true" />
                  {isActive && (
                    <span
                      className="absolute -top-2 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-[var(--color-primary)]"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="truncate">{item.rotulo}</span>
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}
