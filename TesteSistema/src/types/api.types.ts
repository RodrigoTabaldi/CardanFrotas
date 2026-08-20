export interface Paginado<T> {
  dados: T[]
  total: number
  pagina: number
  porPagina: number
  totalPaginas: number
}

export interface QueryParams {
  pagina?: number
  porPagina?: number
  busca?: string
  ordenarPor?: string
  ordem?: 'asc' | 'desc'
  [key: string]: unknown
}

export interface ApiErro {
  mensagem: string
  codigo: string
  status: number
  campos?: Record<string, string>
}

export interface KPI {
  chave: string
  rotulo: string
  valor: number
  /** Variação percentual contra o período anterior */
  variacao: number
  formato: 'moeda' | 'numero' | 'percentual' | 'distancia'
  meta?: number
}
