import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Bell, ChevronDown, LogOut, Menu, Monitor, Moon, Search, Sun, UserCog } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useAuth } from '@/hooks/useAuth'
import { useAlertas, useMarcarTodosAlertasLidos } from '@/hooks/useDashboard'
import { useUIStore, type Tema } from '@/store/uiStore'
import { PERFIS_USUARIO } from '@/utils/constants'
import { formatarTempoRelativo } from '@/utils/formatters'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { Logo } from './Logo'
import { NAVEGACAO } from './navegacao'

const itensMenu =
  'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] outline-none transition-colors data-[highlighted]:bg-[var(--color-surface-hover)]'

const conteudoMenu = cn(
  'z-[var(--z-modal)] min-w-[220px] rounded-xl border border-[var(--color-border)]',
  'bg-[var(--color-surface)] p-1.5 text-[var(--color-text)] shadow-[var(--shadow-xl)]',
  'data-[state=open]:animate-scale-in',
)

/**
 * Barra superior única — logotipo, navegação primária achatada e os
 * controles de conta, tudo no trilho grafite do brand board.
 *
 * Substitui a sidebar fixa em telas ≥1024px: os grupos de `NAVEGACAO` viram
 * uma fila horizontal porque não há mais coluna lateral para carregar os
 * títulos de seção — a hierarquia agora vive só na ordem dos itens.
 */
export function TopNav() {
  const navigate = useNavigate()
  const { usuario, sair, temPermissao } = useAuth()
  const definirSidebarMobile = useUIStore((s) => s.definirSidebarMobile)
  const tema = useUIStore((s) => s.tema)
  const definirTema = useUIStore((s) => s.definirTema)
  const alternarTema = useUIStore((s) => s.alternarTema)

  const { data: alertas = [] } = useAlertas()
  const marcarTodos = useMarcarTodosAlertasLidos()
  const naoLidos = alertas.filter((a) => !a.lido)
  const criticos = naoLidos.filter((a) => a.severidade === 'critico').length

  const [rolou, setRolou] = useState(false)
  useEffect(() => {
    const alvo = document.getElementById('area-conteudo')
    if (!alvo) return
    const aoRolar = () => setRolou(alvo.scrollTop > 8)
    alvo.addEventListener('scroll', aoRolar, { passive: true })
    return () => alvo.removeEventListener('scroll', aoRolar)
  }, [])

  async function encerrar() {
    await sair()
    navigate('/login', { replace: true })
  }

  const itens = NAVEGACAO.flatMap((grupo) => grupo.itens).filter((item) => temPermissao(item.permissao))

  const opcoesTema: Array<{ valor: Tema; rotulo: string; icone: typeof Sun }> = [
    { valor: 'light', rotulo: 'Claro', icone: Sun },
    { valor: 'dark', rotulo: 'Escuro', icone: Moon },
    { valor: 'system', rotulo: 'Automático', icone: Monitor },
  ]

  return (
    <header
      className={cn(
        'sticky top-0 z-[var(--z-sticky)] flex h-[var(--nav-height)] shrink-0 items-center gap-1',
        'bg-[var(--color-nav-bg)] px-3 text-[var(--color-nav-fg)] lg:px-5',
        'border-b border-[var(--color-nav-border)] transition-shadow duration-300 ease-in-out',
        rolou && 'shadow-[var(--shadow-md)]',
      )}
    >
      <Button
        variante="ghost"
        tamanho="icone-sm"
        className="text-[var(--color-nav-fg)] hover:bg-white/10 hover:text-white lg:hidden"
        onClick={() => definirSidebarMobile(true)}
        aria-label="Abrir menu"
      >
        <Menu />
      </Button>

      <Link
        to="/dashboard"
        className="mr-2 shrink-0 rounded-lg text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-nav-accent)] lg:mr-4"
        aria-label="Cardan — ir para o dashboard"
      >
        <Logo tamanho={30} assinatura={false} className="hidden sm:inline-flex" />
        <Logo tamanho={30} variante="icone" className="sm:hidden" />
      </Link>

      <nav
        className="scrollbar-oculta hidden min-w-0 flex-1 items-stretch gap-0.5 overflow-x-auto lg:flex"
        aria-label="Navegação principal"
      >
        {itens.map((item) => {
          const Icone = item.icone
          return (
            <NavLink
              key={item.href}
              to={item.href}
              end={item.exata}
              title={item.rotulo}
              className={({ isActive }) =>
                cn(
                  'relative flex shrink-0 items-center gap-0 px-2 text-[13px] font-medium 2xl:gap-1.5',
                  'transition-colors duration-150 ease-out',
                  isActive
                    ? 'text-[var(--color-nav-fg-active)]'
                    : 'text-[var(--color-nav-fg)] hover:text-[var(--color-nav-fg-active)]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {/* Três modos, calibrados pela largura que os nove itens realmente
                      ocupam: só ícone até 1240px, só rótulo até 1536px, e os dois
                      juntos daí para cima — onde sobra folga para ambos. O rótulo
                      nunca sai do DOM: vira sr-only para o leitor de tela continuar
                      anunciando o destino. */}
                  <Icone className="block size-4 shrink-0 min-[1240px]:hidden 2xl:block" aria-hidden="true" />
                  <span className="sr-only whitespace-nowrap min-[1240px]:not-sr-only">{item.rotulo}</span>
                  <span
                    className={cn(
                      'absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-[var(--color-nav-accent)] transition-opacity duration-150',
                      isActive ? 'opacity-100' : 'opacity-0',
                    )}
                    aria-hidden="true"
                  />
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        <Tooltip conteudo="Buscar (⌘K)">
          <Button
            variante="ghost"
            tamanho="icone-sm"
            className="text-[var(--color-nav-fg)] hover:bg-white/10 hover:text-white"
            aria-label="Buscar"
          >
            <Search />
          </Button>
        </Tooltip>

        <Tooltip conteudo={tema === 'dark' ? 'Tema claro' : 'Tema escuro'}>
          <Button
            variante="ghost"
            tamanho="icone-sm"
            className="text-[var(--color-nav-fg)] hover:bg-white/10 hover:text-white"
            onClick={alternarTema}
            aria-label="Alternar tema"
          >
            <span className="relative block size-4">
              <Sun
                className={cn(
                  'absolute inset-0 transition-all duration-300',
                  tema === 'dark' ? 'rotate-0 opacity-100' : 'rotate-90 opacity-0',
                )}
              />
              <Moon
                className={cn(
                  'absolute inset-0 transition-all duration-300',
                  tema === 'dark' ? '-rotate-90 opacity-0' : 'rotate-0 opacity-100',
                )}
              />
            </span>
          </Button>
        </Tooltip>

        {/* Notificações */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button
              variante="ghost"
              tamanho="icone-sm"
              className="relative text-[var(--color-nav-fg)] hover:bg-white/10 hover:text-white"
              aria-label={`Alertas — ${naoLidos.length} não lidos`}
            >
              <Bell />
              {naoLidos.length > 0 && (
                <span
                  className={cn(
                    'absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1',
                    'text-[10px] font-semibold text-white',
                    criticos > 0 ? 'bg-[var(--color-danger)]' : 'bg-[var(--color-warning)]',
                  )}
                >
                  {naoLidos.length > 9 ? '9+' : naoLidos.length}
                </span>
              )}
            </Button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={8} className={cn(conteudoMenu, 'w-[340px] p-0')}>
              <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
                <span className="text-sm font-semibold">Alertas</span>
                {naoLidos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => marcarTodos.mutate()}
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    Marcar todos como lidos
                  </button>
                )}
              </div>

              <div className="scrollbar-slim max-h-[380px] overflow-y-auto">
                {alertas.length === 0 && (
                  <p className="px-4 py-8 text-center text-[13px] text-[var(--color-text-muted)]">
                    Nenhum alerta no momento.
                  </p>
                )}

                {alertas.slice(0, 12).map((alerta) => (
                  <DropdownMenu.Item
                    key={alerta.id}
                    onSelect={() => alerta.href && navigate(alerta.href)}
                    className={cn(
                      'flex cursor-pointer gap-3 border-b border-[var(--color-border)] px-4 py-3 outline-none last:border-0',
                      'transition-colors data-[highlighted]:bg-[var(--color-surface-hover)]',
                      !alerta.lido && 'bg-[var(--color-primary-subtle)]/40',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        alerta.severidade === 'critico'
                          ? 'bg-[var(--color-danger)]'
                          : alerta.severidade === 'aviso'
                            ? 'bg-[var(--color-warning)]'
                            : 'bg-[var(--color-info)]',
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{alerta.titulo}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-text-secondary)]">
                        {alerta.descricao}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                        {formatarTempoRelativo(alerta.timestamp)}
                      </p>
                    </div>
                  </DropdownMenu.Item>
                ))}
              </div>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {/* Perfil */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className={cn(
                'ml-1 flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors',
                'hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-nav-accent)]',
              )}
            >
              <Avatar nome={usuario?.nome ?? '—'} url={usuario?.avatarUrl} tamanho="sm" />
              {/* O nome aparece onde há largura sobrando: no tablet, antes do menu
                  horizontal existir, e de novo nas telas largas. Entre lg e 2xl a
                  fila de itens tem prioridade — o avatar já identifica a conta. */}
              <span className="hidden text-left leading-tight md:block lg:hidden 2xl:block">
                <span className="block max-w-[104px] truncate text-[12px] font-medium text-[var(--color-nav-fg-active)]">
                  {usuario?.nome}
                </span>
                <span className="block text-[10px] text-[var(--color-nav-fg)]">
                  {usuario ? PERFIS_USUARIO[usuario.tipo].rotulo : ''}
                </span>
              </span>
              <ChevronDown className="size-3.5 text-[var(--color-nav-fg)]" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={8} className={conteudoMenu}>
              <div className="border-b border-[var(--color-border)] px-2.5 pb-2.5 pt-1.5">
                <p className="truncate text-[13px] font-medium">{usuario?.nome}</p>
                <p className="truncate text-xs text-[var(--color-text-muted)]">{usuario?.email}</p>
              </div>

              <DropdownMenu.Label className="px-2.5 pb-1 pt-2 text-[11.5px] font-medium text-[var(--color-text-muted)]">
                Tema
              </DropdownMenu.Label>

              {opcoesTema.map(({ valor, rotulo, icone: Icone }) => (
                <DropdownMenu.Item
                  key={valor}
                  onSelect={() => definirTema(valor)}
                  className={cn(itensMenu, tema === valor && 'text-[var(--color-primary)]')}
                >
                  <Icone className="size-4" />
                  {rotulo}
                  {tema === valor && <span className="ml-auto text-xs">✓</span>}
                </DropdownMenu.Item>
              ))}

              <DropdownMenu.Separator className="my-1.5 h-px bg-[var(--color-border)]" />

              <DropdownMenu.Item asChild className={itensMenu}>
                <Link to="/configuracao">
                  <UserCog className="size-4" />
                  Configurações
                </Link>
              </DropdownMenu.Item>

              <DropdownMenu.Item
                onSelect={encerrar}
                className={cn(itensMenu, 'text-[var(--color-danger-fg)]')}
              >
                <LogOut className="size-4" />
                Sair
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  )
}
