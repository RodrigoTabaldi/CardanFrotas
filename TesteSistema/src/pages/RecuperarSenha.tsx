import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, MailCheck } from 'lucide-react'
import { validarEmail } from '@/utils/validators'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Logo } from '@/components/layout/Logo'

export default function RecuperarSenha() {
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault()

    if (!validarEmail(email)) {
      setErro('Informe um e-mail válido')
      return
    }

    setErro(null)
    setEnviando(true)
    // `POST /auth/recuperar-senha` — o backend responde 202 sem revelar se o
    // e-mail existe, para não expor a base de usuários.
    await new Promise((r) => setTimeout(r, 700))
    setEnviando(false)
    setEnviado(true)
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-[400px]">
        <Logo tamanho={40} />

        {enviado ? (
          <div className="animate-scale-in mt-8 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[var(--color-success-subtle)] text-[var(--color-success-fg)]">
              <MailCheck className="size-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-xl font-semibold">Verifique seu e-mail</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              Se houver uma conta associada a <strong>{email}</strong>, enviamos um link para redefinir
              a senha. O link expira em 30 minutos.
            </p>
            <Button variante="secondary" larguraTotal className="mt-6" icone={<ArrowLeft />} asChild>
              <Link to="/login">Voltar ao login</Link>
            </Button>
          </div>
        ) : (
          <>
            <h1 className="mt-8 font-display text-2xl font-bold tracking-tight">Recuperar senha</h1>
            <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
              Informe o e-mail cadastrado e enviaremos um link para você criar uma nova senha.
            </p>

            <form onSubmit={enviar} className="mt-7 space-y-4" noValidate>
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setErro(null)
                }}
                rotulo="E-mail corporativo"
                placeholder="voce@transportadora.com.br"
                icone={<Mail />}
                erro={erro ?? undefined}
                autoFocus
                required
              />

              <Button type="submit" tamanho="lg" larguraTotal carregando={enviando}>
                Enviar link de recuperação
              </Button>

              <Button variante="ghost" larguraTotal icone={<ArrowLeft />} asChild>
                <Link to="/login">Voltar ao login</Link>
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
