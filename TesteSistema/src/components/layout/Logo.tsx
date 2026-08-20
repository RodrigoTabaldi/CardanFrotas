import { useId } from 'react'
import { cn } from '@/utils/cn'

export interface LogoProps {
  variante?: 'completo' | 'icone'
  tamanho?: number
  /** Anel de pulso ao redor da marca — sinaliza rastreamento ativo. */
  pulsante?: boolean
  /** Mostra a assinatura "Gestão de frotas" sob o logotipo. */
  assinatura?: boolean
  className?: string
}

/**
 * Marca da Cardan.
 *
 * O símbolo é a junta cardan vista de frente: a cruzeta dentro do anel. É a
 * peça que transmite o giro do motor até a roda mesmo quando os eixos estão
 * desalinhados — que é exatamente o que o produto faz com a decisão do gestor
 * até a ponta da operação.
 *
 * Duas regras de desenho que o SVG obedece:
 *   · a cruzeta vaza o anel nos quatro braços — a junta é uma peça só, não um
 *     ícone posto dentro de um círculo;
 *   · o cubo central é furo de verdade, aberto por máscara, e não um círculo
 *     pintado da cor do fundo. É isso que deixa a marca pousar sobre grafite,
 *     osso ou foto sem precisar de uma variante para cada caso — e é o furo
 *     que faz a peça parecer mecânica em vez de um sinal de adição.
 *
 * O SVG é inline, e não um arquivo referenciado, para herdar os tokens de cor
 * e poder animar.
 */
export function Logo({
  variante = 'completo',
  tamanho = 36,
  pulsante = false,
  assinatura = true,
  className,
}: LogoProps) {
  // Duas marcas na mesma página não podem disputar o mesmo id de máscara.
  const idMascara = `cardan-furo-${useId().replace(/:/g, '')}`

  const marca = (
    <span className="relative inline-flex shrink-0" style={{ width: tamanho, height: tamanho }}>
      {pulsante && (
        <span
          className="animate-pulse-ring absolute inset-0 rounded-full bg-[var(--color-brand)] opacity-40"
          aria-hidden="true"
        />
      )}

      <svg
        viewBox="0 0 88 88"
        width={tamanho}
        height={tamanho}
        className="relative"
        role="img"
        aria-label="Cardan"
      >
        <defs>
          <mask id={idMascara}>
            <rect width="88" height="88" fill="#fff" />
            <circle cx="44" cy="44" r="9" fill="#000" />
          </mask>
        </defs>

        <g mask={`url(#${idMascara})`} fill="var(--color-brand)">
          {/* Anel externo — o corpo da junta */}
          <circle cx="44" cy="44" r="41" fill="none" stroke="var(--color-brand)" strokeWidth="3" />
          {/* Cruzeta — os dois eixos, vazando o anel */}
          <rect x="38" y="8" width="12" height="72" rx="4" />
          <rect x="8" y="38" width="72" height="12" rx="4" />
        </g>
      </svg>
    </span>
  )

  if (variante === 'icone') return <span className={className}>{marca}</span>

  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      {marca}
      <span className="flex min-w-0 flex-col leading-none">
        {/* O logotipo vive do espacejamento largo: é o que dá à palavra o ar
            de placa de sinalização em vez de nome de startup. */}
        <span className="font-display text-[17px] font-medium tracking-[0.18em]">CARDAN</span>
        {assinatura && (
          <span className="mt-[7px] text-[8.5px] font-medium uppercase tracking-[0.26em] opacity-60">
            Gestão de frotas
          </span>
        )}
      </span>
    </span>
  )
}
