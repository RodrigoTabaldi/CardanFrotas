import type { Usuario } from '@/types/auth.types'

const CHAVE_TOKEN = 'fleettrack.token'
const CHAVE_REFRESH = 'fleettrack.refresh'
const CHAVE_USUARIO = 'fleettrack.usuario'
const CHAVE_EXPIRA = 'fleettrack.expira'

/**
 * `sessionStorage` por padrão; `localStorage` só quando o usuário marca
 * "manter conectado". Um token de acesso persistido num computador
 * compartilhado de transportadora é um risco real, então a escolha é explícita.
 */
function armazenamento(persistente: boolean): Storage {
  return persistente ? localStorage : sessionStorage
}

function ambos(): Storage[] {
  return [localStorage, sessionStorage]
}

export const authStorage = {
  salvar(token: string, refreshToken: string, usuario: Usuario, expiresIn: number, persistente = false) {
    this.limpar()
    const store = armazenamento(persistente)
    store.setItem(CHAVE_TOKEN, token)
    store.setItem(CHAVE_REFRESH, refreshToken)
    store.setItem(CHAVE_USUARIO, JSON.stringify(usuario))
    store.setItem(CHAVE_EXPIRA, String(Date.now() + expiresIn * 1000))
  },

  obterToken(): string | null {
    for (const store of ambos()) {
      const token = store.getItem(CHAVE_TOKEN)
      if (token) return token
    }
    return null
  },

  obterRefreshToken(): string | null {
    for (const store of ambos()) {
      const token = store.getItem(CHAVE_REFRESH)
      if (token) return token
    }
    return null
  },

  obterUsuario(): Usuario | null {
    for (const store of ambos()) {
      const bruto = store.getItem(CHAVE_USUARIO)
      if (bruto) {
        try {
          return JSON.parse(bruto) as Usuario
        } catch {
          // Payload corrompido: descarta em vez de derrubar a aplicação
          store.removeItem(CHAVE_USUARIO)
        }
      }
    }
    return null
  },

  /** Considera expirado 30s antes do prazo, cobrindo o tempo do refresh. */
  expirado(): boolean {
    for (const store of ambos()) {
      const em = store.getItem(CHAVE_EXPIRA)
      if (em) return Date.now() > Number(em) - 30_000
    }
    return true
  },

  atualizarToken(token: string, expiresIn: number) {
    const store = localStorage.getItem(CHAVE_TOKEN) ? localStorage : sessionStorage
    store.setItem(CHAVE_TOKEN, token)
    store.setItem(CHAVE_EXPIRA, String(Date.now() + expiresIn * 1000))
  },

  limpar() {
    for (const store of ambos()) {
      store.removeItem(CHAVE_TOKEN)
      store.removeItem(CHAVE_REFRESH)
      store.removeItem(CHAVE_USUARIO)
      store.removeItem(CHAVE_EXPIRA)
    }
  },
}
