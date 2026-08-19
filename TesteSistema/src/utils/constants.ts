import type { StatusRota } from '@/types/rota.types'
import type { StatusVeiculo, TipoCarga } from '@/types/veiculo.types'
import type { StatusMotorista, TipoContrato } from '@/types/motorista.types'
import type { TipoDespesa } from '@/types/despesa.types'
import type { StatusManutencao, TipoManutencao } from '@/types/manutencao.types'
import type { StatusOperacional } from '@/types/rastreamento.types'
import type { TipoUsuario } from '@/types/auth.types'

/** Tom semântico dos badges — mapeia 1:1 com as variantes do componente Badge. */
export type Tom = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'forecast'

interface Rotulo<T extends string> {
  valor: T
  rotulo: string
  tom: Tom
}

export const STATUS_ROTA: Record<StatusRota, Rotulo<StatusRota>> = {
  planejada: { valor: 'planejada', rotulo: 'Planejada', tom: 'neutral' },
  iniciada: { valor: 'iniciada', rotulo: 'Em trânsito', tom: 'info' },
  entregue: { valor: 'entregue', rotulo: 'Entregue', tom: 'success' },
  atrasada: { valor: 'atrasada', rotulo: 'Atrasada', tom: 'warning' },
  cancelada: { valor: 'cancelada', rotulo: 'Cancelada', tom: 'danger' },
}

export const STATUS_VEICULO: Record<StatusVeiculo, Rotulo<StatusVeiculo>> = {
  ativo: { valor: 'ativo', rotulo: 'Ativo', tom: 'success' },
  manutencao: { valor: 'manutencao', rotulo: 'Manutenção', tom: 'warning' },
  parado: { valor: 'parado', rotulo: 'Parado', tom: 'neutral' },
  sucata: { valor: 'sucata', rotulo: 'Sucata', tom: 'danger' },
}

export const STATUS_OPERACIONAL: Record<StatusOperacional, Rotulo<StatusOperacional>> = {
  em_transito: { valor: 'em_transito', rotulo: 'Em trânsito', tom: 'info' },
  parado: { valor: 'parado', rotulo: 'Parado', tom: 'neutral' },
  carregando: { valor: 'carregando', rotulo: 'Carregando', tom: 'warning' },
  descarregando: { valor: 'descarregando', rotulo: 'Descarregando', tom: 'warning' },
  offline: { valor: 'offline', rotulo: 'Offline', tom: 'danger' },
  manutencao: { valor: 'manutencao', rotulo: 'Manutenção', tom: 'warning' },
}

export const STATUS_MOTORISTA: Record<StatusMotorista, Rotulo<StatusMotorista>> = {
  ativo: { valor: 'ativo', rotulo: 'Ativo', tom: 'success' },
  afastado: { valor: 'afastado', rotulo: 'Afastado', tom: 'warning' },
  demitido: { valor: 'demitido', rotulo: 'Demitido', tom: 'danger' },
  ferias: { valor: 'ferias', rotulo: 'Férias', tom: 'info' },
}

export const STATUS_MANUTENCAO: Record<StatusManutencao, Rotulo<StatusManutencao>> = {
  agendada: { valor: 'agendada', rotulo: 'Agendada', tom: 'info' },
  em_andamento: { valor: 'em_andamento', rotulo: 'Em andamento', tom: 'warning' },
  concluida: { valor: 'concluida', rotulo: 'Concluída', tom: 'success' },
  vencida: { valor: 'vencida', rotulo: 'Vencida', tom: 'danger' },
  cancelada: { valor: 'cancelada', rotulo: 'Cancelada', tom: 'neutral' },
}

export const TIPOS_CARGA: Array<{ valor: TipoCarga; rotulo: string; icone: string }> = [
  { valor: 'seco', rotulo: 'Carga seca', icone: '📦' },
  { valor: 'refrigerado', rotulo: 'Refrigerada', icone: '❄️' },
  { valor: 'tanque', rotulo: 'Tanque', icone: '🛢️' },
  { valor: 'container', rotulo: 'Container', icone: '🚢' },
]

export const TIPOS_DESPESA: Array<{ valor: TipoDespesa; rotulo: string; categoria: string }> = [
  { valor: 'abastecimento', rotulo: 'Abastecimento', categoria: 'Combustível' },
  { valor: 'pedagio', rotulo: 'Pedágio', categoria: 'Viagem' },
  { valor: 'hospedagem', rotulo: 'Hospedagem', categoria: 'Diárias' },
  { valor: 'refeicao', rotulo: 'Refeição', categoria: 'Diárias' },
  { valor: 'reparo', rotulo: 'Reparo', categoria: 'Manutenção' },
  { valor: 'lavagem', rotulo: 'Lavagem', categoria: 'Manutenção' },
  { valor: 'multa', rotulo: 'Multa de trânsito', categoria: 'Multas' },
  { valor: 'seguro', rotulo: 'Seguro', categoria: 'Fixos' },
  { valor: 'licenciamento', rotulo: 'IPVA / Licenciamento', categoria: 'Fixos' },
  { valor: 'outro', rotulo: 'Outro', categoria: 'Outros' },
]

export const TIPOS_MANUTENCAO: Array<{ valor: TipoManutencao; rotulo: string }> = [
  { valor: 'preventiva', rotulo: 'Preventiva' },
  { valor: 'corretiva', rotulo: 'Corretiva' },
  { valor: 'revisao', rotulo: 'Revisão programada' },
  { valor: 'oleo', rotulo: 'Troca de óleo' },
  { valor: 'pneus', rotulo: 'Pneus' },
  { valor: 'freios', rotulo: 'Freios' },
]

export const TIPOS_CONTRATO: TipoContrato[] = ['CLT', 'PJ', 'Terceirizado']

export const PERFIS_USUARIO: Record<TipoUsuario, { rotulo: string; descricao: string }> = {
  ADMIN: { rotulo: 'Administrador', descricao: 'Acesso total ao sistema' },
  GERENTE_FROTA: { rotulo: 'Gerente de Frota', descricao: 'Frota, motoristas e rotas' },
  GERENTE_FINANCEIRO: { rotulo: 'Gerente Financeiro', descricao: 'Despesas, combustível e relatórios' },
  MOTORISTA: { rotulo: 'Motorista', descricao: 'Apenas as próprias rotas e despesas' },
  VISUALIZADOR: { rotulo: 'Visualizador', descricao: 'Somente leitura' },
}

/**
 * Matriz de permissões por perfil, no formato `recurso:ação`.
 * O backend é a autoridade final; isto governa apenas o que a UI oferece.
 */
export const PERMISSOES_POR_PERFIL: Record<TipoUsuario, string[]> = {
  ADMIN: ['*:*'],
  GERENTE_FROTA: [
    'frota:*',
    'motoristas:*',
    'rotas:*',
    'rastreamento:ler',
    'manutencao:*',
    'dashboard:ler',
    'despesas:ler',
  ],
  GERENTE_FINANCEIRO: [
    'despesas:*',
    'faturamento:*',
    'relatorios:*',
    'dashboard:ler',
    'frota:ler',
    'motoristas:ler',
    'rotas:ler',
    'manutencao:ler',
    'rastreamento:ler',
  ],
  MOTORISTA: ['rotas:ler', 'rotas:atualizar_proprias', 'despesas:criar', 'rastreamento:ler'],
  VISUALIZADOR: [
    'frota:ler',
    'motoristas:ler',
    'rotas:ler',
    'despesas:ler',
    'dashboard:ler',
    'rastreamento:ler',
    'manutencao:ler',
    'relatorios:ler',
  ],
}

export const LIMITES = {
  /** Acima disto o alerta de velocidade dispara (% sobre a via) */
  excessoVelocidadePercentual: 20,
  /** km de desvio tolerados antes do alerta de rota */
  desvioRotaKm: 5,
  /** minutos sem sinal GPS até o veículo ser considerado offline */
  offlineMinutos: 60,
  /** minutos de parada não programada até virar aviso */
  paradaAnormalMinutos: 30,
  /** dias de antecedência do alerta de manutenção */
  manutencaoProximaDias: 7,
  /** dias de antecedência do alerta de CNH/documento */
  documentoVencendoDias: 30,
} as const

export const PAGINACAO_PADRAO = 10
export const OPCOES_POR_PAGINA = [10, 25, 50, 100]

/** Centro geográfico usado quando o mapa abre sem seleção (região Sudeste). */
export const CENTRO_MAPA_BR: [number, number] = [-20.5, -46.5]
