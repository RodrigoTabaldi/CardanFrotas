export type SeveridadeAlerta = 'critico' | 'aviso' | 'info'

export type CategoriaAlerta =
  | 'veiculo_offline'
  | 'roubo_suspeito'
  | 'acidente'
  | 'documentacao_vencida'
  | 'manutencao_vencida'
  | 'velocidade_excessiva'
  | 'desvio_rota'
  | 'consumo_anormal'
  | 'parada_nao_programada'
  | 'manutencao_proxima'
  | 'rota_entregue'
  | 'abastecimento_registrado'
  | 'rota_iniciada'

export interface Alerta {
  id: string
  severidade: SeveridadeAlerta
  categoria: CategoriaAlerta
  titulo: string
  descricao: string
  timestamp: string
  lido: boolean
  veiculo?: { id: string; placa: string }
  motorista?: { id: string; nome: string }
  rota?: { id: string; numero: string }
  /** Rota da aplicação para onde o alerta leva */
  href?: string
}
