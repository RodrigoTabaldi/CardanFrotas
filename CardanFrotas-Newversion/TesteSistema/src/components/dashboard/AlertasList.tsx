import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BellOff,
  CircleAlert,
  Clock,
  FileWarning,
  Fuel,
  Gauge,
  Info,
  MapPinOff,
  ShieldAlert,
  Truck,
  Wrench,
} from 'lucide-react'
import type { Alerta, CategoriaAlerta, SeveridadeAlerta } from '@/types'
import { cn } from '@/utils/cn'
import { formatarTempoRelativo } from '@/utils/formatters'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Loading'

const ICONES: Record<CategoriaAlerta, typeof AlertTriangle> = {
  veiculo_offline: MapPinOff,
  roubo_suspeito: ShieldAlert,
  acidente: CircleAlert,
  documentacao_vencida: FileWarning,
  manutencao_vencida: Wrench,
  velocidade_excessiva: Gauge,
  desvio_rota: AlertTriangle,
  consumo_anormal: Fuel,
  parada_nao_programada: Clock,
  manutencao_proxima: Wrench,
  rota_entregue: Truck,
  abastecimento_registrado: Fuel,
  rota_iniciada: Truck,
}

/**
 * O ícone carrega a categoria e a cor carrega a severidade — mas ele fica
 * solto sobre o fundo, sem o ladrilho arredondado tingido. Aquele quadradinho
 * colorido ao lado de cada linha é decoração repetida: some com ele e a
 * lista vira o que deveria ser, uma sequência de ocorrências legíveis.
 */
const ESTILOS: Record<SeveridadeAlerta, { texto: string; rotulo: string }> = {
  critico: { texto: 'text-[var(--color-danger)]', rotulo: 'Crítico' },
  aviso: { texto: 'text-[var(--color-warning)]', rotulo: 'Aviso' },
  info: { texto: 'text-[var(--color-text-muted)]', rotulo: 'Informativo' },
}

export interface AlertasListProps {
  alertas: Alerta[]
  carregando?: boolean
  limite?: number
  /** Mostra apenas críticos e avisos — modo do dashboard executivo. */
  somenteAcionaveis?: boolean
}

export function AlertasList({
  alertas,
  carregando = false,
  limite = 6,
  somenteAcionaveis = false,
}: AlertasListProps) {
  if (carregando) {
    return (
      <ul className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <li className="flex gap-3 py-2.5" key={i}>
            <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-3/5" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  const filtrados = (somenteAcionaveis ? alertas.filter((a) => a.severidade !== 'info') : alertas).slice(
    0,
    limite,
  )

  if (filtrados.length === 0) {
    return (
      <EmptyState
        icone={<BellOff />}
        titulo="Nenhum alerta ativo"
        descricao="A frota está operando dentro dos parâmetros configurados."
        className="py-10"
      />
    )
  }

  return (
    <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
      {filtrados.map((alerta) => {
        const Icone = ICONES[alerta.categoria] ?? Info
        const estilo = ESTILOS[alerta.severidade]

        const conteudo = (
          <>
            <Icone className={cn('mt-0.5 size-4 shrink-0', estilo.texto)} aria-hidden="true" />

            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-[13px] font-medium">{alerta.titulo}</span>
                {!alerta.lido && (
                  <span
                    className="size-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
                    aria-label="Não lido"
                  />
                )}
              </span>
              <span className="mt-0.5 line-clamp-1 block text-xs text-[var(--color-text-secondary)]">
                {alerta.descricao}
              </span>
            </span>

            <span className="shrink-0 self-start text-[11px] text-[var(--color-text-muted)]">
              {formatarTempoRelativo(alerta.timestamp)}
            </span>
          </>
        )

        const classes = cn(
          'flex items-start gap-3 py-2.5 transition-colors duration-150',
          alerta.href && '-mx-2 px-2 hover:bg-[var(--color-surface-hover)]',
        )

        return (
          <li key={alerta.id}>
            {/* A severidade é dita em texto para leitores de tela, já que na
                interface visual ela chega por cor e ícone */}
            <span className="sr-only">{estilo.rotulo}: </span>
            {alerta.href ? (
              <Link to={alerta.href} className={classes}>
                {conteudo}
              </Link>
            ) : (
              <div className={classes}>{conteudo}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
