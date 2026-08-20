import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MotoristaInput } from '@/types'
import { motoristasService, type FiltrosMotorista } from '@/services/api/motoristas.service'
import { normalizarErro } from '@/utils/errorHandler'
import { toast } from '@/store/toastStore'

export const chavesMotoristas = {
  todos: ['motoristas'] as const,
  lista: (filtros: FiltrosMotorista) => [...chavesMotoristas.todos, 'lista', filtros] as const,
  selecao: () => [...chavesMotoristas.todos, 'selecao'] as const,
  detalhe: (id: string) => [...chavesMotoristas.todos, 'detalhe', id] as const,
  historico: (id: string) => [...chavesMotoristas.todos, 'historico', id] as const,
}

export function useMotoristas(filtros: FiltrosMotorista = {}) {
  return useQuery({
    queryKey: chavesMotoristas.lista(filtros),
    queryFn: () => motoristasService.listar(filtros),
    placeholderData: (anterior) => anterior,
  })
}

export function useMotoristasSelecao() {
  return useQuery({
    queryKey: chavesMotoristas.selecao(),
    queryFn: () => motoristasService.listarTodos(),
    staleTime: 5 * 60 * 1000,
  })
}

export function useMotorista(id: string | undefined) {
  return useQuery({
    queryKey: chavesMotoristas.detalhe(id ?? ''),
    queryFn: () => motoristasService.obter(id!),
    enabled: Boolean(id),
  })
}

export function useHistoricoMotorista(id: string | undefined) {
  return useQuery({
    queryKey: chavesMotoristas.historico(id ?? ''),
    queryFn: () => motoristasService.historico(id!),
    enabled: Boolean(id),
  })
}

export function useCriarMotorista() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (dados: MotoristaInput) => motoristasService.criar(dados),
    onSuccess: (motorista) => {
      queryClient.invalidateQueries({ queryKey: chavesMotoristas.todos })
      toast.sucesso('Motorista cadastrado', motorista.nome)
    },
    onError: (erro) => toast.erro('Não foi possível cadastrar', normalizarErro(erro).mensagem),
  })
}

export function useAtualizarMotorista() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, dados }: { id: string; dados: Partial<MotoristaInput> }) =>
      motoristasService.atualizar(id, dados),
    onSuccess: (motorista) => {
      queryClient.invalidateQueries({ queryKey: chavesMotoristas.todos })
      toast.sucesso('Motorista atualizado', motorista.nome)
    },
    onError: (erro) => toast.erro('Não foi possível salvar', normalizarErro(erro).mensagem),
  })
}

export function useRemoverMotorista() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => motoristasService.remover(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chavesMotoristas.todos })
      toast.sucesso('Motorista removido')
    },
    onError: (erro) => toast.erro('Não foi possível remover', normalizarErro(erro).mensagem),
  })
}
