import type { HistoricoTrajeto, PosicaoVeiculo } from '@/types'
import { USANDO_MOCK, get } from './apiClient'
import { atraso, historicoTrajeto, listarPosicoes } from '@/services/mock/db'

export const rastreamentoService = {
  async posicoes(): Promise<PosicaoVeiculo[]> {
    if (USANDO_MOCK) {
      await atraso(180)
      return listarPosicoes()
    }
    return get<PosicaoVeiculo[]>('/rastreamento/tempo-real')
  },

  async historico(veiculoId: string): Promise<HistoricoTrajeto> {
    if (USANDO_MOCK) {
      await atraso(240)
      return historicoTrajeto(veiculoId)
    }
    return get<HistoricoTrajeto>(`/rastreamento/${veiculoId}/historico`)
  },
}
