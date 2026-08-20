import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/store/authStore'
import { authStorage } from '@/services/storage/authStorage'
import { PERMISSOES_POR_PERFIL } from '@/utils/constants'

describe('authStore — autenticação e RBAC', () => {
  beforeEach(() => {
    authStorage.limpar()
    useAuthStore.setState({ usuario: null, erro: null, carregando: false, inicializando: false })
  })

  it('autentica com credenciais válidas e persiste a sessão', async () => {
    await useAuthStore.getState().entrar({ email: 'admin@fleettrack.com.br', senha: 'demo1234' })

    const { usuario } = useAuthStore.getState()
    expect(usuario?.tipo).toBe('ADMIN')
    expect(authStorage.obterToken()).toBeTruthy()
    expect(authStorage.obterUsuario()?.email).toBe('admin@fleettrack.com.br')
  })

  it('rejeita senha incorreta sem revelar se o e-mail existe', async () => {
    await expect(
      useAuthStore.getState().entrar({ email: 'admin@fleettrack.com.br', senha: 'errada' }),
    ).rejects.toThrow()

    expect(useAuthStore.getState().usuario).toBeNull()
    expect(useAuthStore.getState().erro).toBe('E-mail ou senha incorretos.')
  })

  it('devolve a mesma mensagem para e-mail inexistente', async () => {
    await expect(
      useAuthStore.getState().entrar({ email: 'ninguem@fleettrack.com.br', senha: 'demo1234' }),
    ).rejects.toThrow()

    expect(useAuthStore.getState().erro).toBe('E-mail ou senha incorretos.')
  })

  it('limpa a sessão ao sair', async () => {
    await useAuthStore.getState().entrar({ email: 'admin@fleettrack.com.br', senha: 'demo1234' })
    await useAuthStore.getState().sair()

    expect(useAuthStore.getState().usuario).toBeNull()
    expect(authStorage.obterToken()).toBeNull()
  })

  it('ADMIN passa em qualquer permissão via curinga *:*', async () => {
    await useAuthStore.getState().entrar({ email: 'admin@fleettrack.com.br', senha: 'demo1234' })
    const { temPermissao } = useAuthStore.getState()

    expect(temPermissao('frota:criar')).toBe(true)
    expect(temPermissao('qualquer:coisa')).toBe(true)
  })

  it('gerente de frota tem curinga no próprio recurso, não nos outros', async () => {
    await useAuthStore.getState().entrar({ email: 'frota@fleettrack.com.br', senha: 'demo1234' })
    const { temPermissao } = useAuthStore.getState()

    expect(temPermissao('frota:criar')).toBe(true)
    expect(temPermissao('frota:remover')).toBe(true)
    expect(temPermissao('despesas:ler')).toBe(true)
    expect(temPermissao('despesas:criar')).toBe(false)
    expect(temPermissao('configuracao:ler')).toBe(false)
  })

  it('visualizador não recebe nenhuma permissão de escrita', async () => {
    await useAuthStore.getState().entrar({ email: 'visualizador@fleettrack.com.br', senha: 'demo1234' })
    const { temPermissao } = useAuthStore.getState()

    expect(temPermissao('rotas:ler')).toBe(true)
    expect(temPermissao('rotas:criar')).toBe(false)
    expect(temPermissao('frota:atualizar')).toBe(false)

    expect(PERMISSOES_POR_PERFIL.VISUALIZADOR.every((p) => p.endsWith(':ler'))).toBe(true)
  })

  it('nega qualquer permissão sem usuário autenticado', () => {
    expect(useAuthStore.getState().temPermissao('rotas:ler')).toBe(false)
    expect(useAuthStore.getState().temPerfil('ADMIN')).toBe(false)
  })
})
