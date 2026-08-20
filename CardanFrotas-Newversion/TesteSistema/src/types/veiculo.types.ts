export type TipoCarga = 'seco' | 'refrigerado' | 'tanque' | 'container'
export type StatusVeiculo = 'ativo' | 'manutencao' | 'parado' | 'sucata'

export interface Dimensoes {
  /** metros */
  comprimento: number
  largura: number
  altura: number
}

export interface Rastreador {
  id: string
  modelo: string
  operadora: string
}

export interface HistoricoProprietario {
  dataAquisicao: string
  valorAquisicao: number
  condicao: 'novo' | 'seminovo' | 'usado'
}

export interface Veiculo {
  id: string
  placa: string
  marca: string
  modelo: string
  ano: number
  tipoCarga: TipoCarga
  /** kg */
  capacidadeCarga: number
  /** kg */
  pesoVazio: number
  dimensoes: Dimensoes
  status: StatusVeiculo
  /** km */
  odometro: number
  renavam: string
  ipvaVencimento: string
  rastreador: Rastreador
  historicoProprietario: HistoricoProprietario
  /** L/100km — média móvel calculada a partir dos abastecimentos */
  consumoMedio: number
  criadoEm: string
  atualizadoEm: string
}

export type VeiculoInput = Omit<Veiculo, 'id' | 'criadoEm' | 'atualizadoEm' | 'consumoMedio'>
