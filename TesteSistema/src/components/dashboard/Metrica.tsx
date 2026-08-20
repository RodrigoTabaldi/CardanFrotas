import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/utils/cn'
import {
  formatarMoedaCompacta,
  formatarNumero,
  formatarPercentual,
  formatarVariacao,
} from '@/utils/formatters'
import { Tooltip } from '@/components/ui/Tooltip'

export type FormatoMetrica = 'moeda' | 'numero' | 'percentual' | 'distancia' | 'texto'

/**
 * Faixa de indicadores.
 *
 * Substitui a grade de cards iguais por uma única faixa dividida por fios —
 * é assim que um quadro de despacho apresenta números: juntos, comparáveis,
 * sem cada um morando na própria caixa. Cards aqui só acrescentariam borda
 * e sombra a uma relação que a proximidade já expressa.
 */
export function MetricaBanda({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      aria-label="Indicadores do período"
      className={cn(
        'grid grid-cols-2 gap-px overflow-hidden bg-[var(--color-border)]',
        'border-y border-[var(--color-border)] lg:grid-cols-4',
        className,
      )}
    >
      {children}
    </section>
  )
}

export interface MetricaProps {
  rotulo: string
  valor: number | string
  formato?: FormatoMetrica
  variacao?: number
  /** Para métricas onde cair é bom (despesa, custo por km). */
  variacaoInvertida?: boolean
  /** Métrica principal da faixa — recebe o degrau de tamanho. */
  destaque?: boolean
  nota?: string
  rodape?: ReactNode
  ajuda?: string
}

function formatar(valor: number | string, formato: FormatoMetrica): string {
  if (typeof valor === 'string') return valor
  if (formato === 'moeda') return formatarMoedaCompacta(valor)
  if (formato === 'percentual') return formatarPercentual(valor, 0)
  if (formato === 'distancia') return `${formatarNumero(valor)} km`
  return formatarNumero(valor)
}

export function Metrica({
  rotulo,
  valor,
  formato = 'numero',
  variacao,
  variacaoInvertida = false,
  destaque = false,
  nota,
  rodape,
  ajuda,
}: MetricaProps) {
  // Um pulso curto de opacidade quando o valor muda ao vivo. Escala mexeria
  // na altura da linha e empurraria os vizinhos.
  const [mudou, setMudou] = useState(false)
  const anterior = useRef(valor)

  useEffect(() => {
    if (anterior.current === valor) return
    anterior.current = valor
    setMudou(true)
    const t = setTimeout(() => setMudou(false), 700)
    return () => clearTimeout(t)
  }, [valor])

  const temVariacao = variacao !== undefined && Number.isFinite(variacao)
  const subiu = temVariacao && variacao > 0.05
  const desceu = temVariacao && variacao < -0.05
  const bom = variacaoInvertida ? desceu : subiu
  const ruim = variacaoInvertida ? subiu : desceu

  const corpo = (
    <div
      className={cn(
        'bg-[var(--color-bg)] px-4 py-4 lg:px-5 lg:py-5',
        'transition-colors duration-200',
        mudou && 'animate-flash',
      )}
    >
      <p
        className={cn(
          'tabular font-display font-semibold leading-none',
          destaque ? 'text-[30px] lg:text-[38px]' : 'text-[24px] lg:text-[28px]',
        )}
        style={{ letterSpacing: '-0.035em' }}
      >
        {formatar(valor, formato)}
      </p>

      {/* Rótulo depois do valor, em caixa de frase. O número é a informação;
          o rótulo apenas o nomeia. */}
      <p className="mt-2 text-[13px] font-medium text-[var(--color-text-secondary)]">
        {rotulo}
        {temVariacao && (
          <span
            className={cn(
              'tabular ml-2 font-medium',
              bom && 'text-[var(--color-success-fg)]',
              ruim && 'text-[var(--color-danger-fg)]',
              !bom && !ruim && 'text-[var(--color-text-muted)]',
            )}
          >
            <span aria-hidden="true">{subiu ? '↑' : desceu ? '↓' : '→'}</span>{' '}
            {formatarVariacao(variacao)}
          </span>
        )}
      </p>

      {nota && <p className="mt-1 text-xs text-[var(--color-text-muted)]">{nota}</p>}
      {rodape && <div className="mt-3">{rodape}</div>}
    </div>
  )

  return ajuda ? (
    <Tooltip conteudo={ajuda} lado="bottom">
      {corpo}
    </Tooltip>
  ) : (
    corpo
  )
}
