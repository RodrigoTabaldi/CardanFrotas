/** Um único perfil: toda conta tem acesso completo ao sistema. */
export type TipoUsuario = 'ADMIN'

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

export interface RegistroPayload {
  nome: string
  email: string
  senha: string
  empresaNome: string
  /** Opcional no cadastro — pode ser preenchido depois em Configurações. */
  cnpj?: string
}
