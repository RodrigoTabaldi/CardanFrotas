import { AlertTriangle, ArrowRight, Package, Truck, User } from 'lucide-react'
import type { Rota } from '@/types'
import { cn } from '@/utils/cn'
import { STATUS_ROTA } from '@/utils/constants'
import { calcularProgresso } from '@/utils/calculations'
import {
  formatarDataHora,
  formatarDistancia,
  formatarHora,
  formatarMoeda,
  formatarPeso,
} from '@/utils/formatters'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/Loading'

export interface RotaCardProps {
  rota: Rota
  compacto?: boolean
  aoAbrir?: (rota: Rota) => void
  aoRastrear?: (rota: Rota) => void
  aoRegistrarOcorrencia?: (rota: Rota) => void
  className?: string
  draggable?: boolean
  onDragStart?: (e: React.DragEvent) => void
}

export function RotaCard({
  rota,
  compacto = false,
  aoAbrir,
  aoRastrear,
  aoRegistrarOcorrencia,
  className,
  draggable,
  onDragStart,
}: RotaCardProps) {
  const status = STATUS_ROTA[rota.status]
  const emCurso = rota.status === 'iniciada' || rota.status === 'atrasada'
  const progresso = calcularProgresso(rota.distanciaPercorrida, rota.distanciaTotal)
  const temOcorrenciaAberta = rota.ocorrencias.some((o) => !o.resolvida)

  if (compacto) {
    return (
      <Card
        interativo
        draggable={draggable}
        onDragStart={onDragStart}
        onClick={() => aoAbrir?.(rota)}
        className={cn('p-3', draggable && 'active:cursor-grabbing active:opacity-70', className)}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="mono text-xs font-semibold">{rota.numero}</span>
          {temOcorrenciaAberta && (
            <AlertTriangle
              className="size-3.5 shrink-0 text-[var(--color-warning)]"
              aria-label="Ocorrência aberta"
            />
          )}
        </div>

        <p className="mt-1.5 truncate text-[13px] font-medium">
          {rota.origem.cidade} → {rota.destino.cidade}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-[var(--color-text-secondary)]">
          {rota.motorista.nome} · {rota.veiculo.placa}
        </p>

        <div className="mt-2 flex items-center justify-between">
          <span className="tabular text-[13px] font-semibold text-[var(--color-success-fg)]">
            {formatarMoeda(rota.valorFrete)}
          </span>
          <span className="text-[11px] text-[var(--color-text-muted)]">
            {formatarDistancia(rota.distanciaTotal)}
          </span>
        </div>

        {emCurso && <ProgressBar valor={progresso} className="mt-2" tom={rota.status === 'atrasada' ? 'warning' : 'primary'} />}
      </Card>
    )
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <div className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono text-[13px] font-semibold">{rota.numero}</span>
          <Badge tom={status.tom} tamanho="sm" ponto pulsante={emCurso}>
            {status.rotulo}
          </Badge>
          {temOcorrenciaAberta && (
            <Badge tom="warning" tamanho="sm" icone={<AlertTriangle className="size-3" />}>
              Ocorrência
            </Badge>
          )}
          <span className="tabular ml-auto text-base font-semibold text-[var(--color-success-fg)]">
            {formatarMoeda(rota.valorFrete)}
          </span>
        </div>

        <p className="mt-2.5 flex flex-wrap items-center gap-1.5 font-display text-[15px] font-semibold">
          {rota.origem.cidade}/{rota.origem.estado}
          <ArrowRight className="size-4 text-[var(--color-text-muted)]" aria-label="para" />
          {rota.destino.cidade}/{rota.destino.estado}
        </p>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] sm:grid-cols-4">
          <Item icone={<User />} rotulo="Motorista" valor={rota.motorista.nome} />
          <Item icone={<Truck />} rotulo="Veículo" valor={rota.veiculo.placa} tabular />
          <Item
            icone={<Package />}
            rotulo="Carga"
            valor={`${formatarPeso(rota.carga.peso)} · ${rota.carga.tipo}`}
          />
          <Item
            rotulo={rota.status === 'entregue' ? 'Entregue em' : 'Previsão'}
            valor={
              rota.status === 'entregue'
                ? formatarDataHora(rota.dataEntregaReal)
                : `${formatarHora(rota.dataEntregaPrevista)} · ${formatarDistancia(rota.distanciaTotal)}`
            }
          />
        </dl>

        {emCurso && (
          <ProgressBar
            valor={progresso}
            className="mt-3.5"
            mostrarValor
            rotulo={`${formatarDistancia(rota.distanciaPercorrida)} de ${formatarDistancia(rota.distanciaTotal)}`}
            tom={rota.status === 'atrasada' ? 'warning' : 'primary'}
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-4 py-2.5">
        <Button variante="secondary" tamanho="sm" onClick={() => aoAbrir?.(rota)}>
          Ver detalhes
        </Button>
        {emCurso && (
          <Button variante="ghost" tamanho="sm" onClick={() => aoRastrear?.(rota)}>
            Rastrear
          </Button>
        )}
        {rota.status !== 'cancelada' && rota.status !== 'entregue' && (
          <Button variante="ghost" tamanho="sm" onClick={() => aoRegistrarOcorrencia?.(rota)}>
            Registrar ocorrência
          </Button>
        )}
      </div>
    </Card>
  )
}

function Item({
  icone,
  rotulo,
  valor,
  tabular,
}: {
  icone?: React.ReactNode
  rotulo: string
  valor: string
  tabular?: boolean
}) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--color-text-muted)] [&_svg]:size-3">
        {icone}
        {rotulo}
      </dt>
      <dd className={cn('mt-0.5 truncate font-medium', tabular && 'tabular')}>{valor}</dd>
    </div>
  )
}
