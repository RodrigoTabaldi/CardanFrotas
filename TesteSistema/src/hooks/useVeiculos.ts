import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { StatusVeiculo, VeiculoInput } from '@/types'
import { veiculosService, type FiltrosVeiculo } from '@/services/api/veiculos.service'
import { normalizarErro } from '@/utils/errorHandler'
import { toast } from '@/store/toastStore'

export const chavesVeiculos = {
  todos: ['veiculos'] as const,
  lista: (filtros: FiltrosVeiculo) => [...chavesVeiculos.todos, 'lista', filtros] as const,
  selecao: () => [...chavesVeiculos.todos, 'selecao'] as const,
  detalhe: (id: string) => [...chavesVeiculos.todos, 'detalhe', id] as const,
}

export function useVeiculos(filtros: FiltrosVeiculo = {}) {
  return useQuery({
    queryKey: chavesVeiculos.lista(filtros),
    queryFn: () => veiculosService.listar(filtros),
    // Mantém a página anterior visível durante a troca — sem "pisca-pisca"
    placeholderData: (anterior) => anterior,
  })
}

/** Lista completa para selects. Muda pouco, então o cache é longo. */
export function useVeiculosSelecao() {
  return useQuery({
    queryKey: chavesVeiculos.selecao(),
    queryFn: () => veiculosService.listarTodos(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useVeiculo(id: string | undefined) {
  return useQuery({
    queryKey: chavesVeiculos.detalhe(id ?? ''),
    queryFn: () => veiculosService.obter(id!),
    enabled: Boolean(id),
  })
}

export function useCriarVeiculo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (dados: VeiculoInput) => veiculosService.criar(dados),
    onSuccess: (veiculo) => {
      queryClient.invalidateQueries({ queryKey: chavesVeiculos.todos })
      toast.sucesso('Veículo cadastrado', `${veiculo.placa} — ${veiculo.marca} ${veiculo.modelo}`)
    },
    onError: (erro) => toast.erro('Não foi possível cadastrar', normalizarErro(erro).mensagem),
  })
}

export function useAtualizarVeiculo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, dados }: { id: string; dados: Partial<VeiculoInput> }) =>
      veiculosService.atualizar(id, dados),
    onSuccess: (veiculo) => {
      queryClient.invalidateQueries({ queryKey: chavesVeiculos.todos })
      toast.sucesso('Veículo atualizado', veiculo.placa)
    },
    onError: (erro) => toast.erro('Não foi possível salvar', normalizarErro(erro).mensagem),
  })
}

export function useAlterarStatusVeiculo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: StatusVeiculo }) =>
      veiculosService.alterarStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chavesVeiculos.todos }),
    onError: (erro) => toast.erro('Não foi possível alterar o status', normalizarErro(erro).mensagem),
  })
}

export function useRemoverVeiculo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => veiculosService.remover(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chavesVeiculos.todos })
      toast.sucesso('Veículo removido')
    },
    onError: (erro) => toast.erro('Não foi possível remover', normalizarErro(erro).mensagem),
  })
}
