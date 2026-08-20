export type TipoManutencao = 'preventiva' | 'corretiva' | 'revisao' | 'pneus' | 'oleo' | 'freios'
export type StatusManutencao = 'agendada' | 'em_andamento' | 'concluida' | 'vencida' | 'cancelada'

export interface ItemManutencao {
  descricao: string
  custo: number
}

export interface Manutencao {
  id: string
  veiculo: { id: string; placa: string; modelo: string }
  tipo: TipoManutencao
  descricao: string
  status: StatusManutencao
  dataAgendada: string
  dataConclusao?: string
  /** Odômetro-alvo que dispara a manutenção */
  odometroAlvo: number
  odometroExecucao?: number
  custoEstimado: number
  custoReal?: number
  fornecedor?: { nome: string; telefone: string }
  itens: ItemManutencao[]
  observacoes?: string
  criadoEm: string
}

export type ManutencaoInput = Omit<Manutencao, 'id' | 'criadoEm' | 'custoReal' | 'dataConclusao'>
