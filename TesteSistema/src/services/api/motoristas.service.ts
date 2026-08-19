import type {
  Infracao,
  Motorista,
  MotoristaInput,
  Paginado,
  QueryParams,
  Rota,
  StatusMotorista,
} from '@/types'
import { auditar } from '@/utils/logger'
import { USANDO_MOCK, del, get, post, put } from './apiClient'
import { atraso, atualizar, db, inserir, novoId, paginar, porId, remover } from '@/services/mock/db'

export interface FiltrosMotorista extends QueryParams {
  status?: StatusMotorista | 'todos'
  tipoContrato?: string
}

export interface HistoricoMotorista {
  rotas: Rota[]
  infracoes: Infracao[]
}

export const motoristasService = {
  async listar(filtros: FiltrosMotorista = {}): Promise<Paginado<Motorista>> {
    if (USANDO_MOCK) {
      await atraso()
      const filtrados = db.motoristas.filter((m) => {
        if (filtros.status && filtros.status !== 'todos' && m.status !== filtros.status) return false
        if (filtros.tipoContrato && filtros.tipoContrato !== 'todos' && m.tipoContrato !== filtros.tipoContrato)
          return false
        return true
      })
      return paginar(filtrados, filtros)
    }
    return get<Paginado<Motorista>>('/motoristas', { params: filtros })
  },

  async listarTodos(): Promise<Motorista[]> {
    if (USANDO_MOCK) {
      await atraso(120)
      return db.motoristas
    }
    return get<Motorista[]>('/motoristas', { params: { porPagina: 1000 } })
  },

  async obter(id: string): Promise<Motorista> {
    if (USANDO_MOCK) {
      await atraso()
      return porId(db.motoristas, id)
    }
    return get<Motorista>(`/motoristas/${id}`)
  },

  async criar(dados: MotoristaInput): Promise<Motorista> {
    if (USANDO_MOCK) {
      await atraso(420)
      const agora = new Date().toISOString()
      const motorista: Motorista = {
        ...dados,
        id: novoId('mot'),
        documentos: [],
        historicoInfracoes: [],
        kmMes: 0,
        criadoEm: agora,
        atualizadoEm: agora,
      }
      auditar('motorista.criar', { nome: motorista.nome })
      return inserir(db.motoristas, motorista)
    }
    const criado = await post<Motorista>('/motoristas', dados)
    auditar('motorista.criar', { id: criado.id })
    return criado
  },

  async atualizar(id: string, dados: Partial<MotoristaInput>): Promise<Motorista> {
    if (USANDO_MOCK) {
      await atraso(420)
      auditar('motorista.atualizar', { id, campos: Object.keys(dados) })
      return atualizar(db.motoristas, id, { ...dados, atualizadoEm: new Date().toISOString() })
    }
    const atualizado = await put<Motorista>(`/motoristas/${id}`, dados)
    auditar('motorista.atualizar', { id })
    return atualizado
  },

  async remover(id: string): Promise<void> {
    if (USANDO_MOCK) {
      await atraso(320)
      remover(db.motoristas, id)
      auditar('motorista.remover', { id })
      return
    }
    await del(`/motoristas/${id}`)
    auditar('motorista.remover', { id })
  },

  /** Histórico consolidado: rotas conduzidas e infrações registradas. */
  async historico(id: string): Promise<HistoricoMotorista> {
    if (USANDO_MOCK) {
      await atraso()
      const motorista = porId(db.motoristas, id)
      return {
        rotas: db.rotas.filter((r) => r.motorista.id === id).slice(0, 20),
        infracoes: motorista.historicoInfracoes,
      }
    }
    return get<HistoricoMotorista>(`/motoristas/${id}/historico`)
  },
}
