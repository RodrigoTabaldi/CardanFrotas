export type TipoDespesa =
  | 'abastecimento'
  | 'pedagio'
  | 'hospedagem'
  | 'refeicao'
  | 'reparo'
  | 'lavagem'
  | 'multa'
  | 'seguro'
  | 'licenciamento'
  | 'outro'

export type FormaPagamento = 'dinheiro' | 'debito' | 'credito' | 'cheque' | 'deposito'

export interface Despesa {
  id: string
  tipo: TipoDespesa
  descricao: string
  valor: number
  data: string
  veiculo?: { id: string; placa: string }
  motorista?: { id: string; nome: string }
  rota?: { id: string; numero: string }
  comprovante?: string
  formaPagamento: FormaPagamento
  bandeira?: string
  categoria: string
  /** Presente somente quando tipo === 'abastecimento' */
  abastecimento?: Abastecimento
  criadoPor: string
  criadoEm: string
}

export interface Abastecimento {
  litros: number
  valorLitro: number
  odometroAntes: number
  odometroDepois: number
  posto: string
  lat: number
  lng: number
  tanqueCheio: boolean
  notaFiscal?: string
}

export type DespesaInput = Omit<Despesa, 'id' | 'criadoEm' | 'criadoPor'>

export interface Faturamento {
  id: string
  rotaId: string
  rotaNumero: string
  cliente: string
  valorFrete: number
  adicionais: number
  descontos: number
  valorLiquido: number
  formaRecebimento: string
  dataPrevista: string
  dataEfetiva?: string
  status: 'pendente' | 'recebido' | 'atrasado'
}

export interface ResumoFinanceiro {
  receita: number
  despesa: number
  lucroBruto: number
  margem: number
  variacaoReceita: number
  variacaoDespesa: number
  variacaoLucro: number
  variacaoMargem: number
}

export interface SerieTemporal {
  periodo: string
  receita: number
  despesa: number
  lucro: number
}

export interface CustoPorCategoria {
  categoria: string
  valor: number
  percentual: number
}
