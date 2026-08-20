import type { TipoCarga } from './veiculo.types'

export type StatusRota = 'planejada' | 'iniciada' | 'entregue' | 'atrasada' | 'cancelada'

export type TipoOcorrencia =
  | 'avaria'
  | 'roubo'
  | 'acidente'
  | 'multa'
  | 'problema_mecanico'
  | 'atraso_cliente'

export interface Local {
  endereco: string
  cidade: string
  estado: string
  lat: number
  lng: number
}

export interface Carga {
  tipo: TipoCarga
  /** kg */
  peso: number
  /** m³ */
  volume: number
  descricao: string
}

export interface ClienteRef {
  id: string
  nome: string
  cnpj: string
}

export interface PontoRastreamento {
  timestamp: string
  lat: number
  lng: number
  /** km/h */
  velocidade: number
  /** km */
  odometro: number
}

export interface ProvaEntrega {
  fotoCarga: string
  assinatura: string
  fotoDocumento?: string
  timestamp: string
  lat: number
  lng: number
  odometro: number
  recebedor: string
  observacoes?: string
}

export interface Ocorrencia {
  id: string
  tipo: TipoOcorrencia
  descricao: string
  data: string
  gravidade: 'baixa' | 'media' | 'alta' | 'critica'
  custoEstimado?: number
  resolvida: boolean
}

export interface Rota {
  id: string
  /** CT-e ou número sequencial interno */
  numero: string
  origem: Local
  destino: Local
  carga: Carga
  cliente: ClienteRef
  veiculo: { id: string; placa: string }
  motorista: { id: string; nome: string }
  valorFrete: number
  /** km previstos pela roteirização */
  distanciaTotal: number
  /** km já percorridos */
  distanciaPercorrida: number
  dataSaida: string
  dataEntregaPrevista: string
  dataEntregaReal?: string
  status: StatusRota
  rastreamento: PontoRastreamento[]
  provaEntrega?: ProvaEntrega
  ocorrencias: Ocorrencia[]
  documentos: { cte?: string; mdfe?: string; nfe?: string }
  observacoes?: string
  criadoEm: string
}

export type RotaInput = Pick<
  Rota,
  'origem' | 'destino' | 'carga' | 'cliente' | 'veiculo' | 'motorista' | 'valorFrete' | 'observacoes'
> & {
  dataSaida: string
  dataEntregaPrevista: string
  documentos?: Rota['documentos']
}
