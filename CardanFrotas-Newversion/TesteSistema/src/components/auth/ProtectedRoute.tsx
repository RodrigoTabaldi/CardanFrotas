import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ShieldOff } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { LoadingFallback } from '@/components/ui/Loading'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'

export interface ProtectedRouteProps {
  /** Permissão exigida no formato `recurso:ação`. Sem valor, basta estar logado. */
  permissao?: string
  children?: ReactNode
}

/**
 * Guarda de rota.
 *
 * Isto controla o que a interface oferece — não é segurança. Toda rota
 * protegida aqui também é verificada no servidor; esconder um botão nunca
 * substitui negar a requisição.
 */
export function ProtectedRoute({ permissao, children }: ProtectedRouteProps) {
  const { autenticado, inicializando, temPermissao } = useAuth()
  const location = useLocation()

  // Enquanto a sessão persistida não foi verificada, não decidimos nada —
  // redirecionar agora expulsaria um usuário legitimamente logado.
  if (inicializando) return <LoadingFallback mensagem="Verificando sessão…" />

  if (!autenticado) {
    return <Navigate to="/login" replace state={{ de: location.pathname }} />
  }

  if (permissao && !temPermissao(permissao)) {
    return (
      <EmptyState
        className="min-h-[60vh]"
        icone={<ShieldOff />}
        titulo="Acesso restrito"
        descricao="Seu perfil não tem permissão para esta área. Fale com o administrador da conta se precisar de acesso."
        acao={
          <Button variante="secondary" asChild>
            <a href="/dashboard">Voltar ao dashboard</a>
          </Button>
        }
      />
    )
  }

  return <>{children ?? <Outlet />}</>
}

export interface PermissionGateProps {
  permissao: string
  children: ReactNode
  /** Renderizado quando a permissão falta. Por padrão, nada. */
  alternativa?: ReactNode
}

/** Esconde elementos pontuais (botões de ação) conforme a permissão. */
export function PermissionGate({ permissao, children, alternativa = null }: PermissionGateProps) {
  const { temPermissao } = useAuth()
  return <>{temPermissao(permissao) ? children : alternativa}</>
}
