import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Ocorrencia, ProvaEntrega, RotaInput, StatusRota } from '@/types'
import { rotasService, type FiltrosRota } from '@/services/api/rotas.service'
import { normalizarErro } from '@/utils/errorHandler'
import { toast } from '@/store/toastStore'

export const chavesRotas = {
  todas: ['rotas'] as const,
  lista: (filtros: FiltrosRota) => [...chavesRotas.todas, 'lista', filtros] as const,
  kanban: (filtros: FiltrosRota) => [...chavesRotas.todas, 'kanban', filtros] as const,
  detalhe: (id: string) => [...chavesRotas.todas, 'detalhe', id] as const,
}

export function useRotas(filtros: FiltrosRota = {}) {
  return useQuery({
    queryKey: chavesRotas.lista(filtros),
    queryFn: () => rotasService.listar(filtros),
    placeholderData: (anterior) => anterior,
  })
}

export function useRotasKanban(filtros: FiltrosRota = {}) {
  return useQuery({
    queryKey: chavesRotas.kanban(filtros),
    queryFn: () => rotasService.listarTodas(filtros),
  })
}

export function useRota(id: string | undefined) {
  return useQuery({
    queryKey: chavesRotas.detalhe(id ?? ''),
    queryFn: () => rotasService.obter(id!),
    enabled: Boolean(id),
  })
}

export function useCriarRota() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (dados: RotaInput) => rotasService.criar(dados),
    onSuccess: (rota) => {
      queryClient.invalidateQueries({ queryKey: chavesRotas.todas })
      toast.sucesso('Rota criada', `${rota.numero} · ${rota.origem.cidade} → ${rota.destino.cidade}`)
    },
    onError: (erro) => toast.erro('Não foi possível criar a rota', normalizarErro(erro).mensagem),
  })
}

export function useAlterarStatusRota() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: StatusRota }) =>
      rotasService.alterarStatus(id, status),
    // Atualização otimista: o Kanban precisa reagir ao soltar o card, não
    // depois do round-trip. Em caso de erro, o contexto restaura o estado.
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: chavesRotas.todas })
      const anterior = queryClient.getQueriesData({ queryKey: chavesRotas.todas })

      queryClient.setQueriesData<unknown>({ queryKey: chavesRotas.todas }, (dados: unknown) => {
        if (Array.isArray(dados)) {
          return (dados as Array<{ id: string }>).map((r) => (r.id === id ? { ...r, status } : r))
        }
        if (dados && typeof dados === 'object' && 'dados' in dados) {
          const paginado = dados as { dados: Array<{ id: string }> }
          return {
            ...paginado,
            dados: paginado.dados.map((r) => (r.id === id ? { ...r, status } : r)),
          }
        }
        return dados
      })

      return { anterior }
    },
    onError: (erro, _variaveis, contexto) => {
      contexto?.anterior.forEach(([chave, dados]) => queryClient.setQueryData(chave, dados))
      toast.erro('Não foi possível alterar o status', normalizarErro(erro).mensagem)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: chavesRotas.todas }),
  })
}

export function useRegistrarProvaEntrega() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, prova }: { id: string; prova: Omit<ProvaEntrega, 'timestamp' | 'lat' | 'lng'> }) =>
      rotasService.registrarProvaEntrega(id, prova),
    onSuccess: (rota) => {
      queryClient.invalidateQueries({ queryKey: chavesRotas.todas })
      toast.sucesso('Entrega comprovada', `${rota.numero} · recebido por ${rota.provaEntrega?.recebedor}`)
    },
    onError: (erro) => toast.erro('Não foi possível registrar a entrega', normalizarErro(erro).mensagem),
  })
}

export function useRegistrarOcorrencia() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, ocorrencia }: { id: string; ocorrencia: Omit<Ocorrencia, 'id' | 'data' | 'resolvida'> }) =>
      rotasService.registrarOcorrencia(id, ocorrencia),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chavesRotas.todas })
      toast.aviso('Ocorrência registrada', 'A equipe de operações foi notificada.')
    },
    onError: (erro) => toast.erro('Não foi possível registrar', normalizarErro(erro).mensagem),
  })
}
