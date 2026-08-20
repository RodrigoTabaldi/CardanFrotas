import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ManutencaoInput } from '@/types'
import { manutencaoService, type FiltrosManutencao } from '@/services/api/manutencao.service'
import { normalizarErro } from '@/utils/errorHandler'
import { toast } from '@/store/toastStore'

export const chavesManutencao = {
  todas: ['manutencao'] as const,
  lista: (filtros: FiltrosManutencao) => [...chavesManutencao.todas, 'lista', filtros] as const,
  calendario: () => [...chavesManutencao.todas, 'calendario'] as const,
  veiculo: (id: string) => [...chavesManutencao.todas, 'veiculo', id] as const,
}

export function useManutencoes(filtros: FiltrosManutencao = {}) {
  return useQuery({
    queryKey: chavesManutencao.lista(filtros),
    queryFn: () => manutencaoService.listar(filtros),
    placeholderData: (anterior) => anterior,
  })
}

export function useManutencoesCalendario() {
  return useQuery({
    queryKey: chavesManutencao.calendario(),
    queryFn: () => manutencaoService.listarTodas(),
  })
}

export function useHistoricoManutencaoVeiculo(veiculoId: string | undefined) {
  return useQuery({
    queryKey: chavesManutencao.veiculo(veiculoId ?? ''),
    queryFn: () => manutencaoService.historicoVeiculo(veiculoId!),
    enabled: Boolean(veiculoId),
  })
}

export function useCriarManutencao() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (dados: ManutencaoInput) => manutencaoService.criar(dados),
    onSuccess: (manutencao) => {
      queryClient.invalidateQueries({ queryKey: chavesManutencao.todas })
      toast.sucesso('Manutenção agendada', `${manutencao.veiculo.placa} · ${manutencao.descricao}`)
    },
    onError: (erro) => toast.erro('Não foi possível agendar', normalizarErro(erro).mensagem),
  })
}

export function useConcluirManutencao() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, custoReal, odometro }: { id: string; custoReal: number; odometro: number }) =>
      manutencaoService.concluir(id, custoReal, odometro),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chavesManutencao.todas })
      toast.sucesso('Manutenção concluída')
    },
    onError: (erro) => toast.erro('Não foi possível concluir', normalizarErro(erro).mensagem),
  })
}
