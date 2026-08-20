import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { StatusRota } from '@/types/rota.types'
import type { StatusVeiculo } from '@/types/veiculo.types'
import type { StatusOperacional } from '@/types/rastreamento.types'

export type VisualizacaoRotas = 'lista' | 'cards' | 'kanban'

interface FiltrosState {
  rotas: {
    status: StatusRota | 'todos'
    busca: string
    clienteId?: string
    motoristaId?: string
    visualizacao: VisualizacaoRotas
  }
  veiculos: { status: StatusVeiculo | 'todos'; tipoCarga: string; busca: string }
  rastreamento: { status: StatusOperacional | 'todos'; busca: string; mostrarHistorico: boolean }

  definirFiltroRotas: (patch: Partial<FiltrosState['rotas']>) => void
  definirFiltroVeiculos: (patch: Partial<FiltrosState['veiculos']>) => void
  definirFiltroRastreamento: (patch: Partial<FiltrosState['rastreamento']>) => void
  limparFiltros: () => void
}

const INICIAL = {
  rotas: { status: 'todos' as const, busca: '', visualizacao: 'lista' as const },
  veiculos: { status: 'todos' as const, tipoCarga: 'todos', busca: '' },
  rastreamento: { status: 'todos' as const, busca: '', mostrarHistorico: true },
}

/**
 * Filtros sobrevivem à navegação e ao recarregamento: um gestor que filtrou
 * "atrasadas" espera continuar ali quando voltar da tela de detalhe.
 * A busca textual não persiste — essa é sempre uma intenção momentânea.
 */
export const useFiltrosStore = create<FiltrosState>()(
  persist(
    (set) => ({
      ...INICIAL,

      definirFiltroRotas: (patch) => set((s) => ({ rotas: { ...s.rotas, ...patch } })),
      definirFiltroVeiculos: (patch) => set((s) => ({ veiculos: { ...s.veiculos, ...patch } })),
      definirFiltroRastreamento: (patch) => set((s) => ({ rastreamento: { ...s.rastreamento, ...patch } })),
      limparFiltros: () => set(INICIAL),
    }),
    {
      name: 'fleettrack.filtros',
      partialize: (s) => ({
        rotas: { ...s.rotas, busca: '' },
        veiculos: { ...s.veiculos, busca: '' },
        rastreamento: { ...s.rastreamento, busca: '' },
      }),
    },
  ),
)
