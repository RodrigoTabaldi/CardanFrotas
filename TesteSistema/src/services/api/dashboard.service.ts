import type { Alerta, Manutencao, ResumoFinanceiro, Rota, SerieTemporal, CustoPorCategoria } from '@/types'
import { calcularUtilizacaoFrota, projetarCusto } from '@/utils/calculations'
import { USANDO_MOCK, get, patch } from './apiClient'
import {
  atraso,
  custosPorCategoria,
  db,
  kmRodados,
  rankingMotoristas,
  resumoFinanceiro,
  resumoOperacional,
  serieTemporalMensal,
  topRotasLucrativas,
} from '@/services/mock/db'

export interface ResumoOperacional {
  frotaTotal: number
  frotaAtiva: number
  emOperacao: number
  emManutencao: number
  offline: number
  rotasPlanejadas: number
  rotasAtrasadas: number
  entreguesHoje: number
  manutencoesProximas: number
  motoristasAtivos: number
}

export interface TrechoLucrativo {
  trecho: string
  receita: number
  viagens: number
  km: number
  receitaPorKm: number
}

export interface DesempenhoMotorista {
  id: string
  nome: string
  kmMes: number
  rating: number
  multas: number
  combustivelMes: number
  entregas: number
  pontualidade: number
}

export interface DashboardExecutivo {
  financeiro: ResumoFinanceiro
  operacional: ResumoOperacional
  utilizacao: number
  custoPorKm: number
  kmRodados: number
  serie: SerieTemporal[]
  topRotas: TrechoLucrativo[]
  ranking: DesempenhoMotorista[]
}

export interface DashboardFinanceiro extends ResumoFinanceiro {
  serie: SerieTemporal[]
  categorias: CustoPorCategoria[]
  custoPorKm: number
  kmRodados: number
  previsaoDespesa: number
  previsaoReceita: number
}

export interface DashboardOperacional extends ResumoOperacional {
  proximasEntregas: Rota[]
  manutencoesProgramadas: Manutencao[]
}

export const dashboardService = {
  async executivo(dias = 30): Promise<DashboardExecutivo> {
    if (USANDO_MOCK) {
      await atraso(320)
      const financeiro = resumoFinanceiro(dias)
      const operacional = resumoOperacional()
      const km = kmRodados(dias)

      return {
        financeiro,
        operacional,
        utilizacao: calcularUtilizacaoFrota(operacional.emOperacao, operacional.frotaAtiva),
        custoPorKm: km > 0 ? financeiro.despesa / km : 0,
        kmRodados: km,
        serie: serieTemporalMensal(12),
        topRotas: topRotasLucrativas(5),
        ranking: rankingMotoristas(8),
      }
    }
    return get<DashboardExecutivo>('/dashboard/executivo/resumo', { params: { dias } })
  },

  async financeiro(dias = 30): Promise<DashboardFinanceiro> {
    if (USANDO_MOCK) {
      await atraso(320)
      const serie = serieTemporalMensal(12)
      const financeiro = resumoFinanceiro(dias)
      const km = kmRodados(dias)

      return {
        ...financeiro,
        serie,
        categorias: custosPorCategoria(dias),
        custoPorKm: km > 0 ? financeiro.despesa / km : 0,
        kmRodados: km,
        // Projeção transparente por regressão linear sobre os meses fechados
        previsaoDespesa: projetarCusto(serie.map((s) => s.despesa)),
        previsaoReceita: projetarCusto(serie.map((s) => s.receita)),
      }
    }
    return get<DashboardFinanceiro>('/dashboard/financeiro/resumo', { params: { dias } })
  },

  async operacional(): Promise<DashboardOperacional> {
    if (USANDO_MOCK) {
      await atraso(280)
      return {
        ...resumoOperacional(),
        proximasEntregas: db.rotas
          .filter((r) => r.status === 'iniciada' || r.status === 'planejada')
          .sort((a, b) => +new Date(a.dataEntregaPrevista) - +new Date(b.dataEntregaPrevista))
          .slice(0, 8),
        manutencoesProgramadas: db.manutencoes.filter((m) => m.status === 'agendada').slice(0, 8),
      }
    }
    return get<DashboardOperacional>('/dashboard/operacional/status')
  },

  async alertas(): Promise<Alerta[]> {
    if (USANDO_MOCK) {
      await atraso(200)
      return db.alertas
    }
    return get<Alerta[]>('/dashboard/alertas')
  },

  async marcarAlertaLido(id: string): Promise<void> {
    if (USANDO_MOCK) {
      await atraso(120)
      const alerta = db.alertas.find((a) => a.id === id)
      if (alerta) alerta.lido = true
      return
    }
    await patch(`/alertas/${id}`, { lido: true })
  },

  async marcarTodosLidos(): Promise<void> {
    if (USANDO_MOCK) {
      await atraso(180)
      db.alertas.forEach((a) => (a.lido = true))
      return
    }
    await patch('/alertas/marcar-lidos')
  },
}
