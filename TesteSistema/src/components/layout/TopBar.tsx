import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Bell, ChevronDown, LogOut, Menu, Monitor, Moon, Search, Sun, UserCog } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useAuth } from '@/hooks/useAuth'
import { useAlertas, useMarcarTodosAlertasLidos } from '@/hooks/useDashboard'
import { useUIStore, type Tema } from '@/store/uiStore'
import { PERFIS_USUARIO } from '@/utils/constants'
import { formatarTempoRelativo } from '@/utils/formatters'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'

const itensMenu =
  'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] outline-none transition-colors data-[highlighted]:bg-[var(--color-surface-hover)]'

const conteudoMenu = cn(
  'z-[var(--z-modal)] min-w-[220px] rounded-xl border border-[var(--color-border)]',
  'bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-xl)]',
  'data-[state=open]:animate-scale-in',
)

export function TopBar({ titulo }: { titulo?: string }) {
  const navigate = useNavigate()
  const { usuario, sair } = useAuth()
  const definirSidebarMobile = useUIStore((s) => s.definirSidebarMobile)
  const tema = useUIStore((s) => s.tema)
  const definirTema = useUIStore((s) => s.definirTema)
  const alternarTema = useUIStore((s) => s.alternarTema)

  const { data: alertas = [] } = useAlertas()
  const marcarTodos = useMarcarTodosAlertasLidos()
  const naoLidos = alertas.filter((a) => !a.lido)
  const criticos = naoLidos.filter((a) => a.severidade === 'critico').length

  // Elevação só aparece quando há conteúdo rolado por baixo da barra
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

  const opcoesTema: Array<{ valor: Tema; rotulo: string; icone: typeof Sun }> = [
    { valor: 'light', rotulo: 'Claro', icone: Sun },
    { valor: 'dark', rotulo: 'Escuro', icone: Moon },
    { valor: 'system', rotulo: 'Automático', icone: Monitor },
  ]

  return (
    <header
      className={cn(
        'sticky top-0 z-[var(--z-sticky)] flex h-[var(--nav-height)] shrink-0 items-center gap-3',
        'border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 px-4 backdrop-blur-md lg:px-6',
        'transition-shadow duration-300 ease-in-out',
        rolou && 'shadow-[var(--shadow-sm)]',
      )}
    >
      <Button
        variante="ghost"
        tamanho="icone-sm"
        className="lg:hidden"
        onClick={() => definirSidebarMobile(true)}
        aria-label="Abrir menu"
      >
        <Menu />
      </Button>

      {titulo && (
        <h1 className="truncate font-display text-base font-semibold tracking-tight lg:text-lg">
          {titulo}
        </h1>
      )}

      <div className="ml-auto flex items-center gap-1">
        <Tooltip conteudo="Buscar (⌘K)">
          <Button variante="ghost" tamanho="icone-sm" aria-label="Buscar">
            <Search />
          </Button>
        </Tooltip>

        <Tooltip conteudo={tema === 'dark' ? 'Tema claro' : 'Tema escuro'}>
          <Button variante="ghost" tamanho="icone-sm" onClick={alternarTema} aria-label="Alternar tema">
            {/* Ambos os ícones ficam montados e trocam por opacidade/rotação:
                remontar causaria um salto de layout de 1px */}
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
              className="relative"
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
              className="ml-1 flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              <Avatar nome={usuario?.nome ?? '—'} url={usuario?.avatarUrl} tamanho="sm" />
              <span className="hidden text-left leading-tight md:block">
                <span className="block max-w-[140px] truncate text-[13px] font-medium">
                  {usuario?.nome}
                </span>
                <span className="block text-[11px] text-[var(--color-text-muted)]">
                  {usuario ? PERFIS_USUARIO[usuario.tipo].rotulo : ''}
                </span>
              </span>
              <ChevronDown className="size-3.5 text-[var(--color-text-muted)]" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={8} className={conteudoMenu}>
              <div className="border-b border-[var(--color-border)] px-2.5 pb-2.5 pt-1.5">
                <p className="truncate text-[13px] font-medium">{usuario?.nome}</p>
                <p className="truncate text-xs text-[var(--color-text-muted)]">{usuario?.email}</p>
                <Badge tom="info" tamanho="sm" className="mt-2">
                  {usuario ? PERFIS_USUARIO[usuario.tipo].rotulo : ''}
                </Badge>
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
