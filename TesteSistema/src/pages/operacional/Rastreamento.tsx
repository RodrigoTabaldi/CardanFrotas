import { useMemo, useState } from 'react'
import {
  Fuel,
  Navigation,
  Package,
  Radio,
  Search,
  Timer,
  Truck,
  Wallet,
  X,
} from 'lucide-react'
import type { PosicaoVeiculo, StatusOperacional } from '@/types'
import { cn } from '@/utils/cn'
import { STATUS_OPERACIONAL } from '@/utils/constants'
import {
  formatarConsumo,
  formatarDistancia,
  formatarDuracao,
  formatarHora,
  formatarMoeda,
  formatarPeso,
  formatarTempoRelativo,
  formatarVelocidade,
} from '@/utils/formatters'
import { calcularProgresso } from '@/utils/calculations'
import { useDebounce } from '@/hooks/useDebounce'
import { usePosicoes } from '@/hooks/useRastreamento'
import { useFiltrosStore } from '@/store/filtrosStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { ProgressBar, Skeleton } from '@/components/ui/Loading'
import { TopBar } from '@/components/layout/TopBar'
import { MapRastreamento } from '@/components/operacional/MapRastreamento'

const FILTROS: Array<{ valor: StatusOperacional | 'todos'; rotulo: string }> = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'em_transito', rotulo: 'Em trânsito' },
  { valor: 'parado', rotulo: 'Parados' },
  { valor: 'carregando', rotulo: 'Carga/descarga' },
  { valor: 'offline', rotulo: 'Offline' },
  { valor: 'manutencao', rotulo: 'Manutenção' },
]

export default function Rastreamento() {
  const { posicoes, carregando, conectado } = usePosicoes()
  const filtros = useFiltrosStore((s) => s.rastreamento)
  const definirFiltro = useFiltrosStore((s) => s.definirFiltroRastreamento)
  const [selecionado, setSelecionado] = useState<PosicaoVeiculo | null>(null)
  const [busca, setBusca] = useState('')
  const buscaDebounced = useDebounce(busca)

  const filtradas = useMemo(() => {
    const termo = buscaDebounced.trim().toLowerCase()

    return posicoes
      .filter((p) => {
        if (filtros.status !== 'todos') {
          // "carregando" agrupa carga e descarga: para o despachante é a
          // mesma situação — o caminhão está numa doca.
          const alvo =
            filtros.status === 'carregando'
              ? ['carregando', 'descarregando']
              : [filtros.status]
          if (!alvo.includes(p.statusOperacional)) return false
        }
        if (!termo) return true
        return (
          p.placa.toLowerCase().includes(termo) ||
          p.motorista.nome.toLowerCase().includes(termo) ||
          p.rota?.destino.toLowerCase().includes(termo) ||
          p.rota?.numero.toLowerCase().includes(termo)
        )
      })
      // Quem está rodando aparece primeiro; offline logo abaixo, por ser urgente
      .sort((a, b) => {
        const peso = (p: PosicaoVeiculo) =>
          p.statusOperacional === 'em_transito' ? 0 : p.statusOperacional === 'offline' ? 1 : 2
        return peso(a) - peso(b) || a.placa.localeCompare(b.placa)
      })
  }, [posicoes, filtros.status, buscaDebounced])

  const contagem = useMemo(
    () => ({
      transito: posicoes.filter((p) => p.statusOperacional === 'em_transito').length,
      parado: posicoes.filter((p) => p.statusOperacional === 'parado').length,
      offline: posicoes.filter((p) => p.statusOperacional === 'offline').length,
    }),
    [posicoes],
  )

  return (
    <div className="flex h-full flex-col">
      <TopBar titulo="Rastreamento" />

      {/* Barra de filtros */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 lg:px-6">
        <Badge tom={conectado ? 'success' : 'danger'} ponto pulsante={conectado} tamanho="sm">
          {conectado ? 'Ao vivo' : 'Reconectando'}
        </Badge>

        <span className="hidden text-[13px] text-[var(--color-text-secondary)] sm:inline">
          <span className="tabular font-medium text-[var(--color-text)]">{contagem.transito}</span> em
          trânsito ·{' '}
          <span className="tabular font-medium text-[var(--color-text)]">{contagem.parado}</span> parados
          {contagem.offline > 0 && (
            <>
              {' · '}
              <span className="tabular font-medium text-[var(--color-danger-fg)]">
                {contagem.offline}
              </span>{' '}
              offline
            </>
          )}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 text-[13px] text-[var(--color-text-secondary)]">
            <input
              type="checkbox"
              checked={filtros.mostrarHistorico}
              onChange={(e) => definirFiltro({ mostrarHistorico: e.target.checked })}
              className="size-3.5 rounded accent-[var(--color-primary)]"
            />
            Trajeto
          </label>

          <div className="scrollbar-slim flex overflow-x-auto rounded-lg border border-[var(--color-border)] p-0.5">
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                type="button"
                onClick={() => definirFiltro({ status: f.valor })}
                aria-pressed={filtros.status === f.valor}
                className={cn(
                  'whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  filtros.status === f.valor
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]',
                )}
              >
                {f.rotulo}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mapa + painéis. No mobile a lista fica acima do mapa. */}
      <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr] lg:grid-cols-[300px_1fr_auto] lg:grid-rows-1">
        {/* Lista de veículos */}
        <aside className="flex min-h-0 flex-col border-b border-[var(--color-border)] bg-[var(--color-surface)] lg:border-b-0 lg:border-r">
          <div className="p-3">
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Placa, motorista ou CT-e"
              icone={<Search />}
              tamanho="sm"
              aria-label="Buscar veículo"
            />
          </div>

          <div className="scrollbar-slim max-h-[38vh] flex-1 overflow-y-auto px-2 pb-3 lg:max-h-none">
            {carregando && (
              <div className="space-y-2 p-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-[76px] rounded-lg" />
                ))}
              </div>
            )}

            {!carregando && filtradas.length === 0 && (
              <EmptyState
                icone={<Truck />}
                titulo="Nenhum veículo"
                descricao="Ajuste os filtros ou a busca para encontrar o veículo."
                className="py-8"
              />
            )}

            <ul className="space-y-1">
              {filtradas.map((posicao) => {
                const status = STATUS_OPERACIONAL[posicao.statusOperacional]
                const ativo = selecionado?.veiculoId === posicao.veiculoId
                const progresso = posicao.rota
                  ? calcularProgresso(posicao.rota.distanciaPercorrida, posicao.rota.distanciaTotal)
                  : 0

                return (
                  <li key={posicao.veiculoId}>
                    <button
                      type="button"
                      onClick={() => setSelecionado(ativo ? null : posicao)}
                      aria-pressed={ativo}
                      className={cn(
                        'w-full rounded-lg border p-2.5 text-left transition-colors duration-150',
                        ativo
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]'
                          : 'border-transparent hover:bg-[var(--color-surface-hover)]',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="mono text-[13px] font-semibold">{posicao.placa}</span>
                        <Badge tom={status.tom} tamanho="sm" ponto pulsante={posicao.statusOperacional === 'em_transito'}>
                          {status.rotulo}
                        </Badge>
                      </div>

                      <p className="mt-0.5 truncate text-xs text-[var(--color-text-secondary)]">
                        {posicao.motorista.nome}
                      </p>

                      {posicao.rota ? (
                        <>
                          <p className="mt-1 truncate text-[11px] text-[var(--color-text-muted)]">
                            → {posicao.rota.destino} · ETA {formatarHora(posicao.rota.eta)}
                          </p>
                          <ProgressBar
                            valor={progresso}
                            className="mt-1.5"
                            tom={posicao.rota.atrasoMinutos > 15 ? 'warning' : 'primary'}
                          />
                        </>
                      ) : (
                        <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                          Sem rota ativa · {formatarTempoRelativo(posicao.ultimaAtualizacao)}
                        </p>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </aside>

        {/* Mapa */}
        <div className="relative min-h-[320px]">
          <MapRastreamento
            posicoes={filtradas}
            selecionado={selecionado}
            aoSelecionar={setSelecionado}
            mostrarHistorico={filtros.mostrarHistorico}
          />
        </div>

        {/* Painel de detalhe */}
        {selecionado && (
          <aside className="animate-slide-in-left w-full shrink-0 overflow-y-auto border-t border-[var(--color-border)] bg-[var(--color-surface)] lg:w-[330px] lg:border-l lg:border-t-0">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--color-border)] p-4">
              <div className="min-w-0">
                <p className="mono font-display text-base font-semibold">{selecionado.placa}</p>
                <p className="truncate text-[13px] text-[var(--color-text-secondary)]">
                  {selecionado.modelo}
                </p>
              </div>
              <Button
                variante="ghost"
                tamanho="icone-sm"
                onClick={() => setSelecionado(null)}
                aria-label="Fechar painel"
              >
                <X />
              </Button>
            </div>

            <div className="space-y-4 p-4">
              <div className="flex items-center justify-between">
                <Badge
                  tom={STATUS_OPERACIONAL[selecionado.statusOperacional].tom}
                  ponto
                  pulsante={selecionado.statusOperacional === 'em_transito'}
                >
                  {STATUS_OPERACIONAL[selecionado.statusOperacional].rotulo}
                </Badge>
                <span className="flex items-center gap-1 text-[11px] text-[var(--color-text-muted)]">
                  <Radio className="size-3" aria-hidden="true" />
                  {formatarTempoRelativo(selecionado.ultimaAtualizacao)}
                </span>
              </div>

              <dl className="space-y-2.5 text-[13px]">
                <Linha rotulo="Motorista" valor={selecionado.motorista.nome} />
                <Linha
                  rotulo="Velocidade"
                  valor={formatarVelocidade(selecionado.velocidade)}
                  destaque={selecionado.velocidade > 90 ? 'aviso' : undefined}
                />
                <Linha rotulo="Odômetro" valor={formatarDistancia(selecionado.odometro)} />
              </dl>

              {selecionado.rota ? (
                <>
                  <div className="border-t border-[var(--color-border)] pt-4">
                    <p className="mono text-[12px] font-medium text-[var(--color-text-muted)]">
                      {selecionado.rota.numero}
                    </p>
                    <p className="mt-1.5 text-[13px] font-medium">
                      {selecionado.rota.origem} → {selecionado.rota.destino}
                    </p>

                    <ProgressBar
                      valor={calcularProgresso(
                        selecionado.rota.distanciaPercorrida,
                        selecionado.rota.distanciaTotal,
                      )}
                      className="mt-3"
                      mostrarValor
                      rotulo={`${formatarDistancia(selecionado.rota.distanciaPercorrida)} de ${formatarDistancia(selecionado.rota.distanciaTotal)}`}
                      tom={selecionado.rota.atrasoMinutos > 15 ? 'warning' : 'primary'}
                    />
                  </div>

                  <dl className="grid grid-cols-2 gap-2.5">
                    <Bloco
                      icone={<Timer />}
                      rotulo="ETA"
                      valor={formatarHora(selecionado.rota.eta)}
                      nota={
                        selecionado.rota.atrasoMinutos > 0
                          ? `+${formatarDuracao(selecionado.rota.atrasoMinutos)}`
                          : 'no prazo'
                      }
                      tom={selecionado.rota.atrasoMinutos > 15 ? 'aviso' : 'ok'}
                    />
                    <Bloco
                      icone={<Wallet />}
                      rotulo="Frete"
                      valor={formatarMoeda(selecionado.rota.valorFrete)}
                    />
                    <Bloco
                      icone={<Package />}
                      rotulo="Carga"
                      valor={formatarPeso(selecionado.rota.cargaPeso)}
                      nota={`${((selecionado.rota.cargaPeso / selecionado.rota.cargaCapacidade) * 100).toFixed(0)}% da capacidade`}
                    />
                    <Bloco
                      icone={<Fuel />}
                      rotulo="Consumo"
                      valor={formatarConsumo(selecionado.rota.consumoMedio)}
                    />
                  </dl>
                </>
              ) : (
                <p className="rounded-lg bg-[var(--color-surface-sunken)] p-3 text-[13px] text-[var(--color-text-secondary)]">
                  Este veículo não tem rota ativa no momento.
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <Button variante="secondary" tamanho="sm" larguraTotal icone={<Navigation />}>
                  Ver rota
                </Button>
                <Button variante="secondary" tamanho="sm" larguraTotal>
                  Ocorrência
                </Button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

function Linha({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string
  valor: string
  destaque?: 'aviso'
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--color-text-muted)]">{rotulo}</dt>
      <dd
        className={cn(
          'tabular truncate font-medium',
          destaque === 'aviso' && 'text-[var(--color-warning-fg)]',
        )}
      >
        {valor}
      </dd>
    </div>
  )
}

function Bloco({
  icone,
  rotulo,
  valor,
  nota,
  tom,
}: {
  icone: React.ReactNode
  rotulo: string
  valor: string
  nota?: string
  tom?: 'ok' | 'aviso'
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] p-2.5">
      <div className="flex items-center gap-1.5 text-[var(--color-text-muted)] [&_svg]:size-3.5">
        {icone}
        <span className="text-[11.5px] font-medium">{rotulo}</span>
      </div>
      <p className="tabular mt-1 text-sm font-semibold">{valor}</p>
      {nota && (
        <p
          className={cn(
            'mt-0.5 text-[11px]',
            tom === 'aviso' ? 'text-[var(--color-warning-fg)]' : 'text-[var(--color-text-muted)]',
          )}
        >
          {nota}
        </p>
      )}
    </div>
  )
}
