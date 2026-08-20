import type { Paginado, QueryParams, StatusVeiculo, Veiculo, VeiculoInput } from '@/types'
import { auditar } from '@/utils/logger'
import { USANDO_MOCK, del, get, patch, post, put } from './apiClient'
import { atraso, atualizar, db, inserir, novoId, paginar, porId, remover } from '@/services/mock/db'

export interface FiltrosVeiculo extends QueryParams {
  status?: StatusVeiculo | 'todos'
  tipoCarga?: string
}

function aplicarFiltros(itens: Veiculo[], filtros: FiltrosVeiculo): Veiculo[] {
  return itens.filter((v) => {
    if (filtros.status && filtros.status !== 'todos' && v.status !== filtros.status) return false
    if (filtros.tipoCarga && filtros.tipoCarga !== 'todos' && v.tipoCarga !== filtros.tipoCarga) return false
    return true
  })
}

export const veiculosService = {
  async listar(filtros: FiltrosVeiculo = {}): Promise<Paginado<Veiculo>> {
    if (USANDO_MOCK) {
      await atraso()
      return paginar(aplicarFiltros(db.veiculos, filtros), filtros)
    }
    return get<Paginado<Veiculo>>('/veiculos', { params: filtros })
  },

  /** Lista enxuta para selects e autocompletes — sem paginação. */
  async listarTodos(): Promise<Veiculo[]> {
    if (USANDO_MOCK) {
      await atraso(120)
      return db.veiculos
    }
    return get<Veiculo[]>('/veiculos', { params: { porPagina: 1000 } })
  },

  async obter(id: string): Promise<Veiculo> {
    if (USANDO_MOCK) {
      await atraso()
      return porId(db.veiculos, id)
    }
    return get<Veiculo>(`/veiculos/${id}`)
  },

  async criar(dados: VeiculoInput): Promise<Veiculo> {
    if (USANDO_MOCK) {
      await atraso(420)
      const agora = new Date().toISOString()
      const veiculo: Veiculo = {
        ...dados,
        id: novoId('veic'),
        consumoMedio: 0,
        criadoEm: agora,
        atualizadoEm: agora,
      }
      auditar('veiculo.criar', { placa: veiculo.placa })
      return inserir(db.veiculos, veiculo)
    }
    const criado = await post<Veiculo>('/veiculos', dados)
    auditar('veiculo.criar', { id: criado.id, placa: criado.placa })
    return criado
  },

  async atualizar(id: string, dados: Partial<VeiculoInput>): Promise<Veiculo> {
    if (USANDO_MOCK) {
      await atraso(420)
      auditar('veiculo.atualizar', { id, campos: Object.keys(dados) })
      return atualizar(db.veiculos, id, { ...dados, atualizadoEm: new Date().toISOString() })
    }
    const atualizado = await put<Veiculo>(`/veiculos/${id}`, dados)
    auditar('veiculo.atualizar', { id, campos: Object.keys(dados) })
    return atualizado
  },

  async alterarStatus(id: string, status: StatusVeiculo): Promise<Veiculo> {
    if (USANDO_MOCK) {
      await atraso(280)
      auditar('veiculo.status', { id, status })
      return atualizar(db.veiculos, id, { status, atualizadoEm: new Date().toISOString() })
    }
    const atualizado = await patch<Veiculo>(`/veiculos/${id}/status`, { status })
    auditar('veiculo.status', { id, status })
    return atualizado
  },

  async remover(id: string): Promise<void> {
    if (USANDO_MOCK) {
      await atraso(320)
      remover(db.veiculos, id)
      auditar('veiculo.remover', { id })
      return
    }
    await del(`/veiculos/${id}`)
    auditar('veiculo.remover', { id })
  },
}
