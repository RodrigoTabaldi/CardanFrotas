import { useQuery } from '@tanstack/react-query'
import { cpkService } from '@/services/api/cpk.service'
import { competenciaDe } from '@/domain/cpk/snapshot'
import { useAuth } from './useAuth'

/**
 * O tenant sai da empresa do usuário autenticado e entra na chave de cache —
 * sem isso, trocar de conta na mesma aba serviria o CPK da anterior.
 */
export const chavesCPK = {
  todos: ['cpk'] as const,
  veiculo: (tenantId: string, veiculoId: string, competencia: string) =>
    [...chavesCPK.todos, tenantId, 'veiculo', veiculoId, competencia] as const,
  ranking: (tenantId: string, competencia: string) =>
    [...chavesCPK.todos, tenantId, 'ranking', competencia] as const,
}

export function useCPKVeiculo(veiculoId: string | undefined, competencia = competenciaDe(new Date())) {
  const { usuario } = useAuth()
  const tenantId = usuario?.empresa.id

  return useQuery({
    queryKey: chavesCPK.veiculo(tenantId ?? '', veiculoId ?? '', competencia),
    queryFn: () => cpkService.porCompetencia(tenantId!, veiculoId!, competencia),
    enabled: Boolean(tenantId && veiculoId),
    // Mês fechado é imutável: o snapshot pode ficar em cache por bastante tempo
    staleTime: 5 * 60 * 1000,
  })
}

export function useRankingCPK(competencia = competenciaDe(new Date())) {
  const { usuario } = useAuth()
  const tenantId = usuario?.empresa.id

  return useQuery({
    queryKey: chavesCPK.ranking(tenantId ?? '', competencia),
    queryFn: () => cpkService.rankingFrota(tenantId!, competencia),
    enabled: Boolean(tenantId),
    staleTime: 5 * 60 * 1000,
  })
}
