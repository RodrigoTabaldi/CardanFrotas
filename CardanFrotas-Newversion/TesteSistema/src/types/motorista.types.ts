export type StatusMotorista = 'ativo' | 'afastado' | 'demitido' | 'ferias'
export type TipoContrato = 'CLT' | 'PJ' | 'Terceirizado'
export type CategoriaCNH = 'C' | 'D' | 'E'

export interface CNH {
  numero: string
  categoria: CategoriaCNH
  vencimento: string
}

export interface Endereco {
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cidade: string
  estado: string
  cep: string
}

export interface DocumentoMotorista {
  tipo: string
  url: string
  validadeAte?: string
}

export interface Infracao {
  data: string
  descricao: string
  penalidade: string
  pontos: number
}

export interface Motorista {
  id: string
  cpf: string
  cnh: CNH
  nome: string
  email: string
  telefone: string
  endereco: Endereco
  salarioBase: number
  tipoContrato: TipoContrato
  status: StatusMotorista
  documentos: DocumentoMotorista[]
  historicoInfracoes: Infracao[]
  /** 0–5 */
  rating: number
  fotoUrl: string
  /** km acumulados no mês corrente */
  kmMes: number
  criadoEm: string
  atualizadoEm: string
}

export type MotoristaInput = Omit<
  Motorista,
  'id' | 'criadoEm' | 'atualizadoEm' | 'kmMes' | 'historicoInfracoes' | 'documentos'
>
