import type { Despesa, DespesaInput, Paginado, QueryParams, TipoDespesa } from '@/types'
import { calcularConsumo, calcularMPL } from '@/utils/calculations'
import { TIPOS_DESPESA } from '@/utils/constants'
import { auditar } from '@/utils/logger'
import { USANDO_MOCK, del, get, post, put } from './apiClient'
import { atraso, atualizar, custosPorCategoria, db, inserir, novoId, paginar, porId, remover } from '@/services/mock/db'

export interface ResumoDespesas {
  total: number
  porCategoria: Array<{ categoria: string; valor: number; percentual: number }>
  litrosTotais: number
  mpl: number
  quantidade: number
}

export interface LinhaAbastecimento {
  id: string
  data: string
  placa: string
  motorista: string
  litros: number
  valorLitro: number
  valor: number
  posto: string
  consumo: number
}

export interface FiltrosDespesa extends QueryParams {
  tipo?: TipoDespesa | 'todos'
  veiculoId?: string
  motoristaId?: string
  rotaId?: string
  de?: string
  ate?: string
}

function aplicarFiltros(itens: Despesa[], f: FiltrosDespesa): Despesa[] {
  return itens.filter((d) => {
    if (f.tipo && f.tipo !== 'todos' && d.tipo !== f.tipo) return false
    if (f.veiculoId && d.veiculo?.id !== f.veiculoId) return false
    if (f.motoristaId && d.motorista?.id !== f.motoristaId) return false
    if (f.rotaId && d.rota?.id !== f.rotaId) return false
    if (f.de && +new Date(d.data) < +new Date(f.de)) return false
    if (f.ate && +new Date(d.data) > +new Date(f.ate)) return false
    return true
  })
}

export const despesasService = {
  async listar(filtros: FiltrosDespesa = {}): Promise<Paginado<Despesa>> {
    if (USANDO_MOCK) {
      await atraso()
      return paginar(aplicarFiltros(db.despesas, filtros), {
        ordenarPor: 'data',
        ordem: 'desc',
        ...filtros,
      })
    }
    return get<Paginado<Despesa>>('/despesas', { params: filtros })
  },

  async obter(id: string): Promise<Despesa> {
    if (USANDO_MOCK) {
      await atraso()
      return porId(db.despesas, id)
    }
    return get<Despesa>(`/despesas/${id}`)
  },

  async criar(dados: DespesaInput): Promise<Despesa> {
    if (USANDO_MOCK) {
      await atraso(450)
      const despesa: Despesa = {
        ...dados,
        id: novoId('desp'),
        criadoPor: 'usr-atual',
        criadoEm: new Date().toISOString(),
      }

      // Um abastecimento é o sinal mais confiável de consumo que temos:
      // realimenta a média móvel do veículo em vez de deixá-la envelhecer.
      if (despesa.abastecimento && despesa.veiculo) {
        const { litros, odometroAntes, odometroDepois } = despesa.abastecimento
        const consumo = calcularConsumo(litros, odometroAntes, odometroDepois)
        if (consumo > 0) {
          const veiculo = db.veiculos.find((v) => v.id === despesa.veiculo!.id)
          if (veiculo) {
            veiculo.consumoMedio = Number(
              (veiculo.consumoMedio ? veiculo.consumoMedio * 0.7 + consumo * 0.3 : consumo).toFixed(1),
            )
            veiculo.odometro = Math.max(veiculo.odometro, odometroDepois)
          }
        }
      }

      auditar('despesa.criar', { tipo: despesa.tipo, valor: despesa.valor })
      return inserir(db.despesas, despesa)
    }
    const criada = await post<Despesa>('/despesas', dados)
    auditar('despesa.criar', { id: criada.id, tipo: criada.tipo, valor: criada.valor })
    return criada
  },

  async atualizar(id: string, dados: Partial<DespesaInput>): Promise<Despesa> {
    if (USANDO_MOCK) {
      await atraso(400)
      auditar('despesa.atualizar', { id, campos: Object.keys(dados) })
      return atualizar(db.despesas, id, dados as Partial<Despesa>)
    }
    const atualizada = await put<Despesa>(`/despesas/${id}`, dados)
    auditar('despesa.atualizar', { id })
    return atualizada
  },

  async remover(id: string): Promise<void> {
    if (USANDO_MOCK) {
      await atraso(320)
      remover(db.despesas, id)
      auditar('despesa.remover', { id })
      return
    }
    await del(`/despesas/${id}`)
    auditar('despesa.remover', { id })
  },

  async resumo(dias = 30): Promise<ResumoDespesas> {
    if (USANDO_MOCK) {
      await atraso()
      const noPeriodo = db.despesas.filter(
        (d) => +new Date(d.data) >= Date.now() - dias * 86400000,
      )
      const abastecimentos = noPeriodo
        .filter((d) => d.abastecimento)
        .map((d) => ({ litros: d.abastecimento!.litros, valorTotal: d.valor }))

      return {
        total: noPeriodo.reduce((acc, d) => acc + d.valor, 0),
        porCategoria: custosPorCategoria(dias),
        litrosTotais: abastecimentos.reduce((acc, a) => acc + a.litros, 0),
        mpl: calcularMPL(abastecimentos),
        quantidade: noPeriodo.length,
      }
    }
    return get<ResumoDespesas>('/despesas/relatorio/resumo', { params: { dias } })
  },

  /** Últimos abastecimentos, achatados para a tabela do módulo financeiro. */
  async ultimosAbastecimentos(limite = 10): Promise<LinhaAbastecimento[]> {
    if (USANDO_MOCK) {
      await atraso(200)
      return db.despesas
        .filter((d) => d.abastecimento)
        .slice(0, limite)
        .map((d) => ({
          id: d.id,
          data: d.data,
          placa: d.veiculo?.placa ?? '—',
          motorista: d.motorista?.nome ?? '—',
          litros: d.abastecimento!.litros,
          valorLitro: d.abastecimento!.valorLitro,
          valor: d.valor,
          posto: d.abastecimento!.posto,
          consumo: calcularConsumo(
            d.abastecimento!.litros,
            d.abastecimento!.odometroAntes,
            d.abastecimento!.odometroDepois,
          ),
        }))
    }
    return get<LinhaAbastecimento[]>('/despesas', {
      params: { tipo: 'abastecimento', porPagina: limite },
    })
  },

  categoriaDe(tipo: TipoDespesa): string {
    return TIPOS_DESPESA.find((t) => t.valor === tipo)?.categoria ?? 'Outros'
  },
}
