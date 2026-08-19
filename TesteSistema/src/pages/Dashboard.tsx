import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Star } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useAlertas, useDashboardExecutivo } from '@/hooks/useDashboard'
import { formatarMoeda, formatarNumero, formatarPercentual } from '@/utils/formatters'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ChartContainer, GraficoBarras, GraficoLinha } from '@/components/ui/Chart'
import { ProgressBar, Skeleton, SkeletonGrafico, SkeletonTabela } from '@/components/ui/Loading'
import { Table, type Coluna } from '@/components/ui/Table'
import { PageShell } from '@/components/layout/PageShell'
import { Secao } from '@/components/layout/Secao'
import { Metrica, MetricaBanda } from '@/components/dashboard/Metrica'
import { AlertasList } from '@/components/dashboard/AlertasList'

interface LinhaRanking {
  id: string
  nome: string
  kmMes: number
  rating: number
  multas: number
  combustivelMes: number
  entregas: number
  pontualidade: number
}

const PERIODOS = [
  { valor: 7, rotulo: '7 dias' },
  { valor: 30, rotulo: '30 dias' },
  { valor: 90, rotulo: '90 dias' },
]

export default function Dashboard() {
  const [dias, setDias] = useState(30)
  const { data, isLoading } = useDashboardExecutivo(dias)
  const { data: alertas = [], isLoading: carregandoAlertas } = useAlertas()

  const colunasRanking: Array<Coluna<LinhaRanking>> = [
    {
      chave: 'nome',
      rotulo: 'Motorista',
      render: (m) => <span className="font-medium">{m.nome}</span>,
    },
    {
      chave: 'kmMes',
      rotulo: 'KM no mês',
      alinhamento: 'right',
      render: (m) => <span className="tabular">{formatarNumero(m.kmMes)}</span>,
    },
    {
      chave: 'entregas',
      rotulo: 'Entregas',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (m) => <span className="tabular">{m.entregas}</span>,
    },
    {
      chave: 'rating',
      rotulo: 'Avaliação',
      alinhamento: 'right',
      render: (m) => (
        <span className="inline-flex items-center gap-1">
          <Star
            className="size-3.5 fill-[var(--color-warning)] text-[var(--color-warning)]"
            aria-hidden="true"
          />
          <span className="tabular">{m.rating.toFixed(1)}</span>
        </span>
      ),
    },
    {
      chave: 'multas',
      rotulo: 'Multas',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (m) =>
        m.multas === 0 ? (
          <span className="text-[var(--color-text-muted)]">—</span>
        ) : (
          <Badge tom="warning" tamanho="sm" ponto>
            {m.multas}
          </Badge>
        ),
    },
    {
      chave: 'combustivelMes',
      rotulo: 'Combustível',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (m) => <span className="tabular">{formatarMoeda(m.combustivelMes)}</span>,
    },
  ]

  return (
    <PageShell
      titulo="Dashboard"
      descricao="Onde está a frota, quanto ela fatura e o que exige atenção agora."
      acoes={
        <div className="flex gap-px overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)]">
          {PERIODOS.map((p) => (
            <button
              key={p.valor}
              type="button"
              onClick={() => setDias(p.valor)}
              aria-pressed={dias === p.valor}
              className={cn(
                'px-3 py-1.5 text-[13px] font-medium transition-colors duration-150',
                dias === p.valor
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)]',
              )}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
      }
    >
      {/* Faixa de indicadores — sangra até as bordas do conteúdo, separada por
          fios. É o cabeçalho do quadro de despacho, não quatro caixinhas. */}
      {isLoading || !data ? (
        <div className="grid grid-cols-2 gap-px border-y border-[var(--color-border)] bg-[var(--color-border)] lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-[var(--color-bg)] px-5 py-5">
              <Skeleton className="h-9 w-28" />
              <Skeleton className="mt-3 h-3.5 w-20" />
            </div>
          ))}
        </div>
      ) : (
        <MetricaBanda>
          <Metrica
            destaque
            rotulo="Lucro bruto no período"
            valor={data.financeiro.lucroBruto}
            formato="moeda"
            variacao={data.financeiro.variacaoLucro}
            nota={`margem de ${formatarPercentual(data.financeiro.margem, 0)} sobre ${formatarMoeda(data.financeiro.receita)} de receita`}
          />

          <Metrica
            rotulo="Frota em operação"
            valor={`${data.operacional.emOperacao}/${data.operacional.frotaAtiva}`}
            nota={`${data.operacional.emManutencao} na oficina`}
            ajuda="Veículos com rota ativa sobre o total disponível. Caminhões em manutenção ficam fora do denominador."
            rodape={
              <ProgressBar
                valor={data.utilizacao}
                rotulo="Utilização"
                mostrarValor
                tom={data.utilizacao > 75 ? 'success' : data.utilizacao > 50 ? 'primary' : 'warning'}
              />
            }
          />

          <Metrica
            rotulo="Custo por quilômetro"
            valor={formatarMoeda(data.custoPorKm)}
            variacao={data.financeiro.variacaoDespesa}
            variacaoInvertida
            nota={`${formatarNumero(data.kmRodados)} km rodados`}
            ajuda="Despesa total do período dividida pelos quilômetros percorridos. Queda neste indicador é positiva."
          />

          <Metrica
            rotulo="Entregas concluídas"
            valor={data.operacional.entreguesHoje}
            nota={`${data.operacional.rotasAtrasadas} rotas atrasadas · ${data.operacional.rotasPlanejadas} planejadas`}
          />
        </MetricaBanda>
      )}

      {/* Mapa e alertas dividem uma região, separados por um fio vertical.
          São dois assuntos da mesma pergunta — "o que está acontecendo agora" —
          e não merecem dois contêineres independentes. */}
      <Secao titulo="Situação agora" descricao="Posição da frota e ocorrências que pedem decisão">
        <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <Link
              to="/operacional/rastreamento"
              className="group relative block h-[260px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-sunken)]"
            >
              <div
                className="absolute inset-0 opacity-[0.14]"
                style={{
                  backgroundImage:
                    'linear-gradient(var(--color-border-strong) 1px, transparent 1px), linear-gradient(90deg, var(--color-border-strong) 1px, transparent 1px)',
                  backgroundSize: '32px 32px',
                }}
                aria-hidden="true"
              />

              {[
                { top: '30%', left: '38%' },
                { top: '46%', left: '52%' },
                { top: '58%', left: '30%' },
                { top: '24%', left: '64%' },
                { top: '68%', left: '58%' },
                { top: '40%', left: '72%' },
              ].map((pos, i) => (
                <span
                  key={i}
                  className="absolute flex size-2.5 -translate-x-1/2 -translate-y-1/2"
                  style={pos}
                  aria-hidden="true"
                >
                  <span className="animate-pulse-ring absolute size-full rounded-full bg-[var(--color-primary)]" />
                  <span className="relative size-2.5 rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-primary)]" />
                </span>
              ))}

              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
                <span className="text-[13px] font-medium">
                  {data ? `${data.operacional.emOperacao} veículos transmitindo` : 'Carregando…'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-primary)] group-hover:underline">
                  Abrir mapa
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </div>

          <div className="lg:border-l lg:border-[var(--color-border)] lg:pl-8">
            <div className="mb-2 flex items-baseline justify-between">
              <h3 className="text-[13px] font-medium text-[var(--color-text-secondary)]">
                {alertas.filter((a) => a.severidade === 'critico').length} críticos ·{' '}
                {alertas.filter((a) => a.severidade === 'aviso').length} avisos
              </h3>
            </div>
            <AlertasList alertas={alertas} carregando={carregandoAlertas} limite={6} somenteAcionaveis />
          </div>
        </div>
      </Secao>

      {/* Gráficos direto sobre o canvas. Um gráfico já tem moldura própria —
          os eixos. Colocá-lo dentro de um card acrescenta uma segunda. */}
      <Secao titulo="Resultado e rotas" descricao="Doze meses fechados">
        <div className="grid gap-x-8 gap-y-10 lg:grid-cols-[1.25fr_1fr]">
          {isLoading || !data ? (
            <>
              <SkeletonGrafico />
              <SkeletonGrafico />
            </>
          ) : (
            <>
              <ChartContainer titulo="Receita × Despesa" altura={270}>
                <GraficoLinha
                  dados={data.serie}
                  eixoX="periodo"
                  formato="moeda"
                  series={[
                    { chave: 'receita', rotulo: 'Receita', cor: 'var(--chart-2)', area: true },
                    { chave: 'despesa', rotulo: 'Despesa', cor: 'var(--chart-6)' },
                    { chave: 'lucro', rotulo: 'Lucro', cor: 'var(--chart-1)', tracejada: true },
                  ]}
                />
              </ChartContainer>

              <div className="lg:border-l lg:border-[var(--color-border)] lg:pl-8">
                <ChartContainer titulo="Trechos mais lucrativos" altura={270}>
                  <GraficoBarras
                    dados={data.topRotas.map((r) => ({ trecho: r.trecho, receita: r.receita }))}
                    eixoX="trecho"
                    horizontal
                    formato="moeda"
                    series={[{ chave: 'receita', rotulo: 'Receita', cor: 'var(--chart-1)' }]}
                  />
                </ChartContainer>
              </div>
            </>
          )}
        </div>
      </Secao>

      <Secao
        titulo="Desempenho dos motoristas"
        descricao="Ordenado por quilometragem no mês corrente"
        acao={
          <Button variante="link" tamanho="sm" asChild>
            <Link to="/frota/motoristas">Ver todos</Link>
          </Button>
        }
      >
        {isLoading || !data ? (
          <SkeletonTabela colunas={6} />
        ) : (
          <Table
            colunas={colunasRanking}
            dados={data.ranking as LinhaRanking[]}
            chaveItem={(m) => m.id}
            semMoldura
            vazioTitulo="Sem dados de desempenho"
            vazioDescricao="Os indicadores aparecem depois da primeira rota concluída no período."
          />
        )}
      </Secao>

      <p className="mt-8 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
        Variações comparam o período selecionado com o período anterior de mesma duração.
      </p>
    </PageShell>
  )
}
