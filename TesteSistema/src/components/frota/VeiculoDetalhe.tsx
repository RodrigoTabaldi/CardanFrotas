import { Pencil, Radio, Wrench } from 'lucide-react'
import type { Veiculo } from '@/types'
import { STATUS_MANUTENCAO, STATUS_VEICULO, TIPOS_CARGA } from '@/utils/constants'
import {
  formatarConsumo,
  formatarData,
  formatarMoeda,
  formatarNumero,
  formatarPeso,
  mascararPlaca,
} from '@/utils/formatters'
import { useHistoricoManutencaoVeiculo } from '@/hooks/useManutencao'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Loading'
import { PermissionGate } from '@/components/auth/ProtectedRoute'

export interface VeiculoDetalheProps {
  veiculo?: Veiculo
  aberto: boolean
  aoFechar: () => void
  aoEditar: (veiculo: Veiculo) => void
}

export function VeiculoDetalhe({ veiculo, aberto, aoFechar, aoEditar }: VeiculoDetalheProps) {
  const { data: historico, isLoading } = useHistoricoManutencaoVeiculo(
    aberto ? veiculo?.id : undefined,
  )

  if (!veiculo) return null

  const status = STATUS_VEICULO[veiculo.status]
  const tipo = TIPOS_CARGA.find((t) => t.valor === veiculo.tipoCarga)
  const ipvaVencido = new Date(veiculo.ipvaVencimento) < new Date()

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => !v && aoFechar()}
      titulo={mascararPlaca(veiculo.placa)}
      descricao={`${veiculo.marca} ${veiculo.modelo} · ${veiculo.ano}`}
      largura="lg"
      rodape={
        <>
          <Button variante="secondary" onClick={aoFechar}>
            Fechar
          </Button>
          <PermissionGate permissao="frota:atualizar">
            <Button icone={<Pencil />} onClick={() => aoEditar(veiculo)}>
              Editar
            </Button>
          </PermissionGate>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tom={status.tom} ponto pulsante={veiculo.status === 'ativo'}>
            {status.rotulo}
          </Badge>
          <Badge tom="neutral">
            <span aria-hidden="true">{tipo?.icone} </span>
            {tipo?.rotulo}
          </Badge>
          {ipvaVencido && <Badge tom="danger">IPVA vencido</Badge>}
        </div>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metrica rotulo="Odômetro" valor={`${formatarNumero(veiculo.odometro)} km`} />
          <Metrica
            rotulo="Consumo médio"
            valor={veiculo.consumoMedio > 0 ? formatarConsumo(veiculo.consumoMedio) : '—'}
          />
          <Metrica rotulo="Capacidade" valor={formatarPeso(veiculo.capacidadeCarga)} />
          <Metrica rotulo="Tara" valor={formatarPeso(veiculo.pesoVazio)} />
        </section>

        <section>
          <h4 className="mb-2 text-[13px] font-semibold">Documentação</h4>
          <dl className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
            <Campo rotulo="RENAVAM" valor={veiculo.renavam} mono />
            <Campo
              rotulo="Vencimento do IPVA"
              valor={formatarData(veiculo.ipvaVencimento)}
              alerta={ipvaVencido}
            />
            <Campo
              rotulo="Dimensões (C × L × A)"
              valor={`${veiculo.dimensoes.comprimento} × ${veiculo.dimensoes.largura} × ${veiculo.dimensoes.altura} m`}
            />
            <Campo rotulo="Aquisição" valor={formatarData(veiculo.historicoProprietario.dataAquisicao)} />
            <Campo
              rotulo="Valor de aquisição"
              valor={formatarMoeda(veiculo.historicoProprietario.valorAquisicao)}
            />
            <Campo rotulo="Condição na compra" valor={veiculo.historicoProprietario.condicao} />
          </dl>
        </section>

        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
            <Radio className="size-3.5" aria-hidden="true" />
            Rastreador
          </h4>
          <dl className="grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-3">
            <Campo rotulo="Identificador" valor={veiculo.rastreador.id} mono />
            <Campo rotulo="Modelo" valor={veiculo.rastreador.modelo} />
            <Campo rotulo="Operadora" valor={veiculo.rastreador.operadora} />
          </dl>
        </section>

        <section className="border-t border-[var(--color-border)] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-[13px] font-semibold">
              <Wrench className="size-3.5" aria-hidden="true" />
              Histórico de manutenção
            </h4>
            {historico && (
              <span className="text-[13px] text-[var(--color-text-secondary)]">
                Custo acumulado:{' '}
                <strong className="tabular text-[var(--color-text)]">
                  {formatarMoeda(historico.custoAcumulado)}
                </strong>
              </span>
            )}
          </div>

          {isLoading && (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-lg" />
              ))}
            </div>
          )}

          {historico && historico.itens.length === 0 && (
            <p className="rounded-lg bg-[var(--color-surface-sunken)] p-3 text-[13px] text-[var(--color-text-secondary)]">
              Nenhuma manutenção registrada para este veículo.
            </p>
          )}

          <ul className="space-y-1.5">
            {historico?.itens.slice(0, 6).map((manutencao) => (
              <li
                key={manutencao.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] px-3 py-2 text-[13px]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{manutencao.descricao}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {formatarData(manutencao.dataAgendada)} ·{' '}
                    {formatarNumero(manutencao.odometroAlvo)} km
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="tabular font-medium">
                    {formatarMoeda(manutencao.custoReal ?? manutencao.custoEstimado)}
                  </span>
                  <Badge tom={STATUS_MANUTENCAO[manutencao.status].tom} tamanho="sm">
                    {STATUS_MANUTENCAO[manutencao.status].rotulo}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Modal>
  )
}

function Metrica({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-lg bg-[var(--color-surface-sunken)] p-3">
      <p className="text-[11.5px] font-medium text-[var(--color-text-muted)]">
        {rotulo}
      </p>
      <p className="tabular mt-1 text-sm font-semibold">{valor}</p>
    </div>
  )
}

function Campo({
  rotulo,
  valor,
  mono,
  alerta,
}: {
  rotulo: string
  valor: string
  mono?: boolean
  alerta?: boolean
}) {
  return (
    <div className="flex justify-between gap-3 sm:block">
      <dt className="text-[var(--color-text-muted)]">{rotulo}</dt>
      <dd
        className={[
          'font-medium sm:mt-0.5',
          mono ? 'mono' : 'tabular',
          alerta ? 'text-[var(--color-danger-fg)]' : '',
        ].join(' ')}
      >
        {valor}
      </dd>
    </div>
  )
}
