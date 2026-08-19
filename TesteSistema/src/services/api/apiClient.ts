import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { authStorage } from '@/services/storage/authStorage'
import { logger } from '@/utils/logger'

export const USANDO_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
  // Necessário para o cookie de CSRF acompanhar as requisições mutantes
  withCredentials: true,
})

/* --------------------------------------------------------------------------
   Request — Bearer token e CSRF
   -------------------------------------------------------------------------- */
function lerCookie(nome: string): string | null {
  const achado = document.cookie
    .split('; ')
    .find((linha) => linha.startsWith(`${nome}=`))
  return achado ? decodeURIComponent(achado.split('=')[1]) : null
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = authStorage.obterToken()
  if (token) config.headers.Authorization = `Bearer ${token}`

  const metodo = config.method?.toUpperCase()
  if (metodo && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(metodo)) {
    const csrf = lerCookie('XSRF-TOKEN')
    if (csrf) config.headers['X-XSRF-TOKEN'] = csrf
  }

  return config
})

/* --------------------------------------------------------------------------
   Response — refresh transparente do token

   Só uma renovação acontece por vez. As requisições que falharem com 401
   enquanto ela está em curso entram numa fila e são reexecutadas depois,
   em vez de dispararem N refreshes concorrentes.
   -------------------------------------------------------------------------- */
type RequisicaoOriginal = AxiosRequestConfig & { _tentouRenovar?: boolean }

let renovando = false
let fila: Array<(token: string | null) => void> = []

function liberarFila(token: string | null) {
  fila.forEach((resolver) => resolver(token))
  fila = []
}

async function renovarToken(): Promise<string | null> {
  const refreshToken = authStorage.obterRefreshToken()
  if (!refreshToken) return null

  try {
    // Instância limpa: usar `apiClient` aqui reentraria neste mesmo interceptor
    const { data } = await axios.post(
      `${apiClient.defaults.baseURL}/auth/refresh`,
      { refreshToken },
      { withCredentials: true },
    )
    authStorage.atualizarToken(data.token, data.expiresIn)
    return data.token as string
  } catch (erro) {
    logger.warn('Falha ao renovar o token de acesso', erro)
    return null
  }
}

function encerrarSessao() {
  authStorage.limpar()
  // Recarrega em vez de navegar: garante que nenhum cache de query
  // do usuário anterior sobreviva.
  if (window.location.pathname !== '/login') {
    window.location.assign('/login?sessao=expirada')
  }
}

apiClient.interceptors.response.use(
  (resposta) => resposta,
  async (erro: AxiosError) => {
    const original = erro.config as RequisicaoOriginal | undefined

    if (erro.response?.status !== 401 || !original || original._tentouRenovar) {
      return Promise.reject(erro)
    }

    // O próprio endpoint de refresh falhando significa sessão perdida
    if (original.url?.includes('/auth/refresh')) {
      encerrarSessao()
      return Promise.reject(erro)
    }

    original._tentouRenovar = true

    if (renovando) {
      const token = await new Promise<string | null>((resolve) => fila.push(resolve))
      if (!token) return Promise.reject(erro)
      original.headers = { ...original.headers, Authorization: `Bearer ${token}` }
      return apiClient(original)
    }

    renovando = true
    const token = await renovarToken()
    renovando = false
    liberarFila(token)

    if (!token) {
      encerrarSessao()
      return Promise.reject(erro)
    }

    original.headers = { ...original.headers, Authorization: `Bearer ${token}` }
    return apiClient(original)
  },
)

/** Helpers tipados — evitam `response.data` espalhado por toda a camada de serviço. */
export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.get<T>(url, config)
  return data
}

export async function post<T>(url: string, corpo?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.post<T>(url, corpo, config)
  return data
}

export async function put<T>(url: string, corpo?: unknown): Promise<T> {
  const { data } = await apiClient.put<T>(url, corpo)
  return data
}

export async function patch<T>(url: string, corpo?: unknown): Promise<T> {
  const { data } = await apiClient.patch<T>(url, corpo)
  return data
}

export async function del<T>(url: string): Promise<T> {
  const { data } = await apiClient.delete<T>(url)
  return data
}
