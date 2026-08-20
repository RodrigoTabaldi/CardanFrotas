import type { StatusVeiculo } from './veiculo.types'

export type StatusOperacional =
  | 'em_transito'
  | 'parado'
  | 'carregando'
  | 'descarregando'
  | 'offline'
  | 'manutencao'

/** Instantâneo de um veículo tal como aparece no mapa. */
export interface PosicaoVeiculo {
  veiculoId: string
  placa: string
  modelo: string
  motorista: { id: string; nome: string }
  lat: number
  lng: number
  /** km/h */
  velocidade: number
  /** graus, 0 = norte */
  direcao: number
  odometro: number
  statusOperacional: StatusOperacional
  statusVeiculo: StatusVeiculo
  ultimaAtualizacao: string
  rota?: {
    id: string
    numero: string
    origem: string
    destino: string
    distanciaTotal: number
    distanciaPercorrida: number
    eta: string
    atrasoMinutos: number
    valorFrete: number
    cargaPeso: number
    cargaCapacidade: number
    consumoMedio: number
  }
}

export interface ParadaRegistrada {
  lat: number
  lng: number
  inicio: string
  fim?: string
  duracaoMinutos: number
  programada: boolean
}

export interface HistoricoTrajeto {
  veiculoId: string
  pontos: Array<{ lat: number; lng: number; timestamp: string; velocidade: number }>
  paradas: ParadaRegistrada[]
  velocidadeMedia: number
  velocidadeMaxima: number
  distanciaTotal: number
}

/** Mensagens do canal de tempo real (WebSocket ou simulador local). */
export type EventoTempoReal =
  | { tipo: 'posicao'; payload: PosicaoVeiculo }
  | { tipo: 'alerta'; payload: import('./alerta.types').Alerta }
  | { tipo: 'rota_status'; payload: { rotaId: string; status: string } }
