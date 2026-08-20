import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DespesaInput } from '@/types'
import { despesasService, type FiltrosDespesa } from '@/services/api/despesas.service'
import { normalizarErro } from '@/utils/errorHandler'
import { toast } from '@/store/toastStore'
import { chavesDashboard } from './useDashboard'
import { chavesVeiculos } from './useVeiculos'

export const chavesDespesas = {
  todas: ['despesas'] as const,
  lista: (filtros: FiltrosDespesa) => [...chavesDespesas.todas, 'lista', filtros] as const,
  resumo: (dias: number) => [...chavesDespesas.todas, 'resumo', dias] as const,
  abastecimentos: () => [...chavesDespesas.todas, 'abastecimentos'] as const,
}

export function useDespesas(filtros: FiltrosDespesa = {}) {
  return useQuery({
    queryKey: chavesDespesas.lista(filtros),
    queryFn: () => despesasService.listar(filtros),
    placeholderData: (anterior) => anterior,
  })
}

export function useResumoDespesas(dias = 30) {
  return useQuery({
    queryKey: chavesDespesas.resumo(dias),
    queryFn: () => despesasService.resumo(dias),
  })
}

export function useUltimosAbastecimentos(limite = 10) {
  return useQuery({
    queryKey: chavesDespesas.abastecimentos(),
    queryFn: () => despesasService.ultimosAbastecimentos(limite),
  })
}

export function useCriarDespesa() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (dados: DespesaInput) => despesasService.criar(dados),
    onSuccess: (despesa) => {
      queryClient.invalidateQueries({ queryKey: chavesDespesas.todas })
      // Toda despesa move os KPIs financeiros; um abastecimento também
      // recalcula o consumo médio do veículo.
      queryClient.invalidateQueries({ queryKey: chavesDashboard.todos })
      if (despesa.abastecimento) {
        queryClient.invalidateQueries({ queryKey: chavesVeiculos.todos })
      }
      toast.sucesso('Despesa registrada', despesa.descricao)
    },
    onError: (erro) => toast.erro('Não foi possível registrar', normalizarErro(erro).mensagem),
  })
}

export function useRemoverDespesa() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => despesasService.remover(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chavesDespesas.todas })
      queryClient.invalidateQueries({ queryKey: chavesDashboard.todos })
      toast.sucesso('Despesa removida')
    },
    onError: (erro) => toast.erro('Não foi possível remover', normalizarErro(erro).mensagem),
  })
}
