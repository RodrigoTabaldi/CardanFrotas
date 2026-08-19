import { cn } from '@/utils/cn'

export interface LogoProps {
  variante?: 'completo' | 'icone'
  tamanho?: number
  /** Anel de pulso ao redor da marca — sinaliza rastreamento ativo. */
  pulsante?: boolean
  className?: string
}

/**
 * Marca do FleetTrack Pro.
 *
 * O símbolo combina três ideias: a silhueta do caminhão (o ativo), a linha
 * ascendente vazada na lateral do baú (o lucro) e — quando `pulsante` — o
 * anel de sinal ao redor (o rastreamento em tempo real). O SVG é inline, e
 * não um arquivo referenciado, para herdar a cor do texto e poder animar.
 */
export function Logo({ variante = 'completo', tamanho = 36, pulsante = false, className }: LogoProps) {
  const marca = (
    <span className="relative inline-flex shrink-0" style={{ width: tamanho, height: tamanho }}>
      {pulsante && (
        <span
          className="animate-pulse-ring absolute inset-0 rounded-[28%] bg-[var(--color-primary)]"
          aria-hidden="true"
        />
      )}

      <svg
        viewBox="0 0 64 64"
        width={tamanho}
        height={tamanho}
        className="relative"
        role="img"
        aria-label="FleetTrack Pro"
      >
        <defs>
          <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="55%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        <rect width="64" height="64" rx="16" fill="url(#logo-bg)" />

        <path
          fill="#ffffff"
          d="M10 19h25a2 2 0 0 1 2 2v6h5.6a4 4 0 0 1 3.16 1.54l3.4 4.36A4 4 0 0 1 50 35.36V39a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V21a2 2 0 0 1 2-2z"
        />

        <path
          fill="none"
          stroke="#0f172a"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M13 35.5 19.5 28 24.5 31.5 32 23"
        />
        <path
          fill="none"
          stroke="#0f172a"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M26.5 23H32v5.5"
        />

        <circle cx="18" cy="45" r="5" fill="#ffffff" />
        <circle cx="18" cy="45" r="1.9" fill="#1d4ed8" />
        <circle cx="43" cy="45" r="5" fill="#ffffff" />
        <circle cx="43" cy="45" r="1.9" fill="#1d4ed8" />
      </svg>
    </span>
  )

  if (variante === 'icone') return <span className={className}>{marca}</span>

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {marca}
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[15px] font-bold tracking-tight">
          FleetTrack<span className="text-[var(--color-primary)]"> Pro</span>
        </span>
        <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.14em] opacity-55">
          Logistics Intelligence
        </span>
      </span>
    </span>
  )
}
