import { useMemo, useState } from 'react'
import { Gauge } from 'lucide-react'
import { cn } from '@/utils/cn'
import { formatarCentavos, paraReais } from '@/domain/dinheiro'
import type { ResultadoCPK } from '@/domain/cpk/tipos'
import { formatarMoeda, formatarNumero, formatarPercentual } from '@/utils/formatters'
import { useRankingCPK } from '@/hooks/useCPK'
import { Badge } from '@/components/ui/Badge'
import { ChartContainer, GraficoBarras } from '@/components/ui/Chart'
import { SkeletonGrafico } from '@/components/ui/Loading'
import { Table, type Coluna } from '@/components/ui/Table'
import { Secao } from '@/components/layout/Secao'
import { Metrica, MetricaBanda } from '@/components/dashboard/Metrica'

/** CPK vem em centavos por km; a tela fala em reais por km. */
const cpkEmReais = (cpk: number) => paraReais(cpk)

export function PainelCPK() {
  const { data: ranking = [], isLoading } = useRankingCPK()
  const [selecionado, setSelecionado] = useState<ResultadoCPK | null>(null)

  const detalhe = selecionado ?? ranking[0] ?? null

  const resumo = useMemo(() => {
    const comKm = ranking.filter((r) => !r.semQuilometragem)
    if (comKm.length === 0) return null

    const custoTotal = ranking.reduce((a, r) => a + r.custoTotalCentavos, 0)
    const kmTotal = ranking.reduce((a, r) => a + r.kmRodado, 0)
    const acimaDaMediana = comKm.filter(
      (r) => r.desvioMedianaPercentual !== null && r.desvioMedianaPercentual > 15,
    ).length

    return {
      cpkFrota: kmTotal > 0 ? custoTotal / kmTotal : 0,
      custoTotal,
      kmTotal,
      acimaDaMediana,
      parados: ranking.length - comKm.length,
    }
  }, [ranking])

  const colunas: Array<Coluna<ResultadoCPK>> = [
    {
      chave: 'veiculoId',
      rotulo: 'Veículo',
      render: (r) => <span className="mono font-medium">{r.veiculoId}</span>,
    },
    {
      chave: 'kmRodado',
      rotulo: 'KM no mês',
      alinhamento: 'right',
      render: (r) => <span className="tabular">{formatarNumero(r.kmRodado)}</span>,
    },
    {
      chave: 'cpkFixo',
      rotulo: 'CPK fixo',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (r) => <span className="tabular">{formatarMoeda(cpkEmReais(r.cpkFixo))}</span>,
    },
    {
      chave: 'cpkVariavel',
      rotulo: 'CPK variável',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (r) => <span className="tabular">{formatarMoeda(cpkEmReais(r.cpkVariavel))}</span>,
    },
    {
      chave: 'cpkTotal',
      rotulo: 'CPK total',
      alinhamento: 'right',
      render: (r) => (
        <span className="tabular font-medium">
          {r.semQuilometragem ? '—' : formatarMoeda(cpkEmReais(r.cpkTotal))}
        </span>
      ),
    },
    {
      chave: 'desvio',
      rotulo: 'vs. mediana do tipo',
      alinhamento: 'right',
      render: (r) => {
        if (r.semQuilometragem) {
          return (
            <Badge tom="neutral" tamanho="sm">
              Sem rodagem
            </Badge>
          )
        }
        if (r.desvioMedianaPercentual === null) {
          return <span className="text-[var(--color-text-muted)]">—</span>
        }
        const acima = r.desvioMedianaPercentual > 0
        return (
          <Badge
            tom={r.desvioMedianaPercentual > 15 ? 'danger' : acima ? 'warning' : 'success'}
            tamanho="sm"
          >
            {acima ? '+' : ''}
            {formatarPercentual(r.desvioMedianaPercentual, 0)}
          </Badge>
        )
      },
    },
  ]

  if (isLoading) return <SkeletonGrafico altura={320} />

  return (
    <div>
      {resumo && (
        <MetricaBanda>
          <Metrica
            destaque
            rotulo="CPK médio da frota"
            valor={formatarMoeda(cpkEmReais(resumo.cpkFrota))}
            nota={`${formatarNumero(resumo.kmTotal)} km no mês`}
            ajuda="Custo total do mês dividido pelos quilômetros rodados por toda a frota. Fixos entram rateados por km."
          />
          <Metrica rotulo="Custo total do mês" valor={paraReais(resumo.custoTotal)} formato="moeda" />
          <Metrica
            rotulo="Veículos 15% acima da mediana"
            valor={resumo.acimaDaMediana}
            nota="candidatos a investigação"
          />
          <Metrica
            rotulo="Sem rodagem no período"
            valor={resumo.parados}
            nota="custo fixo correndo sem km"
          />
        </MetricaBanda>
      )}

      <Secao
        titulo="Custo por quilômetro"
        descricao="Fixos rateados por km rodado; pneu rateado por vida útil. Clique num veículo para abrir a composição."
      >
        <Table
          colunas={colunas}
          dados={ranking}
          chaveItem={(r) => r.veiculoId}
          aoClicarLinha={setSelecionado}
          itemSelecionado={(r) => r.veiculoId === detalhe?.veiculoId}
          semMoldura
          vazioTitulo="Sem CPK no período"
          vazioDescricao="O cálculo precisa de ao menos duas leituras de hodômetro no mês."
        />
      </Secao>

      {detalhe && !detalhe.semQuilometragem && (
        <Secao
          titulo={`Composição — ${detalhe.veiculoId}`}
          descricao={`${formatarNumero(detalhe.kmRodado)} km · ${formatarCentavos(detalhe.custoTotalCentavos)} no período`}
        >
          <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
            <ChartContainer altura={300}>
              <GraficoBarras
                dados={detalhe.breakdown
                  .filter((b) => b.custoCentavos > 0)
                  .map((b) => ({ rotulo: b.rotulo, custo: paraReais(b.custoCentavos) }))}
                eixoX="rotulo"
                horizontal
                formato="moeda"
                series={[{ chave: 'custo', rotulo: 'Custo', cor: 'var(--chart-1)' }]}
              />
            </ChartContainer>

            <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] lg:border-l lg:border-t-0 lg:pl-8">
              {detalhe.breakdown
                .filter((b) => b.custoCentavos > 0)
                .map((b) => (
                  <li key={b.categoria} className="flex items-baseline gap-3 py-2.5">
                    <span className="flex-1 text-[13px]">
                      {b.rotulo}
                      <span
                        className={cn(
                          'ml-2 text-[11px]',
                          b.natureza === 'fixo'
                            ? 'text-[var(--color-text-muted)]'
                            : 'text-[var(--color-info-fg)]',
                        )}
                      >
                        {b.natureza}
                      </span>
                    </span>
                    <span className="tabular text-[13px] text-[var(--color-text-secondary)]">
                      {b.percentual.toFixed(1)}%
                    </span>
                    <span className="tabular w-24 text-right text-[13px] font-medium">
                      {formatarMoeda(cpkEmReais(b.cpk))}/km
                    </span>
                  </li>
                ))}
            </ul>
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
            <Gauge className="size-3.5" aria-hidden="true" />
            Valores em centavos inteiros internamente, com arredondamento bancário — a soma das
            rubricas fecha exatamente com o custo total.
          </p>
        </Secao>
      )}
    </div>
  )
}
