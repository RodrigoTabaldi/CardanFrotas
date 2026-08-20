import { useEffect, useState, type CSSProperties } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { loginSchema, type LoginFormData } from '@/utils/schemas'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/layout/Logo'

/**
 * Entrada da plataforma.
 *
 * A tela é a própria junta cardan em corte: o anel da peça fica centrado na
 * emenda entre as duas metades e cada lado desenha a sua parte dele, de modo
 * que o círculo atravessa a divisão inteiro. O braço horizontal da cruzeta é o
 * fio que corta as duas metades na altura do centro; o braço vertical é a
 * própria emenda. É a metáfora da marca levada à estrutura da página — a peça
 * que transmite giro entre eixos desalinhados — em vez de um símbolo pousado
 * num canto.
 *
 * O lado grafite é a oficina; o lado osso é o documento. Por isso o formulário
 * não mora num cartão flutuante: ele é um romaneio, com campos regrados,
 * rótulos em monoespaçada e âmbar só onde há ação.
 */

const DESTAQUES = [
  { n: '01', titulo: 'Rentabilidade por rota', texto: 'Receita, custo e margem calculados a cada CT-e emitido.' },
  { n: '02', titulo: 'GPS em tempo real', texto: 'Posição, velocidade e ETA da frota inteira num só mapa.' },
  { n: '03', titulo: 'Conformidade sem susto', texto: 'CNH, IPVA e manutenção alertam antes de vencer.' },
]

/* Malha de oficina: grade em CSS, apagada nas bordas por máscara. */
const MALHA: CSSProperties = {
  backgroundImage:
    'linear-gradient(to right, rgba(250,250,247,.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,250,247,.05) 1px, transparent 1px)',
  backgroundSize: '56px 56px',
  maskImage: 'radial-gradient(115% 85% at 30% 20%, #000 30%, transparent 74%)',
  WebkitMaskImage: 'radial-gradient(115% 85% at 30% 20%, #000 30%, transparent 74%)',
}

/**
 * Metade do anel da junta. As duas metades usam o mesmo raio e ficam centradas
 * na emenda — uma puxada para fora à direita, outra à esquerda —, então o
 * `overflow-hidden` de cada painel corta exatamente no meio e o desenho se
 * completa por cima da divisão.
 */
function MeiaJunta({ lado, cor }: { lado: 'esquerda' | 'direita'; cor: string }) {
  return (
    <svg
      className={
        lado === 'direita'
          ? 'pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2'
          : 'pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2'
      }
      width="760"
      height="760"
      viewBox="0 0 760 760"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="380" cy="380" r="339" stroke={cor} strokeWidth="1" />
      <circle cx="380" cy="380" r="47" stroke={cor} strokeWidth="1" />
      {/* Marcas de quadrante: onde a cruzeta atravessa o anel */}
      <path d="M380 24v34M380 702v34" stroke={cor} strokeWidth="1" />
      <path d={lado === 'direita' ? 'M24 380h34' : 'M702 380h34'} stroke={cor} strokeWidth="1" />
    </svg>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { entrar, autenticado, carregando, erro, limparErro, inicializando } = useAuth()
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const {
    register,
    handleSubmit,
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

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* METADE GRAFITE — a oficina */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[var(--grafite-950)] p-10 text-[var(--osso-50)] lg:flex xl:p-14">
        <div className="pointer-events-none absolute inset-0" style={MALHA} aria-hidden="true" />

        <MeiaJunta lado="direita" cor="rgba(250,250,247,0.14)" />

        {/* Braço horizontal da cruzeta */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px"
          style={{
            background:
              'linear-gradient(to right, transparent, rgba(250,250,247,.14) 22%, rgba(250,250,247,.14))',
          }}
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-72"
          style={{ background: 'radial-gradient(880px 420px at 8% 130%, rgba(242,163,60,.18), transparent 64%)' }}
          aria-hidden="true"
        />

        <div className="relative">
          <Logo tamanho={40} pulsante />
        </div>

        <div className="relative max-w-xl">
          <h1 className="font-display text-[40px] font-bold leading-[1.06] tracking-tight text-[var(--osso-50)] xl:text-[46px]">
            Sua frota em tempo real.
            <br />
            <span className="text-[var(--ambar-400)]">Lucros visíveis.</span>
          </h1>

          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--osso-50)]/60">
            Gestão inteligente de frotas para transportadoras que precisam decidir agora — não no
            fechamento do mês.
          </p>

          {/* Lista-especificação: numeração monoespaçada e fio entre linhas, como
              um romaneio. Sem ícone dentro de quadradinho arredondado. */}
          <ul className="mt-10 max-w-lg border-t border-[var(--osso-50)]/10">
            {DESTAQUES.map(({ n, titulo, texto }, i) => (
              <li
                key={n}
                className="animate-slide-up flex gap-6 border-b border-[var(--osso-50)]/10 py-4"
                style={{ animationDelay: `${140 + i * 90}ms` }}
              >
                <span className="font-mono text-[11px] leading-5 tracking-[0.1em] text-[var(--ambar-400)]">
                  {n}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{titulo}</span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-[var(--osso-50)]/55">
                    {texto}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between gap-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--osso-50)]/30">
          <span>Cardan · Gestão de frotas</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </aside>

      {/* METADE OSSO — o documento */}
      <main className="relative flex items-center justify-center overflow-hidden bg-[var(--color-bg)] px-6 py-12 sm:px-12">
        <div className="hidden lg:block">
          <MeiaJunta lado="esquerda" cor="color-mix(in srgb, var(--color-text) 10%, transparent)" />
        </div>
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 hidden h-px lg:block"
          style={{
            background:
              'linear-gradient(to right, color-mix(in srgb, var(--color-text) 10%, transparent), transparent 78%)',
          }}
          aria-hidden="true"
        />

        <div className="animate-fade-in relative w-full max-w-[384px]">
          <div className="mb-9 flex justify-center lg:hidden">
            <Logo tamanho={40} pulsante />
          </div>

          {/* Cabeçalho de documento */}
          <div className="flex items-baseline justify-between border-b border-[var(--color-border)] pb-3 font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
            <span>Acesso à plataforma</span>
            <span aria-hidden="true">CDN—01</span>
          </div>

          <h2 className="mt-7 font-display text-[30px] font-bold leading-[1.1] tracking-tight">Entrar</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            Use as credenciais da sua transportadora.
          </p>

          {params.get('sessao') === 'expirada' && (
            <div
              role="status"
              className="animate-fade-in mt-6 border-l-2 border-[var(--color-warning)] bg-[var(--color-warning-subtle)] px-3.5 py-3 text-[13px] leading-relaxed text-[var(--color-warning-fg)]"
            >
              Sua sessão expirou por inatividade. Entre novamente para continuar.
            </div>
          )}

          <form onSubmit={handleSubmit(aoEnviar)} className="mt-8" noValidate>
            {/* Campos regrados: só o fio de baixo, como um formulário impresso.
                O rótulo vira monoespaçada por variante, sem tocar no componente. */}
            <div className="space-y-6 [&_label]:font-mono [&_label]:text-[10.5px] [&_label]:uppercase [&_label]:tracking-[0.16em]">
              <Input
                {...register('email')}
                type="email"
                autoComplete="username"
                tamanho="lg"
                rotulo="E-mail corporativo"
                placeholder="voce@transportadora.com.br"
                erro={errors.email?.message}
                required
                autoFocus
                className="rounded-none border-0 border-b bg-transparent pl-0 text-[15px] focus:shadow-none"
              />

              <Input
                {...register('senha')}
                type={mostrarSenha ? 'text' : 'password'}
                autoComplete="current-password"
                tamanho="lg"
                rotulo="Senha"
                placeholder="••••••••"
                erro={errors.senha?.message}
                required
                className="rounded-none border-0 border-b bg-transparent pl-0 text-[15px] focus:shadow-none"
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
            </div>

            <div className="mt-6 flex items-center justify-between">
              <label className="flex cursor-pointer select-none items-center gap-2 text-[13px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]">
                <input
                  {...register('lembrar')}
                  type="checkbox"
                  className="size-4 rounded-none border-[var(--color-border-strong)] accent-[var(--color-primary)]"
                />
                Manter conectado
              </label>

              <Link
                to="/recuperar-senha"
                className="text-[13px] font-medium text-[var(--color-primary-ink)] hover:underline"
              >
                Esqueci a senha
              </Link>
            </div>

            {erro && (
              <div
                role="alert"
                className="animate-shake mt-6 flex items-start gap-2.5 border-l-2 border-[var(--color-danger)] bg-[var(--color-danger-subtle)] px-3.5 py-3 text-[13px] leading-relaxed text-[var(--color-danger-fg)]"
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
              className="mt-8 rounded-md"
            >
              Entrar
            </Button>
          </form>

          <div className="mt-9 flex items-baseline justify-between gap-4 border-t border-[var(--color-border)] pt-4 text-[13px] text-[var(--color-text-secondary)]">
            <span>Ainda não tem conta?</span>
            <Link to="/cadastro" className="font-medium text-[var(--color-primary-ink)] hover:underline">
              Cadastrar transportadora
            </Link>
          </div>

          {/* 15 min é o tempo real de vida do token — mono porque é medida. */}
          <p className="mt-5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
            Sessão expira após 15 min de inatividade
          </p>
        </div>
      </main>
    </div>
  )
}
