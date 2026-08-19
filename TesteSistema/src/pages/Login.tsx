import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, TrendingUp, Zap } from 'lucide-react'
import { cn } from '@/utils/cn'
import { loginSchema, type LoginFormData } from '@/utils/schemas'
import { useAuth } from '@/hooks/useAuth'
import { CONTAS_DEMO } from '@/services/api/auth.service'
import { PERFIS_USUARIO } from '@/utils/constants'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/layout/Logo'

const DESTAQUES = [
  { icone: TrendingUp, titulo: 'Rentabilidade por rota', texto: 'Receita, custo e margem calculados a cada CT-e emitido.' },
  { icone: Zap, titulo: 'GPS em tempo real', texto: 'Posição, velocidade e ETA da frota inteira num só mapa.' },
  { icone: ShieldCheck, titulo: 'Conformidade sem susto', texto: 'CNH, IPVA e manutenção alertam antes de vencer.' },
]

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { entrar, autenticado, carregando, erro, limparErro, inicializando } = useAuth()
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', senha: '', lembrar: false },
  })

  // Erro do servidor precisa sumir assim que o usuário volta a digitar
  useEffect(() => () => limparErro(), [limparErro])

  if (inicializando) return null
  if (autenticado) {
    const destino = (location.state as { de?: string } | null)?.de ?? '/dashboard'
    return <Navigate to={destino} replace />
  }

  async function aoEnviar(dados: LoginFormData) {
    try {
      await entrar(dados)
      const destino = (location.state as { de?: string } | null)?.de ?? '/dashboard'
      navigate(destino, { replace: true })
    } catch {
      // A mensagem já está no store e é exibida abaixo do formulário
    }
  }

  function preencherDemo(email: string) {
    setValue('email', email, { shouldValidate: true })
    setValue('senha', 'demo1234', { shouldValidate: true })
    limparErro()
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Painel de marca — some no mobile, onde o formulário é o que importa */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[var(--blue-950)] p-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(1000px 500px at 15% -10%, rgba(37,99,235,.45), transparent 60%), radial-gradient(700px 400px at 90% 100%, rgba(168,85,247,.22), transparent 60%)',
          }}
          aria-hidden="true"
        />

        <div className="relative">
          <Logo tamanho={40} pulsante />
        </div>

        <div className="relative max-w-lg">
          <h1 className="font-display text-[38px] font-bold leading-[1.1] tracking-tight">
            Sua frota em tempo real.
            <br />
            <span className="text-[var(--blue-400)]">Lucros visíveis.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/65">
            Gestão inteligente de frotas para transportadoras que precisam decidir agora — não no
            fechamento do mês.
          </p>

          <ul className="mt-9 space-y-5">
            {DESTAQUES.map(({ icone: Icone, titulo, texto }, i) => (
              <li
                key={titulo}
                className="animate-slide-up flex gap-3.5"
                style={{ animationDelay: `${120 + i * 90}ms` }}
              >
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 backdrop-blur">
                  <Icone className="size-[18px] text-[var(--blue-400)]" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{titulo}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-white/55">{texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/35">
          © {new Date().getFullYear()} FleetTrack Pro · Logistics Intelligence
        </p>
      </aside>

      {/* Formulário */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 lg:hidden">
            <Logo tamanho={40} pulsante />
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight">Entrar na plataforma</h2>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            Acesse com as credenciais da sua transportadora.
          </p>

          {params.get('sessao') === 'expirada' && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-lg bg-[var(--color-warning-subtle)] p-3 text-[13px] text-[var(--color-warning-fg)]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Sua sessão expirou por inatividade. Entre novamente para continuar.
            </div>
          )}

          <form onSubmit={handleSubmit(aoEnviar)} className="mt-7 space-y-4" noValidate>
            <Input
              {...register('email')}
              type="email"
              autoComplete="username"
              rotulo="E-mail corporativo"
              placeholder="voce@transportadora.com.br"
              icone={<Mail />}
              erro={errors.email?.message}
              required
              autoFocus
            />

            <Input
              {...register('senha')}
              type={mostrarSenha ? 'text' : 'password'}
              autoComplete="current-password"
              rotulo="Senha"
              placeholder="••••••••"
              icone={<Lock />}
              erro={errors.senha?.message}
              required
              sufixo={
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="pointer-events-auto rounded p-0.5 transition-colors hover:text-[var(--color-text)]"
                >
                  {mostrarSenha ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              }
            />

            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--color-text-secondary)]">
                <input
                  {...register('lembrar')}
                  type="checkbox"
                  className="size-4 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
                />
                Manter conectado
              </label>

              <Link
                to="/recuperar-senha"
                className="text-[13px] font-medium text-[var(--color-primary)] hover:underline"
              >
                Esqueci a senha
              </Link>
            </div>

            {erro && (
              <div
                role="alert"
                className="animate-shake flex items-start gap-2.5 rounded-lg bg-[var(--color-danger-subtle)] p-3 text-[13px] text-[var(--color-danger-fg)]"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {erro}
              </div>
            )}

            <Button
              type="submit"
              tamanho="lg"
              larguraTotal
              carregando={carregando}
              icone={<ArrowRight />}
              posicaoIcone="direita"
            >
              Entrar
            </Button>
          </form>

          {/* Atalhos de demonstração — presentes só no modo mock */}
          {import.meta.env.VITE_USE_MOCK_API !== 'false' && (
            <section className="mt-8 rounded-xl border border-dashed border-[var(--color-border-strong)] p-4">
              <h3 className="text-[12px] font-medium text-[var(--color-text-muted)]">
                Ambiente de demonstração
              </h3>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                Escolha um perfil para ver como as permissões mudam a interface. Senha:{' '}
                <code className="tabular rounded bg-[var(--color-surface-hover)] px-1 py-0.5">demo1234</code>
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {CONTAS_DEMO.map((conta) => (
                  <button
                    key={conta.email}
                    type="button"
                    onClick={() => preencherDemo(conta.email)}
                    className={cn(
                      'rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-[11px] font-medium',
                      'transition-colors hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-subtle)] hover:text-[var(--color-primary)]',
                    )}
                  >
                    {PERFIS_USUARIO[conta.tipo].rotulo}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
