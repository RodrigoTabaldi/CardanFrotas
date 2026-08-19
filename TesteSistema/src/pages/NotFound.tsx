import { Link } from 'react-router-dom'
import { Compass, Home } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/layout/Logo'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo tamanho={44} />

      <div className="animate-slide-up">
        <p className="font-display text-[72px] font-bold leading-none tracking-tight text-[var(--color-primary)]">
          404
        </p>
        <h1 className="mt-2 font-display text-xl font-semibold">Rota não encontrada</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
          O endereço acessado não existe ou foi movido. Se você chegou aqui por um link do sistema,
          avise o suporte para corrigirmos.
        </p>
      </div>

      <div className="animate-slide-up flex gap-2" style={{ animationDelay: '120ms' }}>
        <Button variante="secondary" icone={<Compass />} asChild>
          <Link to="/operacional/rastreamento">Ver rastreamento</Link>
        </Button>
        <Button icone={<Home />} asChild>
          <Link to="/dashboard">Ir para o dashboard</Link>
        </Button>
      </div>
    </div>
  )
}
