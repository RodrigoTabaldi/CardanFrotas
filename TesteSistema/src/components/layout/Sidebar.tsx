import { NavLink } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useAuth } from '@/hooks/useAuth'
import { useUIStore } from '@/store/uiStore'
import { Tooltip } from '@/components/ui/Tooltip'
import { Logo } from './Logo'
import { NAVEGACAO } from './navegacao'

interface SidebarProps {
  /** No mobile a sidebar vira drawer: labels sempre visíveis, sem colapso. */
  modoDrawer?: boolean
  aoNavegar?: () => void
}

export function Sidebar({ modoDrawer = false, aoNavegar }: SidebarProps) {
  const colapsada = useUIStore((s) => s.sidebarColapsada) && !modoDrawer
  const alternar = useUIStore((s) => s.alternarSidebar)
  const { temPermissao } = useAuth()

  const grupos = NAVEGACAO.map((grupo) => ({
    ...grupo,
    itens: grupo.itens.filter((item) => temPermissao(item.permissao)),
  })).filter((grupo) => grupo.itens.length > 0)

  return (
    <aside
      className={cn(
        'flex h-full flex-col bg-[var(--color-nav-bg)] text-[var(--color-nav-fg)]',
        'border-r border-[var(--color-nav-border)]',
        'transition-[width] duration-300 ease-in-out',
        colapsada ? 'w-[var(--sidebar-width-collapsed)]' : 'w-[var(--sidebar-width)]',
      )}
    >
      <div
        className={cn(
          'flex h-[var(--nav-height)] shrink-0 items-center border-b border-[var(--color-nav-border)]',
          colapsada ? 'justify-center px-2' : 'justify-between px-5',
        )}
      >
        <NavLink
          to="/dashboard"
          onClick={aoNavegar}
          className="rounded-lg text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-nav-accent)]"
          aria-label="Cardan — ir para o dashboard"
        >
          <Logo variante={colapsada ? 'icone' : 'completo'} tamanho={colapsada ? 34 : 32} pulsante />
        </NavLink>

        {!colapsada && !modoDrawer && (
          <button
            type="button"
            onClick={alternar}
            aria-label="Recolher menu lateral"
            className="rounded-md p-1.5 text-[var(--color-nav-fg)] transition-colors hover:bg-white/10 hover:text-white"
          >
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>

      <nav className="scrollbar-slim flex-1 overflow-y-auto px-3 py-4" aria-label="Navegação principal">
        {grupos.map((grupo) => (
          <div key={grupo.titulo} className="mb-5 last:mb-0">
            {!colapsada && (
              <h2 className="mb-2 px-3 text-[11.5px] font-medium text-[var(--color-nav-fg)]/50">
                {grupo.titulo}
              </h2>
            )}

            <ul className="space-y-0.5">
              {grupo.itens.map((item) => {
                const Icone = item.icone

                const link = (
                  <NavLink
                    to={item.href}
                    end={item.exata}
                    onClick={aoNavegar}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium',
                        'transition-colors duration-150 ease-out',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-nav-accent)]',
                        colapsada && 'justify-center px-0',
                        isActive
                          ? 'bg-[var(--color-nav-active-bg)] text-[var(--color-nav-fg-active)]'
                          : 'text-[var(--color-nav-fg)] hover:bg-white/[0.06] hover:text-[var(--color-nav-fg-active)]',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {/* Marcador de rota ativa: a cor sozinha não basta */}
                        {!colapsada && (
                          <span
                            className={cn(
                              'absolute left-0 h-5 w-0.5 rounded-r-full bg-[var(--color-nav-accent)] transition-opacity duration-150',
                              isActive ? 'opacity-100' : 'opacity-0',
                            )}
                            aria-hidden="true"
                          />
                        )}
                        <Icone className="size-[18px] shrink-0" aria-hidden="true" />
                        {!colapsada && <span className="truncate">{item.rotulo}</span>}
                      </>
                    )}
                  </NavLink>
                )

                return (
                  <li key={item.href} className="relative">
                    {colapsada ? (
                      <Tooltip conteudo={item.rotulo} lado="right" atraso={200}>
                        {link}
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {colapsada && (
        <div className="border-t border-[var(--color-nav-border)] p-2">
          <Tooltip conteudo="Expandir menu" lado="right" atraso={200}>
            <button
              type="button"
              onClick={alternar}
              aria-label="Expandir menu lateral"
              className="flex w-full justify-center rounded-md p-2 transition-colors hover:bg-white/10 hover:text-white"
            >
              <PanelLeftOpen className="size-4" />
            </button>
          </Tooltip>
        </div>
      )}
    </aside>
  )
}
