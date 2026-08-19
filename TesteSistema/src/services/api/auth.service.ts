import type { AuthResponse, LoginPayload, TipoUsuario, Usuario } from '@/types/auth.types'
import { PERMISSOES_POR_PERFIL } from '@/utils/constants'
import { auditar } from '@/utils/logger'
import { authStorage } from '@/services/storage/authStorage'
import { USANDO_MOCK, post } from './apiClient'
import { atraso } from '@/services/mock/db'

/** Contas de demonstração — uma por perfil, para exercitar o RBAC na UI. */
export const CONTAS_DEMO: Array<{ email: string; senha: string; tipo: TipoUsuario; nome: string }> = [
  { email: 'admin@fleettrack.com.br', senha: 'demo1234', tipo: 'ADMIN', nome: 'Rodrigo Tabaldi' },
  { email: 'frota@fleettrack.com.br', senha: 'demo1234', tipo: 'GERENTE_FROTA', nome: 'Helena Braga' },
  { email: 'financeiro@fleettrack.com.br', senha: 'demo1234', tipo: 'GERENTE_FINANCEIRO', nome: 'Paulo Innocenti' },
  { email: 'motorista@fleettrack.com.br', senha: 'demo1234', tipo: 'MOTORISTA', nome: 'João Silva' },
  { email: 'visualizador@fleettrack.com.br', senha: 'demo1234', tipo: 'VISUALIZADOR', nome: 'Auditoria Externa' },
]

const EMPRESA_DEMO = {
  id: 'emp-001',
  nome: 'Transportes Bandeirante Ltda',
  cnpj: '12345678000195',
}

function usuarioDemo(conta: (typeof CONTAS_DEMO)[number]): Usuario {
  return {
    id: `usr-${conta.tipo.toLowerCase()}`,
    email: conta.email,
    nome: conta.nome,
    tipo: conta.tipo,
    ativo: true,
    empresa: EMPRESA_DEMO,
    permissoes: PERMISSOES_POR_PERFIL[conta.tipo],
    ultimoLogin: new Date().toISOString(),
    criadoEm: '2024-02-01T09:00:00.000Z',
  }
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    if (USANDO_MOCK) {
      await atraso(600)
      const conta = CONTAS_DEMO.find(
        (c) => c.email.toLowerCase() === payload.email.trim().toLowerCase(),
      )

      // Mensagem única para e-mail inexistente e senha errada: revelar qual
      // dos dois falhou entrega uma lista de e-mails válidos a quem tenta.
      if (!conta || conta.senha !== payload.senha) {
        throw Object.assign(new Error('E-mail ou senha incorretos.'), {
          response: { status: 401, data: { mensagem: 'E-mail ou senha incorretos.', codigo: 'CREDENCIAIS_INVALIDAS' } },
          isAxiosError: true,
        })
      }

      const resposta: AuthResponse = {
        token: `demo.${btoa(conta.email)}.${Date.now()}`,
        refreshToken: `demo-refresh.${btoa(conta.email)}`,
        usuario: usuarioDemo(conta),
        expiresIn: 900,
      }

      authStorage.salvar(
        resposta.token,
        resposta.refreshToken,
        resposta.usuario,
        resposta.expiresIn,
        payload.lembrar,
      )
      auditar('login', { usuario: resposta.usuario.email, perfil: resposta.usuario.tipo })
      return resposta
    }

    const resposta = await post<AuthResponse>('/auth/login', payload)
    authStorage.salvar(
      resposta.token,
      resposta.refreshToken,
      resposta.usuario,
      resposta.expiresIn,
      payload.lembrar,
    )
    auditar('login', { usuario: resposta.usuario.email })
    return resposta
  },

  async logout(): Promise<void> {
    const usuario = authStorage.obterUsuario()
    try {
      if (!USANDO_MOCK) await post('/auth/logout')
    } finally {
      // A sessão local morre mesmo se a chamada ao servidor falhar
      authStorage.limpar()
      auditar('logout', { usuario: usuario?.email ?? 'desconhecido' })
    }
  },

  async recuperarSessao(): Promise<Usuario | null> {
    const usuario = authStorage.obterUsuario()
    if (!usuario) return null

    if (authStorage.expirado()) {
      if (USANDO_MOCK) {
        // Sem backend não há como renovar: mantém a sessão viva na demo
        authStorage.atualizarToken(authStorage.obterToken() ?? 'demo', 900)
        return usuario
      }
      authStorage.limpar()
      return null
    }

    return usuario
  },
}
