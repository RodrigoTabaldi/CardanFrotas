import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Tema = 'light' | 'dark' | 'system'

interface UIState {
  tema: Tema
  sidebarColapsada: boolean
  sidebarMobileAberta: boolean

  definirTema: (tema: Tema) => void
  alternarTema: () => void
  alternarSidebar: () => void
  definirSidebarMobile: (aberta: boolean) => void
}

function temaEfetivoEscuro(tema: Tema): boolean {
  if (tema === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches
  return tema === 'dark'
}

export function aplicarTema(tema: Tema) {
  document.documentElement.classList.toggle('dark', temaEfetivoEscuro(tema))
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      tema: 'system',
      sidebarColapsada: false,
      sidebarMobileAberta: false,

      definirTema(tema) {
        aplicarTema(tema)
        set({ tema })
      },

      /**
       * O toggle da barra superior alterna claro/escuro concretamente.
       * Estando em "system", parte do que o sistema mostra agora e inverte —
       * clicar sempre muda o que está na tela, que é a expectativa.
       */
      alternarTema() {
        const atual = get().tema
        const escuroAgora = temaEfetivoEscuro(atual)
        const proximo: Tema = escuroAgora ? 'light' : 'dark'
        aplicarTema(proximo)
        set({ tema: proximo })
      },

      alternarSidebar: () => set((s) => ({ sidebarColapsada: !s.sidebarColapsada })),
      definirSidebarMobile: (aberta) => set({ sidebarMobileAberta: aberta }),
    }),
    {
      name: 'fleettrack.ui',
      partialize: (estado) => ({ tema: estado.tema, sidebarColapsada: estado.sidebarColapsada }),
      onRehydrateStorage: () => (estado) => {
        if (estado) aplicarTema(estado.tema)
      },
    },
  ),
)

// Em "system", seguir o OS ao vivo — sem exigir recarga da página
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (useUIStore.getState().tema === 'system') aplicarTema('system')
  })
}

/**
 * O tema também é guardado numa chave dedicada, lida pelo script inline do
 * index.html antes do primeiro paint. Sem isso a tela pisca em branco
 * antes do React montar.
 */
useUIStore.subscribe((estado) => {
  try {
    localStorage.setItem('fleettrack.theme', estado.tema)
  } catch {
    /* modo privado */
  }
})
