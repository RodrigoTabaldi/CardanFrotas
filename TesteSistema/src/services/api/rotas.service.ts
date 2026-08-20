import type {
  Ocorrencia,
  Paginado,
  ProvaEntrega,
  QueryParams,
  Rota,
  RotaInput,
  StatusRota,
} from '@/types'
import { calcularDistancia } from '@/utils/calculations'
import { auditar } from '@/utils/logger'
import { USANDO_MOCK, get, patch, post, put } from './apiClient'
import { atraso, atualizar, db, inserir, novoId, paginar, porId } from '@/services/mock/db'

export interface FiltrosRota extends QueryParams {
  status?: StatusRota | 'todos'
  clienteId?: string
  motoristaId?: string
  veiculoId?: string
  de?: string
  ate?: string
}

function aplicarFiltros(itens: Rota[], f: FiltrosRota): Rota[] {
  return itens.filter((r) => {
    if (f.status && f.status !== 'todos' && r.status !== f.status) return false
    if (f.clienteId && r.cliente.id !== f.clienteId) return false
    if (f.motoristaId && r.motorista.id !== f.motoristaId) return false
    if (f.veiculoId && r.veiculo.id !== f.veiculoId) return false
    if (f.de && +new Date(r.dataSaida) < +new Date(f.de)) return false
    if (f.ate && +new Date(r.dataSaida) > +new Date(f.ate)) return false
    return true
  })
}

export const rotasService = {
  async listar(filtros: FiltrosRota = {}): Promise<Paginado<Rota>> {
    if (USANDO_MOCK) {
      await atraso()
      return paginar(aplicarFiltros(db.rotas, filtros), {
        ordenarPor: 'dataSaida',
        ordem: 'desc',
        ...filtros,
      })
    }
    return get<Paginado<Rota>>('/rotas', { params: filtros })
  },

  /** Todas as rotas que casam com o filtro — usado pelo Kanban, que não pagina. */
  async listarTodas(filtros: FiltrosRota = {}): Promise<Rota[]> {
    if (USANDO_MOCK) {
      await atraso(180)
      return aplicarFiltros(db.rotas, filtros)
    }
    return get<Rota[]>('/rotas', { params: { ...filtros, porPagina: 1000 } })
  },

  async obter(id: string): Promise<Rota> {
    if (USANDO_MOCK) {
      await atraso()
      return porId(db.rotas, id)
    }
    return get<Rota>(`/rotas/${id}`)
  },

  async criar(dados: RotaInput): Promise<Rota> {
    if (USANDO_MOCK) {
      await atraso(600)
      // A roteirização real vem do backend; aqui aproximamos pela geodésica
      const distancia = Math.round(
        calcularDistancia(dados.origem.lat, dados.origem.lng, dados.destino.lat, dados.destino.lng) * 1.28,
      )
      const rota: Rota = {
        ...dados,
        id: novoId('rota'),
        numero: `CTe-${100000 + db.rotas.length * 7 + 999}`,
        distanciaTotal: distancia,
        distanciaPercorrida: 0,
        status: 'planejada',
        rastreamento: [],
        ocorrencias: [],
        documentos: dados.documentos ?? {},
        criadoEm: new Date().toISOString(),
      }
      auditar('rota.criar', { numero: rota.numero, valorFrete: rota.valorFrete })
      return inserir(db.rotas, rota)
    }
    const criada = await post<Rota>('/rotas', dados)
    auditar('rota.criar', { id: criada.id, numero: criada.numero, valorFrete: criada.valorFrete })
    return criada
  },

  async atualizar(id: string, dados: Partial<RotaInput>): Promise<Rota> {
    if (USANDO_MOCK) {
      await atraso(420)
      auditar('rota.atualizar', { id, campos: Object.keys(dados) })
      return atualizar(db.rotas, id, dados as Partial<Rota>)
    }
    const atualizada = await put<Rota>(`/rotas/${id}`, dados)
    auditar('rota.atualizar', { id })
    return atualizada
  },

  async alterarStatus(id: string, status: StatusRota): Promise<Rota> {
    if (USANDO_MOCK) {
      await atraso(280)
      const patchDados: Partial<Rota> = { status }
      if (status === 'entregue') {
        patchDados.dataEntregaReal = new Date().toISOString()
        patchDados.distanciaPercorrida = porId(db.rotas, id).distanciaTotal
      }
      auditar('rota.status', { id, status })
      return atualizar(db.rotas, id, patchDados)
    }
    const atualizada = await patch<Rota>(`/rotas/${id}/status`, { status })
    auditar('rota.status', { id, status })
    return atualizada
  },

  async registrarProvaEntrega(id: string, prova: Omit<ProvaEntrega, 'timestamp' | 'lat' | 'lng'>): Promise<Rota> {
    if (USANDO_MOCK) {
      await atraso(700)
      const rota = porId(db.rotas, id)
      const completa: ProvaEntrega = {
        ...prova,
        timestamp: new Date().toISOString(),
        lat: rota.destino.lat,
        lng: rota.destino.lng,
      }
      auditar('rota.prova_entrega', { id, recebedor: prova.recebedor })
      return atualizar(db.rotas, id, {
        provaEntrega: completa,
        status: 'entregue',
        dataEntregaReal: completa.timestamp,
        distanciaPercorrida: rota.distanciaTotal,
      })
    }
    const atualizada = await post<Rota>(`/rotas/${id}/prova-entrega`, prova)
    auditar('rota.prova_entrega', { id })
    return atualizada
  },

  async registrarOcorrencia(id: string, ocorrencia: Omit<Ocorrencia, 'id' | 'data' | 'resolvida'>): Promise<Rota> {
    if (USANDO_MOCK) {
      await atraso(450)
      const rota = porId(db.rotas, id)
      const nova: Ocorrencia = {
        ...ocorrencia,
        id: novoId('oco'),
        data: new Date().toISOString(),
        resolvida: false,
      }
      auditar('rota.ocorrencia', { id, tipo: ocorrencia.tipo, gravidade: ocorrencia.gravidade })
      return atualizar(db.rotas, id, { ocorrencias: [nova, ...rota.ocorrencias] })
    }
    const atualizada = await post<Rota>(`/rotas/${id}/ocorrencias`, ocorrencia)
    auditar('rota.ocorrencia', { id, tipo: ocorrencia.tipo })
    return atualizada
  },

  /** Realoca veículo/motorista — usado pelo drag-and-drop do Kanban. */
  async realocar(id: string, veiculoId: string, motoristaId: string): Promise<Rota> {
    if (USANDO_MOCK) {
      await atraso(350)
      const veiculo = porId(db.veiculos, veiculoId)
      const motorista = porId(db.motoristas, motoristaId)
      auditar('rota.realocar', { id, veiculoId, motoristaId })
      return atualizar(db.rotas, id, {
        veiculo: { id: veiculo.id, placa: veiculo.placa },
        motorista: { id: motorista.id, nome: motorista.nome },
      })
    }
    return patch<Rota>(`/rotas/${id}/alocacao`, { veiculoId, motoristaId })
  },
}
