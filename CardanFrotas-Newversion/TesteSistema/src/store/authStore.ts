import { create } from 'zustand'
import type { LoginPayload, RegistroPayload, TipoUsuario, Usuario } from '@/types/auth.types'
import { authService } from '@/services/api/auth.service'
import { authStorage } from '@/services/storage/authStorage'
import { normalizarErro } from '@/utils/errorHandler'

interface AuthState {
  usuario: Usuario | null
  carregando: boolean
  /** true até a sessão persistida ter sido verificada — evita flash do /login */
  inicializando: boolean
  erro: string | null

  entrar: (payload: LoginPayload) => Promise<void>
  registrar: (payload: RegistroPayload) => Promise<void>
  sair: () => Promise<void>
  inicializar: () => Promise<void>
  limparErro: () => void

  temPermissao: (permissao: string) => boolean
  temPerfil: (...perfis: TipoUsuario[]) => boolean
}

/**
 * Confere uma permissão contra a lista do usuário, respeitando curingas.
 * `*:*` libera tudo, `frota:*` libera qualquer ação sobre frota.
 * Esta é a fonte de verdade da UI — o backend valida de novo, sempre.
 */
function permitido(permissoes: string[], desejada: string): boolean {
  if (permissoes.includes('*:*')) return true
  if (permissoes.includes(desejada)) return true

  const [recurso] = desejada.split(':')
  return permissoes.includes(`${recurso}:*`)
}

export const useAuthStore = create<AuthState>((set, get) => ({
  usuario: null,
  carregando: false,
  inicializando: true,
  erro: null,

  async inicializar() {
    try {
      const usuario = await authService.recuperarSessao()
      set({ usuario, inicializando: false })
    } catch {
      set({ usuario: null, inicializando: false })
    }
  },

  async entrar(payload) {
    set({ carregando: true, erro: null })
    try {
      const { usuario } = await authService.login(payload)
      set({ usuario, carregando: false })
    } catch (erro) {
      const normalizado = normalizarErro(erro)
      set({ carregando: false, erro: normalizado.mensagem })
      throw erro
    }
  },

  async registrar(payload) {
    set({ carregando: true, erro: null })
    try {
      const { usuario } = await authService.registrar(payload)
      set({ usuario, carregando: false })
    } catch (erro) {
      const normalizado = normalizarErro(erro)
      set({ carregando: false, erro: normalizado.mensagem })
      throw erro
    }
  },

  async sair() {
    await authService.logout()
    set({ usuario: null, erro: null })
  },

  limparErro: () => set({ erro: null }),

  temPermissao(permissao) {
    const { usuario } = get()
    if (!usuario) return false
    return permitido(usuario.permissoes, permissao)
  },

  temPerfil(...perfis) {
    const { usuario } = get()
    return usuario ? perfis.includes(usuario.tipo) : false
  },
}))

/** Restaura a sessão antes do primeiro render, sem esperar por um efeito. */
if (authStorage.obterUsuario()) {
  void useAuthStore.getState().inicializar()
} else {
  useAuthStore.setState({ inicializando: false })
}
