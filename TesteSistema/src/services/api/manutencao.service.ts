import type { Manutencao, ManutencaoInput, Paginado, QueryParams, StatusManutencao } from '@/types'
import { auditar } from '@/utils/logger'
import { USANDO_MOCK, get, post, put } from './apiClient'
import { atraso, atualizar, db, inserir, novoId, paginar, porId } from '@/services/mock/db'

export interface FiltrosManutencao extends QueryParams {
  status?: StatusManutencao | 'todos'
  veiculoId?: string
  tipo?: string
}

export interface HistoricoManutencaoVeiculo {
  itens: Manutencao[]
  custoAcumulado: number
}

export const manutencaoService = {
  async listar(filtros: FiltrosManutencao = {}): Promise<Paginado<Manutencao>> {
    if (USANDO_MOCK) {
      await atraso()
      const filtrados = db.manutencoes.filter((m) => {
        if (filtros.status && filtros.status !== 'todos' && m.status !== filtros.status) return false
        if (filtros.veiculoId && m.veiculo.id !== filtros.veiculoId) return false
        if (filtros.tipo && filtros.tipo !== 'todos' && m.tipo !== filtros.tipo) return false
        return true
      })
      return paginar(filtrados, { ordenarPor: 'dataAgendada', ...filtros })
    }
    return get<Paginado<Manutencao>>('/manutencao', { params: filtros })
  },

  async listarTodas(): Promise<Manutencao[]> {
    if (USANDO_MOCK) {
      await atraso(180)
      return db.manutencoes
    }
    return get<Manutencao[]>('/manutencao', { params: { porPagina: 1000 } })
  },

  async obter(id: string): Promise<Manutencao> {
    if (USANDO_MOCK) {
      await atraso()
      return porId(db.manutencoes, id)
    }
    return get<Manutencao>(`/manutencao/${id}`)
  },

  async criar(dados: ManutencaoInput): Promise<Manutencao> {
    if (USANDO_MOCK) {
      await atraso(450)
      const manutencao: Manutencao = {
        ...dados,
        id: novoId('man'),
        criadoEm: new Date().toISOString(),
      }
      auditar('manutencao.criar', { veiculo: dados.veiculo.placa, tipo: dados.tipo })
      return inserir(db.manutencoes, manutencao)
    }
    const criada = await post<Manutencao>('/manutencao', dados)
    auditar('manutencao.criar', { id: criada.id })
    return criada
  },

  async atualizar(id: string, dados: Partial<Manutencao>): Promise<Manutencao> {
    if (USANDO_MOCK) {
      await atraso(400)
      auditar('manutencao.atualizar', { id, campos: Object.keys(dados) })
      return atualizar(db.manutencoes, id, dados)
    }
    const atualizada = await put<Manutencao>(`/manutencao/${id}`, dados)
    auditar('manutencao.atualizar', { id })
    return atualizada
  },

  async concluir(id: string, custoReal: number, odometroExecucao: number): Promise<Manutencao> {
    if (USANDO_MOCK) {
      await atraso(400)
      auditar('manutencao.concluir', { id, custoReal })
      return atualizar(db.manutencoes, id, {
        status: 'concluida',
        custoReal,
        odometroExecucao,
        dataConclusao: new Date().toISOString(),
      })
    }
    return put<Manutencao>(`/manutencao/${id}`, {
      status: 'concluida',
      custoReal,
      odometroExecucao,
      dataConclusao: new Date().toISOString(),
    })
  },

  /** Histórico e custo acumulado de um veículo específico. */
  async historicoVeiculo(veiculoId: string): Promise<HistoricoManutencaoVeiculo> {
    if (USANDO_MOCK) {
      await atraso(220)
      const itens = db.manutencoes.filter((m) => m.veiculo.id === veiculoId)
      return {
        itens,
        custoAcumulado: itens.reduce((acc, m) => acc + (m.custoReal ?? m.custoEstimado), 0),
      }
    }
    return get<HistoricoManutencaoVeiculo>(`/manutencao/veiculo/${veiculoId}/historico`)
  },
}
