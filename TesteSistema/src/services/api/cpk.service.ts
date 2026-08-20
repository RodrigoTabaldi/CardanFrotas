import type { Veiculo } from '@/types'
import { deReais } from '@/domain/dinheiro'
import { calcularCPK } from '@/domain/cpk/calcularCPK'
import {
  competenciaDe,
  limitesDaCompetencia,
  resolverCPKDaCompetencia,
  type RepositorioSnapshotCPK,
} from '@/domain/cpk/snapshot'
import type {
  CategoriaVariavel,
  DadosCPK,
  JogoPneu,
  LancamentoVariavel,
  LeituraHodometro,
  ParametrosFixosVeiculo,
  ResultadoCPK,
} from '@/domain/cpk/tipos'
import { USANDO_MOCK, get } from './apiClient'
import { atraso, db } from '@/services/mock/db'

/**
 * Ponte entre o motor puro de CPK e as fontes de dados.
 *
 * Mantém o mesmo formato dos demais serviços (branch `USANDO_MOCK`), então
 * apontar para a API real é trocar a variável de ambiente — nenhum componente
 * ou hook muda.
 */

/** De onde sai cada categoria variável, a partir da despesa já existente. */
const CATEGORIA_POR_TIPO_DESPESA: Record<string, CategoriaVariavel> = {
  abastecimento: 'combustivel',
  pedagio: 'pedagio',
  reparo: 'corretiva',
  lavagem: 'preventiva',
}

/**
 * Parâmetros fixos de demonstração, derivados do próprio cadastro do veículo.
 * Em produção vêm de `cpk_parametros_veiculo`; aqui são estimados para a tela
 * ter número plausível sem exigir um cadastro que ainda não existe na UI.
 */
function parametrosDemo(veiculo: Veiculo, tenantId: string): ParametrosFixosVeiculo {
  const aquisicao = deReais(veiculo.historicoProprietario.valorAquisicao)
  const idadeAnos = Math.max(0, new Date().getFullYear() - veiculo.ano)

  return {
    tenantId,
    veiculoId: veiculo.id,
    tipoVeiculo: veiculo.tipoCarga,
    valorAquisicaoCentavos: aquisicao,
    // Residual de 25% é a praxe de mercado para cavalo mecânico
    valorResidualCentavos: Math.round(aquisicao * 0.25),
    vidaUtilMeses: 120,
    ipvaAnualCentavos: Math.round(aquisicao * 0.015),
    licenciamentoAnualCentavos: deReais(190),
    seguroMensalCentavos: Math.round((aquisicao * 0.06) / 12),
    salarioEncargosMensalCentavos: deReais(5200 * 1.7),
    // Depreciação de 8% ao ano sobre o valor de aquisição
    valorAtualCentavos: Math.round(aquisicao * Math.max(0.3, 1 - idadeAnos * 0.08)),
    taxaCustoCapitalAnual: 0.1175,
  }
}

/**
 * O recorte por período é feito dentro do motor, que é quem conhece a regra.
 * Aqui só reunimos tudo do veículo — é o que mantém `calcularCPK` puro e
 * testável com fixture.
 */
function montarDados(veiculo: Veiculo, tenantId: string): DadosCPK {
  const lancamentos: LancamentoVariavel[] = db.despesas
    .filter((d) => d.veiculo?.id === veiculo.id)
    .map((d) => {
      const categoria = CATEGORIA_POR_TIPO_DESPESA[d.tipo]
      if (!categoria) return null
      return {
        tenantId,
        veiculoId: veiculo.id,
        categoria,
        valorCentavos: deReais(d.valor),
        data: d.data,
      } satisfies LancamentoVariavel
    })
    .filter((l): l is LancamentoVariavel => l !== null)

  /*
   * Hodômetro reconstruído a partir das viagens.
   *
   * Os abastecimentos do dataset de demonstração trazem pares de odômetro
   * independentes entre si, sem série contínua — usá-los davam poucas centenas
   * de km por mês e o CPK estourava, porque o custo fixo do mês inteiro era
   * dividido por quase nada. As rotas têm distância e data reais, então a
   * série sai delas. Em produção isto vem de `leitura_hodometro`, alimentada
   * pelo rastreador e pelo abastecimento.
   */
  const viagens = db.rotas
    .filter((r) => r.veiculo.id === veiculo.id && r.distanciaPercorrida > 0)
    .sort((a, b) => +new Date(a.dataSaida) - +new Date(b.dataSaida))

  const kmTotalHistorico = viagens.reduce((a, r) => a + r.distanciaPercorrida, 0)
  let acumulado = Math.max(0, veiculo.odometro - kmTotalHistorico)

  const leituras: LeituraHodometro[] = []
  for (const viagem of viagens) {
    leituras.push({ tenantId, veiculoId: veiculo.id, km: Math.round(acumulado), data: viagem.dataSaida })
    acumulado += viagem.distanciaPercorrida
    leituras.push({
      tenantId,
      veiculoId: veiculo.id,
      km: Math.round(acumulado),
      data: viagem.dataEntregaReal ?? viagem.dataEntregaPrevista,
    })
  }

  const pneus: JogoPneu[] = [
    {
      tenantId,
      veiculoId: veiculo.id,
      valorCentavos: deReais(18500),
      vidaUtilKm: 110_000,
      kmInstalacao: Math.max(0, veiculo.odometro - 40_000),
      dataInstalacao: new Date(Date.now() - 200 * 86_400_000).toISOString(),
    },
  ]

  return {
    parametros: parametrosDemo(veiculo, tenantId),
    lancamentos,
    pneus,
    leituras,
    cpkFrotaMesmoTipo: [],
  }
}

/** Snapshot em memória para o modo demo. */
const snapshotsMemoria = new Map<string, ResultadoCPK>()

const repositorioMemoria: RepositorioSnapshotCPK = {
  async buscar(tenantId, veiculoId, competencia) {
    return snapshotsMemoria.get(`${tenantId}:${veiculoId}:${competencia}`) ?? null
  },
  async salvar(snapshot) {
    snapshotsMemoria.set(
      `${snapshot.tenantId}:${snapshot.veiculoId}:${competenciaDe(snapshot.inicio)}`,
      snapshot,
    )
  },
  async listarPorCompetencia(tenantId, competencia) {
    return Array.from(snapshotsMemoria.values()).filter(
      (s) => s.tenantId === tenantId && competenciaDe(s.inicio) === competencia,
    )
  },
}

function calcularParaVeiculo(
  veiculo: Veiculo,
  tenantId: string,
  inicio: string,
  fim: string,
  cpkFrotaMesmoTipo: number[],
): ResultadoCPK {
  const dados = montarDados(veiculo, tenantId)
  return calcularCPK(veiculo.id, inicio, fim, { ...dados, cpkFrotaMesmoTipo })
}

export const cpkService = {
  /**
   * CPK de um veículo num intervalo arbitrário.
   * A mediana comparativa usa os veículos ativos do mesmo tipo de carga.
   */
  async calcular(
    tenantId: string,
    veiculoId: string,
    inicio: string,
    fim: string,
  ): Promise<ResultadoCPK> {
    if (USANDO_MOCK) {
      await atraso(280)
      const veiculo = db.veiculos.find((v) => v.id === veiculoId)
      if (!veiculo) throw Object.assign(new Error('Veículo não encontrado'), { status: 404 })

      const paresDoTipo = db.veiculos.filter(
        (v) => v.id !== veiculoId && v.tipoCarga === veiculo.tipoCarga && v.status === 'ativo',
      )

      const cpkPares = paresDoTipo
        .map((v) => calcularParaVeiculo(v, tenantId, inicio, fim, []).cpkTotal)
        .filter((c) => c > 0)

      return calcularParaVeiculo(veiculo, tenantId, inicio, fim, cpkPares)
    }

    return get<ResultadoCPK>(`/cpk/${veiculoId}`, { params: { inicio, fim } })
  },

  /** CPK da competência, servido do snapshot quando o mês já fechou. */
  async porCompetencia(
    tenantId: string,
    veiculoId: string,
    competencia: string,
  ): Promise<ResultadoCPK> {
    if (USANDO_MOCK) {
      return resolverCPKDaCompetencia({
        tenantId,
        veiculoId,
        competencia,
        repositorio: repositorioMemoria,
        calcular: (inicio, fim) => this.calcular(tenantId, veiculoId, inicio, fim),
      })
    }

    return get<ResultadoCPK>(`/cpk/${veiculoId}/competencia/${competencia}`)
  },

  /** Ranking da frota na competência — base do comparativo e do detector. */
  async rankingFrota(tenantId: string, competencia: string): Promise<ResultadoCPK[]> {
    if (USANDO_MOCK) {
      await atraso(340)
      const { inicio, fim } = limitesDaCompetencia(competencia)
      const ativos = db.veiculos.filter((v) => v.status !== 'sucata')

      const porTipo = new Map<string, number[]>()
      const parciais = ativos.map((v) => {
        const r = calcularParaVeiculo(v, tenantId, inicio, fim, [])
        if (r.cpkTotal > 0) {
          porTipo.set(v.tipoCarga, [...(porTipo.get(v.tipoCarga) ?? []), r.cpkTotal])
        }
        return { veiculo: v, parcial: r }
      })

      // Segunda passada: agora cada veículo se compara com os pares do tipo
      return parciais
        .map(({ veiculo, parcial }) =>
          calcularParaVeiculo(
            veiculo,
            tenantId,
            inicio,
            fim,
            (porTipo.get(veiculo.tipoCarga) ?? []).filter((c) => c !== parcial.cpkTotal),
          ),
        )
        .sort((a, b) => b.cpkTotal - a.cpkTotal)
    }

    return get<ResultadoCPK[]>('/cpk/ranking', { params: { competencia } })
  },
}
