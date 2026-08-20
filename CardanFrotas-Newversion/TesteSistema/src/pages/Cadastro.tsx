import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowRight, Building2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { cadastroSchema, type CadastroFormData } from '@/utils/schemas'
import { mascararCNPJ } from '@/utils/formatters'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/layout/Logo'

const CONFIANCA = [
  'Dados isolados por empresa, sem exceção',
  'Sessão encerra sozinha por inatividade',
  'Cada ação de conta fica registrada em auditoria',
]

export default function Cadastro() {
  const navigate = useNavigate()
  const { registrar, autenticado, carregando, erro, limparErro, inicializando } = useAuth()
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CadastroFormData>({
    resolver: zodResolver(cadastroSchema),
    defaultValues: { nome: '', empresaNome: '', cnpj: '', email: '', senha: '', confirmarSenha: '' },
  })

  const campoCnpj = register('cnpj')

  useEffect(() => () => limparErro(), [limparErro])

  if (inicializando) return null
  if (autenticado) return <Navigate to="/dashboard" replace />

  async function aoEnviar(dados: CadastroFormData) {
    try {
      await registrar(dados)
      navigate('/dashboard', { replace: true })
    } catch {
      // A mensagem já está no store e é exibida abaixo do formulário
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Painel de marca — mesma linguagem visual do login */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[var(--grafite-950)] p-10 text-[var(--osso-50)] lg:flex">
        <svg
          className="pointer-events-none absolute -right-40 -top-32 opacity-[0.07]"
          width="620"
          height="620"
          viewBox="0 0 88 88"
          aria-hidden="true"
        >
          <circle cx="44" cy="44" r="41" fill="none" stroke="var(--osso-50)" strokeWidth="2" />
          <rect x="38" y="8" width="12" height="72" rx="4" fill="var(--osso-50)" />
          <rect x="8" y="38" width="72" height="12" rx="4" fill="var(--osso-50)" />
        </svg>
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-64 opacity-80"
          style={{
            background: 'radial-gradient(900px 380px at 12% 120%, rgba(242,163,60,.16), transparent 65%)',
          }}
          aria-hidden="true"
        />

        <div className="relative">
          <Logo tamanho={40} pulsante />
        </div>

        <div className="relative max-w-lg">
          <h1 className="font-display text-[34px] text-[var(--osso-50)] font-bold leading-[1.15] tracking-tight">
            Uma conta.
            <br />
            <span className="text-[var(--ambar-400)]">Acesso completo à operação.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--osso-50)]/65">
            Cadastre a transportadora e comece a acompanhar frota, rotas e financeiro no mesmo lugar —
            sem perfis restritos para configurar depois.
          </p>

          <ul className="mt-9 space-y-3">
            {CONFIANCA.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[13px] text-[var(--osso-50)]/70">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--ambar-400)]" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-[var(--osso-50)]/35">
          © {new Date().getFullYear()} Cardan · Gestão de frotas
        </p>
      </aside>

      {/* Formulário */}
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <Logo tamanho={40} pulsante />
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight">Criar conta da transportadora</h2>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            Leva menos de um minuto. Você entra com acesso total assim que confirmar.
          </p>

          <form onSubmit={handleSubmit(aoEnviar)} className="mt-7 space-y-4" noValidate>
            <Input
              {...register('nome')}
              type="text"
              autoComplete="name"
              rotulo="Seu nome completo"
              placeholder="Maria Fernandes"
              icone={<User />}
              erro={errors.nome?.message}
              required
              autoFocus
            />

            <div className="grid grid-cols-[1.4fr_1fr] gap-3">
              <Input
                {...register('empresaNome')}
                type="text"
                autoComplete="organization"
                rotulo="Razão social"
                placeholder="Transportes Bandeirante Ltda"
                icone={<Building2 />}
                erro={errors.empresaNome?.message}
                required
              />
              <Input
                {...campoCnpj}
                type="text"
                inputMode="numeric"
                rotulo="CNPJ"
                placeholder="00.000.000/0000-00"
                erro={errors.cnpj?.message}
                textoAuxiliar="Opcional"
                maxLength={18}
                onChange={(e) => {
                  e.target.value = mascararCNPJ(e.target.value)
                  return campoCnpj.onChange(e)
                }}
              />
            </div>

            <Input
              {...register('email')}
              type="email"
              autoComplete="username"
              rotulo="E-mail corporativo"
              placeholder="voce@transportadora.com.br"
              icone={<Mail />}
              erro={errors.email?.message}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                {...register('senha')}
                type={mostrarSenha ? 'text' : 'password'}
                autoComplete="new-password"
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
              <Input
                {...register('confirmarSenha')}
                type={mostrarSenha ? 'text' : 'password'}
                autoComplete="new-password"
                rotulo="Confirmar senha"
                placeholder="••••••••"
                icone={<Lock />}
                erro={errors.confirmarSenha?.message}
                required
              />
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
              Criar conta
            </Button>
          </form>

          <p className="mt-6 text-center text-[13px] text-[var(--color-text-secondary)]">
            Já tem conta?{' '}
            <Link to="/login" className="font-medium text-[var(--color-primary)] hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
