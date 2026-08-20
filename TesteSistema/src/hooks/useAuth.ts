import { useAuthStore } from '@/store/authStore'

/** Fachada do store de autenticação — o que os componentes devem consumir. */
export function useAuth() {
  const usuario = useAuthStore((s) => s.usuario)
  const carregando = useAuthStore((s) => s.carregando)
  const inicializando = useAuthStore((s) => s.inicializando)
  const erro = useAuthStore((s) => s.erro)
  const entrar = useAuthStore((s) => s.entrar)
  const registrar = useAuthStore((s) => s.registrar)
  const sair = useAuthStore((s) => s.sair)
  const limparErro = useAuthStore((s) => s.limparErro)
  const temPermissao = useAuthStore((s) => s.temPermissao)
  const temPerfil = useAuthStore((s) => s.temPerfil)

  return {
    usuario,
    autenticado: Boolean(usuario),
    carregando,
    inicializando,
    erro,
    entrar,
    registrar,
    sair,
    limparErro,
    temPermissao,
    temPerfil,
  }
}
