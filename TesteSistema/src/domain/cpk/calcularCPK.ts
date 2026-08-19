import { arredondarBancario, centavos, mediana, type Centavos } from '../dinheiro'
import {
  CATEGORIAS_FIXAS,
  CATEGORIAS_VARIAVEIS,
  ROTULO_CATEGORIA,
  type CategoriaCPK,
  type DadosCPK,
  type LinhaBreakdown,
  type ResultadoCPK,
} from './tipos'

export class TenantDivergente extends Error {
  constructor(esperado: string, encontrado: string) {
    super(`Registro de outro tenant no cálculo: esperado ${esperado}, veio ${encontrado}`)
    this.name = 'TenantDivergente'
  }
}

const DIAS_MES = 30.436875 // média gregoriana; evita mês de 28 inflar o CPK

function diasEntre(inicio: string, fim: string): number {
  return Math.max(0, (+new Date(fim) - +new Date(inicio)) / 86_400_000)
}

function dentroDoPeriodo(data: string, inicio: string, fim: string): boolean {
  const t = +new Date(data)
  return t >= +new Date(inicio) && t <= +new Date(fim)
}

/**
 * Motor de custo por quilômetro.
 *
 * Função pura: recebe tudo o que precisa em `dados` e não toca em I/O, relógio
 * ou aleatoriedade. Quem busca no banco é `cpkService.calcular`, o que mantém
 * este núcleo testável com fixture e reprodutível no snapshot mensal.
 *
 * Fixos são rateados pelo km efetivamente rodado no período: um caminhão
 * parado não fica barato, fica caro — é isso que o indicador precisa mostrar.
 */
export function calcularCPK(
  veiculoId: string,
  inicio: string,
  fim: string,
  dados: DadosCPK,
): ResultadoCPK {
  const { parametros, lancamentos, pneus, leituras, cpkFrotaMesmoTipo } = dados
  const tenantId = parametros.tenantId

  if (parametros.veiculoId !== veiculoId) {
    throw new Error(`Parâmetros são do veículo ${parametros.veiculoId}, não de ${veiculoId}`)
  }

  // Isolamento de tenant validado no domínio também: a query já filtra, mas um
  // join mal escrito não pode vazar custo de outra transportadora para o CPK.
  for (const registro of [...lancamentos, ...pneus, ...leituras]) {
    if (registro.tenantId !== tenantId) throw new TenantDivergente(tenantId, registro.tenantId)
  }

  /* ---------------------------------------------------------------
     Quilometragem do período
     --------------------------------------------------------------- */
  const leiturasPeriodo = leituras
    .filter((l) => l.veiculoId === veiculoId && dentroDoPeriodo(l.data, inicio, fim))
    .sort((a, b) => +new Date(a.data) - +new Date(b.data))

  const kmRodado =
    leiturasPeriodo.length >= 2
      ? Math.max(0, leiturasPeriodo[leiturasPeriodo.length - 1].km - leiturasPeriodo[0].km)
      : 0

  /* ---------------------------------------------------------------
     Custos fixos, prorrateados para a duração do período
     --------------------------------------------------------------- */
  const dias = diasEntre(inicio, fim)
  const fracaoMes = dias / DIAS_MES

  const depreciacaoMensal =
    parametros.vidaUtilMeses > 0
      ? (parametros.valorAquisicaoCentavos - parametros.valorResidualCentavos) /
        parametros.vidaUtilMeses
      : 0

  const custoCapitalMensal = (parametros.valorAtualCentavos * parametros.taxaCustoCapitalAnual) / 12

  const fixos: Record<string, Centavos> = {
    depreciacao: centavos(depreciacaoMensal * fracaoMes),
    ipva: centavos((parametros.ipvaAnualCentavos / 12) * fracaoMes),
    licenciamento: centavos((parametros.licenciamentoAnualCentavos / 12) * fracaoMes),
    seguro: centavos(parametros.seguroMensalCentavos * fracaoMes),
    salario_encargos: centavos(parametros.salarioEncargosMensalCentavos * fracaoMes),
    custo_capital: centavos(custoCapitalMensal * fracaoMes),
  }

  /* ---------------------------------------------------------------
     Custos variáveis
     --------------------------------------------------------------- */
  const variaveis: Record<string, Centavos> = Object.fromEntries(
    CATEGORIAS_VARIAVEIS.map((c) => [c, 0]),
  )

  for (const lancamento of lancamentos) {
    if (lancamento.veiculoId !== veiculoId) continue
    if (!dentroDoPeriodo(lancamento.data, inicio, fim)) continue
    // Pneu entra pelo rateio de vida útil, não pela nota de compra
    if (lancamento.categoria === 'pneu') continue
    variaveis[lancamento.categoria] += lancamento.valorCentavos
  }

  // Pneu: custo por km da vida útil × km rodados no período
  const custoPneuPorKm = pneus
    .filter((p) => p.veiculoId === veiculoId && p.vidaUtilKm > 0)
    .reduce((acc, p) => acc + p.valorCentavos / p.vidaUtilKm, 0)

  variaveis.pneu = centavos(custoPneuPorKm * kmRodado)

  /* ---------------------------------------------------------------
     Consolidação
     --------------------------------------------------------------- */
  const custoFixoCentavos = CATEGORIAS_FIXAS.reduce((a, c) => a + fixos[c], 0)
  const custoVariavelCentavos = CATEGORIAS_VARIAVEIS.reduce((a, c) => a + variaveis[c], 0)
  const custoTotalCentavos = custoFixoCentavos + custoVariavelCentavos

  const semQuilometragem = kmRodado <= 0
  const porKm = (valor: Centavos) =>
    semQuilometragem ? 0 : arredondarBancario(valor / kmRodado, 2)

  const breakdown: LinhaBreakdown[] = [
    ...CATEGORIAS_FIXAS.map((categoria) => ({ categoria: categoria as CategoriaCPK, natureza: 'fixo' as const, custo: fixos[categoria] })),
    ...CATEGORIAS_VARIAVEIS.map((categoria) => ({ categoria: categoria as CategoriaCPK, natureza: 'variavel' as const, custo: variaveis[categoria] })),
  ]
    .map(({ categoria, natureza, custo }) => ({
      categoria,
      rotulo: ROTULO_CATEGORIA[categoria],
      natureza,
      custoCentavos: custo,
      cpk: porKm(custo),
      percentual:
        custoTotalCentavos > 0 ? arredondarBancario((custo / custoTotalCentavos) * 100, 1) : 0,
    }))
    .sort((a, b) => b.custoCentavos - a.custoCentavos)

  const cpkTotal = porKm(custoTotalCentavos)

  /* ---------------------------------------------------------------
     Desvio contra a frota do mesmo tipo
     --------------------------------------------------------------- */
  const comparaveis = cpkFrotaMesmoTipo.filter((v) => Number.isFinite(v) && v > 0)
  const medianaFrota = comparaveis.length > 0 ? mediana(comparaveis) : null

  const desvioMedianaPercentual =
    medianaFrota && medianaFrota > 0 && !semQuilometragem
      ? arredondarBancario(((cpkTotal - medianaFrota) / medianaFrota) * 100, 1)
      : null

  return {
    tenantId,
    veiculoId,
    inicio,
    fim,
    cpkTotal,
    cpkFixo: porKm(custoFixoCentavos),
    cpkVariavel: porKm(custoVariavelCentavos),
    breakdown,
    kmRodado,
    custoTotalCentavos,
    custoFixoCentavos,
    custoVariavelCentavos,
    desvioMedianaPercentual,
    medianaFrotaCpk: medianaFrota,
    semQuilometragem,
  }
}
