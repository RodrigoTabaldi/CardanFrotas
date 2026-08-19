import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/utils/cn'
import { useUIStore } from '@/store/uiStore'
import { LoadingFallback } from '@/components/ui/Loading'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'

/**
 * Casca da aplicação.
 *
 * Três layouts a partir de um só componente:
 *   < 1024px  sidebar em drawer + barra inferior
 *   ≥ 1024px  sidebar fixa, expandida ou recolhida
 *
 * O conteúdo rola dentro de `#area-conteudo`, não no body, para que a TopBar
 * fique realmente fixa e o iOS não faça bounce na página inteira.
 */
export function MainLayout() {
  const location = useLocation()
  const mobileAberta = useUIStore((s) => s.sidebarMobileAberta)
  const definirSidebarMobile = useUIStore((s) => s.definirSidebarMobile)

  // Trocar de página fecha o drawer e devolve o scroll ao topo
  useEffect(() => {
    definirSidebarMobile(false)
    document.getElementById('area-conteudo')?.scrollTo({ top: 0 })
  }, [location.pathname, definirSidebarMobile])

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--color-bg)]">
      <a
        href="#area-conteudo"
        className="sr-only-focusable fixed left-4 top-4 z-[var(--z-tooltip)] rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white"
      >
        Pular para o conteúdo
      </a>

      <div className="hidden lg:block">
        <Sidebar />
      </div>

      <Dialog.Root open={mobileAberta} onOpenChange={definirSidebarMobile}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-black/50 backdrop-blur-sm data-[state=open]:animate-fade-in lg:hidden" />
          <Dialog.Content
            className={cn(
              'fixed inset-y-0 left-0 z-[var(--z-modal)] w-[var(--sidebar-width)] outline-none lg:hidden',
              'data-[state=open]:animate-slide-in-left',
            )}
          >
            <Dialog.Title className="sr-only">Menu de navegação</Dialog.Title>
            <Dialog.Description className="sr-only">
              Acesso às áreas do FleetTrack Pro
            </Dialog.Description>
            <Sidebar modoDrawer aoNavegar={() => definirSidebarMobile(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex min-w-0 flex-1 flex-col">
        <main
          id="area-conteudo"
          className="scrollbar-slim flex-1 overflow-y-auto pb-[calc(56px+env(safe-area-inset-bottom))] lg:pb-0"
        >
          <Suspense fallback={<LoadingFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <BottomNav />
    </div>
  )
}
