import type { AuthResponse, Empresa, LoginPayload, RegistroPayload, Usuario } from '@/types/auth.types'
import { PERMISSOES_POR_PERFIL } from '@/utils/constants'
import { somenteDigitos } from '@/utils/validators'
import { auditar } from '@/utils/logger'
import { authStorage } from '@/services/storage/authStorage'
import { USANDO_MOCK, post } from './apiClient'
import { atraso } from '@/services/mock/db'

/** Registro local de contas do modo demonstração — sobrevive a reloads. */
const CHAVE_CONTAS = 'cardan.contas'

interface ContaMock {
  id: string
  email: string
  senha: string
  nome: string
  empresa: Empresa
  criadoEm: string
}

function lerContas(): ContaMock[] {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CONTAS) ?? '[]') as ContaMock[]
  } catch {
    return []
  }
}

function salvarContas(contas: ContaMock[]) {
  localStorage.setItem(CHAVE_CONTAS, JSON.stringify(contas))
}

function usuarioDeConta(conta: ContaMock): Usuario {
  return {
    id: conta.id,
    email: conta.email,
    nome: conta.nome,
    tipo: 'ADMIN',
    ativo: true,
    empresa: conta.empresa,
    permissoes: PERMISSOES_POR_PERFIL.ADMIN,
    ultimoLogin: new Date().toISOString(),
    criadoEm: conta.criadoEm,
  }
}

function credenciaisInvalidas(): never {
  throw Object.assign(new Error('E-mail ou senha incorretos.'), {
    response: { status: 401, data: { mensagem: 'E-mail ou senha incorretos.', codigo: 'CREDENCIAIS_INVALIDAS' } },
    isAxiosError: true,
  })
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    if (USANDO_MOCK) {
      await atraso(600)
      const conta = lerContas().find(
        (c) => c.email.toLowerCase() === payload.email.trim().toLowerCase(),
      )

      // Mensagem única para e-mail inexistente e senha errada: revelar qual
      // dos dois falhou entrega uma lista de e-mails válidos a quem tenta.
      if (!conta || conta.senha !== payload.senha) credenciaisInvalidas()

      const resposta: AuthResponse = {
        token: `demo.${btoa(conta.email)}.${Date.now()}`,
        refreshToken: `demo-refresh.${btoa(conta.email)}`,
        usuario: usuarioDeConta(conta),
        expiresIn: 900,
      }

      authStorage.salvar(
        resposta.token,
        resposta.refreshToken,
        resposta.usuario,
        resposta.expiresIn,
        payload.lembrar,
      )
      auditar('login', { usuario: resposta.usuario.email })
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

  async registrar(payload: RegistroPayload): Promise<AuthResponse> {
    if (USANDO_MOCK) {
      await atraso(700)
      const contas = lerContas()
      const jaExiste = contas.some((c) => c.email.toLowerCase() === payload.email.trim().toLowerCase())

      if (jaExiste) {
        throw Object.assign(new Error('Já existe uma conta com este e-mail.'), {
          response: { status: 409, data: { mensagem: 'Já existe uma conta com este e-mail.', codigo: 'EMAIL_EM_USO' } },
          isAxiosError: true,
        })
      }

      const conta: ContaMock = {
        id: `usr-${Date.now()}`,
        email: payload.email.trim().toLowerCase(),
        senha: payload.senha,
        nome: payload.nome.trim(),
        empresa: {
          id: `emp-${Date.now()}`,
          nome: payload.empresaNome.trim(),
          cnpj: somenteDigitos(payload.cnpj ?? ''),
        },
        criadoEm: new Date().toISOString(),
      }

      salvarContas([...contas, conta])

      const resposta: AuthResponse = {
        token: `demo.${btoa(conta.email)}.${Date.now()}`,
        refreshToken: `demo-refresh.${btoa(conta.email)}`,
        usuario: usuarioDeConta(conta),
        expiresIn: 900,
      }

      authStorage.salvar(resposta.token, resposta.refreshToken, resposta.usuario, resposta.expiresIn, true)
      auditar('cadastro', { usuario: resposta.usuario.email })
      return resposta
    }

    const resposta = await post<AuthResponse>('/auth/registrar', payload)
    authStorage.salvar(resposta.token, resposta.refreshToken, resposta.usuario, resposta.expiresIn, true)
    auditar('cadastro', { usuario: resposta.usuario.email })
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
