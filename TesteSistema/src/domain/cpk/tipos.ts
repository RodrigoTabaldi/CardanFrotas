import type { Centavos } from '../dinheiro'

/** Categorias fixas — rateadas por km rodado no período. */
export type CategoriaFixa =
  | 'depreciacao'
  | 'ipva'
  | 'licenciamento'
  | 'seguro'
  | 'salario_encargos'
  | 'custo_capital'

/** Categorias variáveis — consumo direto, medido no período. */
export type CategoriaVariavel =
  | 'combustivel'
  | 'pedagio'
  | 'pneu'
  | 'preventiva'
  | 'corretiva'
  | 'lubrificante'
  | 'arla'

export type CategoriaCPK = CategoriaFixa | CategoriaVariavel

export const CATEGORIAS_FIXAS: readonly CategoriaFixa[] = [
  'depreciacao',
  'ipva',
  'licenciamento',
  'seguro',
  'salario_encargos',
  'custo_capital',
] as const

export const CATEGORIAS_VARIAVEIS: readonly CategoriaVariavel[] = [
  'combustivel',
  'pedagio',
  'pneu',
  'preventiva',
  'corretiva',
  'lubrificante',
  'arla',
] as const

export const ROTULO_CATEGORIA: Record<CategoriaCPK, string> = {
  depreciacao: 'Depreciação',
  ipva: 'IPVA',
  licenciamento: 'Licenciamento',
  seguro: 'Seguro',
  salario_encargos: 'Salário e encargos',
  custo_capital: 'Custo de capital',
  combustivel: 'Combustível',
  pedagio: 'Pedágio',
  pneu: 'Pneus',
  preventiva: 'Manutenção preventiva',
  corretiva: 'Manutenção corretiva',
  lubrificante: 'Lubrificantes',
  arla: 'Arla 32',
}

/**
 * Parâmetros fixos do veículo. Valores anuais/mensais são informados no
 * período natural em que a transportadora os contrata — a conversão para o
 * período consultado é responsabilidade do motor.
 */
export interface ParametrosFixosVeiculo {
  tenantId: string
  veiculoId: string
  tipoVeiculo: string

  /** Depreciação linear */
  valorAquisicaoCentavos: Centavos
  valorResidualCentavos: Centavos
  vidaUtilMeses: number

  ipvaAnualCentavos: Centavos
  licenciamentoAnualCentavos: Centavos
  seguroMensalCentavos: Centavos
  salarioEncargosMensalCentavos: Centavos

  /** Valor imobilizado hoje, base do custo de oportunidade */
  valorAtualCentavos: Centavos
  /** Taxa anual do custo de capital, decimal (0.1175 = 11,75% a.a.) */
  taxaCustoCapitalAnual: number
}

/** Um lançamento variável já atribuído ao veículo e ao período. */
export interface LancamentoVariavel {
  tenantId: string
  veiculoId: string
  categoria: CategoriaVariavel
  valorCentavos: Centavos
  data: string
}

/**
 * Pneu não é despesa do mês em que foi comprado: é ativo que se consome por
 * km. O rateio usa a vida útil contratada.
 */
export interface JogoPneu {
  tenantId: string
  veiculoId: string
  valorCentavos: Centavos
  vidaUtilKm: number
  kmInstalacao: number
  dataInstalacao: string
}

/** Leituras de hodômetro que delimitam o km rodado no período. */
export interface LeituraHodometro {
  tenantId: string
  veiculoId: string
  km: number
  data: string
}

export interface DadosCPK {
  parametros: ParametrosFixosVeiculo
  lancamentos: LancamentoVariavel[]
  pneus: JogoPneu[]
  leituras: LeituraHodometro[]
  /** CPK total (centavos/km) dos demais veículos do mesmo tipo, para o desvio. */
  cpkFrotaMesmoTipo: number[]
}

export interface LinhaBreakdown {
  categoria: CategoriaCPK
  rotulo: string
  natureza: 'fixo' | 'variavel'
  custoCentavos: Centavos
  /** Centavos por km, com duas casas — é uma taxa, não um valor a liquidar. */
  cpk: number
  /** Participação no custo total, 0–100. */
  percentual: number
}

export interface ResultadoCPK {
  tenantId: string
  veiculoId: string
  inicio: string
  fim: string

  /** Centavos por km */
  cpkTotal: number
  cpkFixo: number
  cpkVariavel: number

  breakdown: LinhaBreakdown[]
  kmRodado: number
  custoTotalCentavos: Centavos
  custoFixoCentavos: Centavos
  custoVariavelCentavos: Centavos

  /** Desvio % contra a mediana da frota do mesmo tipo. Null sem comparáveis. */
  desvioMedianaPercentual: number | null
  medianaFrotaCpk: number | null

  /** Marcado quando não houve km no período — CPK é indefinido, não zero. */
  semQuilometragem: boolean
}
