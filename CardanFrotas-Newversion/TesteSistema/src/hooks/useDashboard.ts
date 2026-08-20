import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardService } from '@/services/api/dashboard.service'
import { relatoriosService, type AgrupamentoRentabilidade } from '@/services/api/relatorios.service'

export const chavesDashboard = {
  todos: ['dashboard'] as const,
  executivo: (dias: number) => [...chavesDashboard.todos, 'executivo', dias] as const,
  financeiro: (dias: number) => [...chavesDashboard.todos, 'financeiro', dias] as const,
  operacional: () => [...chavesDashboard.todos, 'operacional'] as const,
  alertas: () => [...chavesDashboard.todos, 'alertas'] as const,
}

export const chavesRelatorios = {
  todos: ['relatorios'] as const,
  dre: (meses: number) => [...chavesRelatorios.todos, 'dre', meses] as const,
  rentabilidade: (agrupamento: string) => [...chavesRelatorios.todos, 'rentabilidade', agrupamento] as const,
  combustivel: (dias: number) => [...chavesRelatorios.todos, 'combustivel', dias] as const,
}

export function useDashboardExecutivo(dias = 30) {
  return useQuery({
    queryKey: chavesDashboard.executivo(dias),
    queryFn: () => dashboardService.executivo(dias),
    staleTime: 60_000,
  })
}

export function useDashboardFinanceiro(dias = 30) {
  return useQuery({
    queryKey: chavesDashboard.financeiro(dias),
    queryFn: () => dashboardService.financeiro(dias),
    staleTime: 60_000,
  })
}

export function useDashboardOperacional() {
  return useQuery({
    queryKey: chavesDashboard.operacional(),
    queryFn: () => dashboardService.operacional(),
    staleTime: 30_000,
  })
}

export function useAlertas() {
  return useQuery({
    queryKey: chavesDashboard.alertas(),
    queryFn: () => dashboardService.alertas(),
    // Alertas críticos não podem envelhecer no cache
    refetchInterval: 60_000,
    staleTime: 20_000,
  })
}

export function useMarcarAlertaLido() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => dashboardService.marcarAlertaLido(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chavesDashboard.alertas() }),
  })
}

export function useMarcarTodosAlertasLidos() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => dashboardService.marcarTodosLidos(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chavesDashboard.alertas() }),
  })
}

export function useDRE(meses = 12) {
  return useQuery({
    queryKey: chavesRelatorios.dre(meses),
    queryFn: () => relatoriosService.dre(meses),
  })
}

export function useRentabilidade(agruparPor: AgrupamentoRentabilidade = 'veiculo') {
  return useQuery({
    queryKey: chavesRelatorios.rentabilidade(agruparPor),
    queryFn: () => relatoriosService.rentabilidade(agruparPor),
  })
}

export function useRelatorioCombustivel(dias = 90) {
  return useQuery({
    queryKey: chavesRelatorios.combustivel(dias),
    queryFn: () => relatoriosService.combustivel(dias),
  })
}
