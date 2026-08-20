import { useMemo, useState } from 'react'
import { AlertTriangle, CalendarDays, List } from 'lucide-react'
import type { Manutencao as ManutencaoTipo, StatusManutencao } from '@/types'
import { cn } from '@/utils/cn'
import { STATUS_MANUTENCAO, TIPOS_MANUTENCAO } from '@/utils/constants'
import { formatarData, formatarMoeda, formatarNumero } from '@/utils/formatters'
import { useManutencoes, useManutencoesCalendario } from '@/hooks/useManutencao'
import { usePaginacao } from '@/hooks/usePaginacao'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent } from '@/components/ui/Card'
import { Metrica, MetricaBanda } from '@/components/dashboard/Metrica'
import { Select } from '@/components/ui/Input'
import { Pagination, Table, type Coluna } from '@/components/ui/Table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { Tooltip } from '@/components/ui/Tooltip'
import { PageShell } from '@/components/layout/PageShell'

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

export default function Manutencao() {
  const [status, setStatus] = useState<StatusManutencao | 'todos'>('todos')
  const [tipo, setTipo] = useState('todos')
  const paginacao = usePaginacao({ ordenarPor: 'dataAgendada' })

  const params = useMemo(() => ({ status, tipo, ...paginacao.params }), [status, tipo, paginacao.params])
  const { data, isLoading } = useManutencoes(params)
  const { data: todas = [] } = useManutencoesCalendario()

  const indicadores = useMemo(() => {
    const agora = Date.now()
    const em30dias = agora + 30 * 86400000

    return {
      vencidas: todas.filter((m) => m.status === 'vencida').length,
      emAndamento: todas.filter((m) => m.status === 'em_andamento').length,
      proximas: todas.filter(
        (m) => m.status === 'agendada' && +new Date(m.dataAgendada) <= em30dias,
      ).length,
      custoAno: todas
        .filter((m) => m.status === 'concluida' && +new Date(m.dataAgendada) > agora - 365 * 86400000)
        .reduce((acc, m) => acc + (m.custoReal ?? m.custoEstimado), 0),
    }
  }, [todas])

  const colunas: Array<Coluna<ManutencaoTipo>> = [
    {
      chave: 'veiculo',
      rotulo: 'Veículo',
      render: (m) => (
        <div>
          <p className="mono font-medium">{m.veiculo.placa}</p>
          <p className="text-xs text-[var(--color-text-secondary)]">{m.veiculo.modelo}</p>
        </div>
      ),
    },
    {
      chave: 'descricao',
      rotulo: 'Serviço',
      render: (m) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{m.descricao}</p>
          <p className="text-xs capitalize text-[var(--color-text-secondary)]">
            {TIPOS_MANUTENCAO.find((t) => t.valor === m.tipo)?.rotulo}
          </p>
        </div>
      ),
    },
    {
      chave: 'dataAgendada',
      rotulo: 'Agendada',
      ordenavel: true,
      render: (m) => {
        const atrasada = m.status === 'vencida'
        return (
          <span className={cn('tabular text-[13px]', atrasada && 'font-medium text-[var(--color-danger-fg)]')}>
            {formatarData(m.dataAgendada)}
          </span>
        )
      },
    },
    {
      chave: 'odometroAlvo',
      rotulo: 'Odômetro alvo',
      ordenavel: true,
      alinhamento: 'right',
      ocultarMobile: true,
      render: (m) => <span className="tabular">{formatarNumero(m.odometroAlvo)} km</span>,
    },
    {
      chave: 'fornecedor',
      rotulo: 'Fornecedor',
      ocultarMobile: true,
      render: (m) => <span className="truncate text-[13px]">{m.fornecedor?.nome ?? '—'}</span>,
    },
    {
      chave: 'custo',
      rotulo: 'Custo',
      alinhamento: 'right',
      render: (m) => (
        <div>
          <span className="tabular font-medium">
            {formatarMoeda(m.custoReal ?? m.custoEstimado)}
          </span>
          {m.custoReal === undefined && (
            <p className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)]">
              estimado
            </p>
          )}
        </div>
      ),
    },
    {
      chave: 'status',
      rotulo: 'Status',
      ordenavel: true,
      render: (m) => {
        const s = STATUS_MANUTENCAO[m.status]
        return (
          <Badge tom={s.tom} tamanho="sm" ponto pulsante={m.status === 'em_andamento'}>
            {s.rotulo}
          </Badge>
        )
      },
    },
  ]

  return (
    <PageShell
      titulo="Manutenção"
      descricao="Plano preventivo, serviços em andamento e custo acumulado por veículo."
    >
      {indicadores.vencidas > 0 && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-lg bg-[var(--color-danger-subtle)] p-3 text-[13px] text-[var(--color-danger-fg)]"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>{indicadores.vencidas}</strong>{' '}
            {indicadores.vencidas === 1 ? 'manutenção vencida' : 'manutenções vencidas'} com o veículo
            ainda em operação. Rodar fora do plano preventivo compromete a garantia e a cobertura do
            seguro.
          </span>
        </div>
      )}

      <MetricaBanda>
        <Metrica
          destaque
          rotulo="Manutenções vencidas"
          valor={indicadores.vencidas}
          nota={indicadores.vencidas > 0 ? 'veículos rodando fora do plano' : 'plano preventivo em dia'}
        />
        <Metrica rotulo="Em andamento na oficina" valor={indicadores.emAndamento} />
        <Metrica rotulo="Agendadas para 30 dias" valor={indicadores.proximas} />
        <Metrica
          rotulo="Custo em 12 meses"
          valor={formatarMoeda(indicadores.custoAno)}
          nota="serviços concluídos"
        />
      </MetricaBanda>

      <div className="mt-6">
        <Tabs defaultValue="lista">
          <TabsList>
            <TabsTrigger value="lista">
              <List />
              Lista
            </TabsTrigger>
            <TabsTrigger value="calendario">
              <CalendarDays />
              Calendário
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lista">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as StatusManutencao | 'todos')
                  paginacao.resetar()
                }}
                opcoes={[
                  { valor: 'todos', rotulo: 'Todos os status' },
                  ...Object.values(STATUS_MANUTENCAO).map((s) => ({ valor: s.valor, rotulo: s.rotulo })),
                ]}
                className="h-8 w-auto text-[13px]"
                aria-label="Filtrar por status"
              />

              <Select
                value={tipo}
                onChange={(e) => {
                  setTipo(e.target.value)
                  paginacao.resetar()
                }}
                opcoes={[
                  { valor: 'todos', rotulo: 'Todos os tipos' },
                  ...TIPOS_MANUTENCAO.map((t) => ({ valor: t.valor, rotulo: t.rotulo })),
                ]}
                className="h-8 w-auto text-[13px]"
                aria-label="Filtrar por tipo"
              />
            </div>

            <Table
              colunas={colunas}
              dados={data?.dados ?? []}
              chaveItem={(m) => m.id}
              carregando={isLoading}
              ordenarPor={paginacao.ordenarPor}
              ordem={paginacao.ordem}
              aoOrdenar={paginacao.ordenar}
              vazioTitulo="Nenhuma manutenção encontrada"
              vazioDescricao="Ajuste os filtros para ver os serviços programados ou concluídos."
            />

            {data && data.total > 0 && (
              <Pagination
                pagina={data.pagina}
                totalPaginas={data.totalPaginas}
                total={data.total}
                porPagina={data.porPagina}
                aoMudarPagina={paginacao.irPara}
                aoMudarPorPagina={paginacao.definirPorPagina}
              />
            )}
          </TabsContent>

          <TabsContent value="calendario">
            <CalendarioManutencao manutencoes={todas} />
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  )
}

/**
 * Calendário mensal.
 *
 * Mostra dois meses porque o horizonte de planejamento de oficina é sempre
 * "este mês e o próximo" — um mês só obriga a navegar para agendar.
 */
function CalendarioManutencao({ manutencoes }: { manutencoes: ManutencaoTipo[] }) {
  const [offset, setOffset] = useState(0)
  const hoje = new Date()

  const meses = [0, 1].map((i) => {
    const base = new Date(hoje.getFullYear(), hoje.getMonth() + offset + i, 1)
    const primeiroDiaSemana = base.getDay()
    const diasNoMes = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate()

    const celulas: Array<{ dia: number | null; itens: ManutencaoTipo[] }> = []
    for (let v = 0; v < primeiroDiaSemana; v++) celulas.push({ dia: null, itens: [] })

    for (let dia = 1; dia <= diasNoMes; dia++) {
      const itens = manutencoes.filter((m) => {
        const d = new Date(m.dataAgendada)
        return (
          d.getFullYear() === base.getFullYear() &&
          d.getMonth() === base.getMonth() &&
          d.getDate() === dia
        )
      })
      celulas.push({ dia, itens })
    }

    return { base, celulas }
  })

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOffset((o) => o - 1)}
          className="rounded-md px-2 py-1 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]"
        >
          ← Mês anterior
        </button>
        <button
          type="button"
          onClick={() => setOffset(0)}
          className="rounded-md px-2 py-1 text-[13px] font-medium text-[var(--color-primary)] hover:bg-[var(--color-surface-hover)]"
        >
          Hoje
        </button>
        <button
          type="button"
          onClick={() => setOffset((o) => o + 1)}
          className="rounded-md px-2 py-1 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]"
        >
          Próximo mês →
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {meses.map(({ base, celulas }) => (
          <Card key={base.toISOString()}>
            <CardContent className="p-4">
              <h3 className="mb-3 font-display text-sm font-semibold capitalize">
                {base.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
              </h3>

              <div className="grid grid-cols-7 gap-1">
                {DIAS_SEMANA.map((d, i) => (
                  <span
                    key={i}
                    className="pb-1 text-center text-[10px] font-semibold uppercase text-[var(--color-text-muted)]"
                  >
                    {d}
                  </span>
                ))}

                {celulas.map((celula, i) => {
                  if (celula.dia === null) return <span key={i} />

                  const ehHoje =
                    base.getFullYear() === hoje.getFullYear() &&
                    base.getMonth() === hoje.getMonth() &&
                    celula.dia === hoje.getDate()

                  const temVencida = celula.itens.some((m) => m.status === 'vencida')
                  const temAgendada = celula.itens.some((m) => m.status === 'agendada')

                  const conteudo = (
                    <span
                      className={cn(
                        'flex aspect-square flex-col items-center justify-center rounded-md text-[13px] transition-colors',
                        ehHoje && 'ring-2 ring-[var(--color-primary)]',
                        celula.itens.length > 0
                          ? temVencida
                            ? 'bg-[var(--color-danger-subtle)] font-medium text-[var(--color-danger-fg)]'
                            : temAgendada
                              ? 'bg-[var(--color-info-subtle)] font-medium text-[var(--color-info-fg)]'
                              : 'bg-[var(--color-success-subtle)] text-[var(--color-success-fg)]'
                          : 'text-[var(--color-text-secondary)]',
                      )}
                    >
                      {celula.dia}
                      {celula.itens.length > 0 && (
                        <span className="text-[9px] leading-none">{celula.itens.length}</span>
                      )}
                    </span>
                  )

                  return celula.itens.length > 0 ? (
                    <Tooltip
                      key={i}
                      conteudo={celula.itens
                        .map((m) => `${m.veiculo.placa} — ${m.descricao}`)
                        .join(' · ')}
                    >
                      {conteudo}
                    </Tooltip>
                  ) : (
                    <span key={i}>{conteudo}</span>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--color-text-muted)]">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-[var(--color-info-subtle)]" aria-hidden="true" /> Agendada
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-[var(--color-danger-subtle)]" aria-hidden="true" /> Vencida
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-[var(--color-success-subtle)]" aria-hidden="true" /> Concluída
        </span>
      </div>
    </div>
  )
}
