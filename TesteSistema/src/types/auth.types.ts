export type TipoUsuario =
  | 'ADMIN'
  | 'GERENTE_FROTA'
  | 'GERENTE_FINANCEIRO'
  | 'MOTORISTA'
  | 'VISUALIZADOR'

/**
 * Permissões no formato `recurso:ação`. `*` é curinga — `frota:*` cobre
 * qualquer ação sobre frota, e `*:*` (ADMIN) cobre tudo.
 */
export type Permissao = string

export interface Empresa {
  id: string
  nome: string
  cnpj: string
}

export interface Usuario {
  id: string
  email: string
  nome: string
  tipo: TipoUsuario
  ativo: boolean
  empresa: Empresa
  permissoes: Permissao[]
  avatarUrl?: string
  ultimoLogin?: string
  criadoEm: string
}

export interface AuthResponse {
  token: string
  refreshToken: string
  usuario: Usuario
  /** segundos */
  expiresIn: number
}

export interface LoginPayload {
  email: string
  senha: string
  lembrar?: boolean
}
