import { calcularRentabilidade } from '@/utils/calculations'
import { formatarData, formatarMoeda } from '@/utils/formatters'
import { auditar } from '@/utils/logger'
import { USANDO_MOCK, get } from './apiClient'
import { atraso, custosPorCategoria, db, resumoFinanceiro, serieTemporalMensal } from '@/services/mock/db'

import type { CustoPorCategoria, SerieTemporal } from '@/types'

export type AgrupamentoRentabilidade = 'veiculo' | 'motorista' | 'rota' | 'cliente'

export interface LinhaRentabilidade {
  chave: string
  rotulo: string
  receita: number
  despesa: number
  lucro: number
  margem: number
  km: number
  custoPorKm: number
  viagens: number
}

export interface RelatorioDRE {
  periodo: string
  receitaBruta: number
  despesaTotal: number
  lucroBruto: number
  margem: number
  serie: SerieTemporal[]
  categorias: CustoPorCategoria[]
}

export interface LinhaCombustivel {
  id: string
  placa: string
  litros: number
  valor: number
  km: number
  consumo: number
  precoMedio: number
}

export const relatoriosService = {
  /** Demonstração do Resultado do Exercício, simplificada para transportadora. */
  async dre(meses = 12): Promise<RelatorioDRE> {
    if (USANDO_MOCK) {
      await atraso(400)
      const serie = serieTemporalMensal(meses)
      const categorias = custosPorCategoria(meses * 30)
      const resumo = resumoFinanceiro(meses * 30)

      return {
        periodo: `Últimos ${meses} meses`,
        receitaBruta: serie.reduce((acc, s) => acc + s.receita, 0),
        despesaTotal: serie.reduce((acc, s) => acc + s.despesa, 0),
        lucroBruto: serie.reduce((acc, s) => acc + s.lucro, 0),
        margem: resumo.margem,
        serie,
        categorias,
      }
    }
    return get<RelatorioDRE>('/relatorios/dre', { params: { meses } })
  },

  async rentabilidade(agruparPor: AgrupamentoRentabilidade = 'veiculo'): Promise<LinhaRentabilidade[]> {
    if (USANDO_MOCK) {
      await atraso(450)

      const grupos = new Map<string, { rotulo: string; receita: number; km: number; viagens: number }>()

      for (const rota of db.rotas.filter((r) => r.status === 'entregue')) {
        const { chave, rotulo } =
          agruparPor === 'veiculo'
            ? { chave: rota.veiculo.id, rotulo: rota.veiculo.placa }
            : agruparPor === 'motorista'
              ? { chave: rota.motorista.id, rotulo: rota.motorista.nome }
              : agruparPor === 'cliente'
                ? { chave: rota.cliente.id, rotulo: rota.cliente.nome }
                : { chave: rota.id, rotulo: `${rota.origem.cidade} → ${rota.destino.cidade}` }

        const atual = grupos.get(chave) ?? { rotulo, receita: 0, km: 0, viagens: 0 }
        atual.receita += rota.valorFrete
        atual.km += rota.distanciaTotal
        atual.viagens += 1
        grupos.set(chave, atual)
      }

      return Array.from(grupos, ([chave, g]) => {
        // Despesas atribuíveis a este grupo — o mesmo critério do backend
        const despesas = db.despesas
          .filter((d) => {
            if (agruparPor === 'veiculo') return d.veiculo?.id === chave
            if (agruparPor === 'motorista') return d.motorista?.id === chave
            if (agruparPor === 'rota') return d.rota?.id === chave
            const rota = db.rotas.find((r) => r.id === d.rota?.id)
            return rota?.cliente.id === chave
          })
          .map((d) => d.valor)

        const r = calcularRentabilidade(g.receita, despesas, g.km)

        return {
          chave,
          rotulo: g.rotulo,
          receita: Math.round(r.receita),
          despesa: Math.round(r.despesaTotal),
          lucro: Math.round(r.lucroBruto),
          margem: r.margem,
          km: Math.round(g.km),
          custoPorKm: r.custoPorKm,
          viagens: g.viagens,
        }
      }).sort((a, b) => b.lucro - a.lucro)
    }

    return get<LinhaRentabilidade[]>('/relatorios/rentabilidade', { params: { agruparPor } })
  },

  async combustivel(dias = 90): Promise<LinhaCombustivel[]> {
    if (USANDO_MOCK) {
      await atraso(400)
      const abastecimentos = db.despesas.filter(
        (d) => d.abastecimento && +new Date(d.data) >= Date.now() - dias * 86400000,
      )

      const porVeiculo = new Map<string, { placa: string; litros: number; valor: number; km: number }>()
      for (const d of abastecimentos) {
        if (!d.veiculo) continue
        const atual = porVeiculo.get(d.veiculo.id) ?? { placa: d.veiculo.placa, litros: 0, valor: 0, km: 0 }
        atual.litros += d.abastecimento!.litros
        atual.valor += d.valor
        atual.km += Math.max(0, d.abastecimento!.odometroDepois - d.abastecimento!.odometroAntes)
        porVeiculo.set(d.veiculo.id, atual)
      }

      return Array.from(porVeiculo, ([id, v]) => ({
        id,
        placa: v.placa,
        litros: Number(v.litros.toFixed(1)),
        valor: Math.round(v.valor),
        km: Math.round(v.km),
        consumo: v.km > 0 ? (v.litros / v.km) * 100 : 0,
        precoMedio: v.litros > 0 ? v.valor / v.litros : 0,
      })).sort((a, b) => b.valor - a.valor)
    }
    return get<LinhaCombustivel[]>('/relatorios/combustivel', { params: { dias } })
  },

  /**
   * Exportação. O PDF definitivo é gerado no backend (fontes, cabeçalho da
   * empresa, assinatura digital); no modo demo entregamos um CSV real —
   * o arquivo abre no Excel e contém os mesmos dados da tela.
   */
  async exportar(
    nome: string,
    colunas: Array<{ chave: string; rotulo: string; formato?: 'moeda' | 'data' | 'texto' }>,
    linhas: readonly object[],
  ): Promise<void> {
    auditar('relatorio.exportar', { nome, linhas: linhas.length })

    const escapar = (valor: string) => `"${valor.replace(/"/g, '""')}"`

    const formatar = (valor: unknown, formato?: string): string => {
      if (valor == null) return ''
      if (formato === 'moeda') return formatarMoeda(Number(valor))
      if (formato === 'data') return formatarData(String(valor))
      return String(valor)
    }

    const cabecalho = colunas.map((c) => escapar(c.rotulo)).join(';')
    const corpo = linhas
      .map((linha) => {
        const registro = linha as Record<string, unknown>
        return colunas.map((c) => escapar(formatar(registro[c.chave], c.formato))).join(';')
      })
      .join('\n')

    // BOM para o Excel em pt-BR reconhecer os acentos
    const blob = new Blob([`﻿${cabecalho}\n${corpo}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${nome}-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  },
}
