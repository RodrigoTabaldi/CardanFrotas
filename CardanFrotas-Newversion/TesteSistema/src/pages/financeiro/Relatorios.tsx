import { useState } from 'react'
import { Download, FileSpreadsheet, Fuel, Gauge, PieChart, Truck } from 'lucide-react'
import type { AgrupamentoRentabilidade, LinhaRentabilidade } from '@/services/api/relatorios.service'
import { cn } from '@/utils/cn'
import { formatarConsumo, formatarLitros, formatarMoeda, formatarNumero, formatarPercentual } from '@/utils/formatters'
import { relatoriosService } from '@/services/api/relatorios.service'
import { useDRE, useRelatorioCombustivel, useRentabilidade } from '@/hooks/useDashboard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ChartContainer, GraficoBarras, GraficoLinha } from '@/components/ui/Chart'
import { SkeletonGrafico } from '@/components/ui/Loading'
import { Table, type Coluna } from '@/components/ui/Table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { PageShell } from '@/components/layout/PageShell'
import { Metrica, MetricaBanda } from '@/components/dashboard/Metrica'
import { PainelCPK } from '@/components/financeiro/PainelCPK'

interface LinhaCombustivel {
  id: string
  placa: string
  litros: number
  valor: number
  km: number
  consumo: number
  precoMedio: number
}

const AGRUPAMENTOS: Array<{ valor: AgrupamentoRentabilidade; rotulo: string }> = [
  { valor: 'veiculo', rotulo: 'Por veículo' },
  { valor: 'motorista', rotulo: 'Por motorista' },
  { valor: 'cliente', rotulo: 'Por cliente' },
  { valor: 'rota', rotulo: 'Por rota' },
]

export default function Relatorios() {
  const [agrupamento, setAgrupamento] = useState<AgrupamentoRentabilidade>('veiculo')

  const { data: dre, isLoading: carregandoDRE } = useDRE(12)
  const { data: rentabilidade = [], isLoading: carregandoRent } = useRentabilidade(agrupamento)
  const { data: combustivel = [], isLoading: carregandoComb } = useRelatorioCombustivel(90)

  const colunasRentabilidade: Array<Coluna<LinhaRentabilidade>> = [
    {
      chave: 'rotulo',
      rotulo: AGRUPAMENTOS.find((a) => a.valor === agrupamento)?.rotulo.replace('Por ', '') ?? '',
      render: (l) => <span className="font-medium">{l.rotulo}</span>,
    },
    {
      chave: 'viagens',
      rotulo: 'Viagens',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (l) => <span className="tabular">{l.viagens}</span>,
    },
    {
      chave: 'km',
      rotulo: 'KM',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (l) => <span className="tabular">{formatarNumero(l.km)}</span>,
    },
    {
      chave: 'receita',
      rotulo: 'Receita',
      alinhamento: 'right',
      render: (l) => <span className="tabular">{formatarMoeda(l.receita)}</span>,
    },
    {
      chave: 'despesa',
      rotulo: 'Despesa',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (l) => <span className="tabular">{formatarMoeda(l.despesa)}</span>,
    },
    {
      chave: 'lucro',
      rotulo: 'Lucro',
      alinhamento: 'right',
      render: (l) => (
        <span
          className={cn(
            'tabular font-medium',
            l.lucro >= 0 ? 'text-[var(--color-success-fg)]' : 'text-[var(--color-danger-fg)]',
          )}
        >
          {formatarMoeda(l.lucro)}
        </span>
      ),
    },
    {
      chave: 'margem',
      rotulo: 'Margem',
      alinhamento: 'right',
      render: (l) => (
        <Badge tom={l.margem >= 25 ? 'success' : l.margem >= 10 ? 'warning' : 'danger'} tamanho="sm">
          {formatarPercentual(l.margem, 0)}
        </Badge>
      ),
    },
    {
      chave: 'custoPorKm',
      rotulo: 'R$/km',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (l) => <span className="tabular">{formatarMoeda(l.custoPorKm)}</span>,
    },
  ]

  const colunasCombustivel: Array<Coluna<LinhaCombustivel>> = [
    { chave: 'placa', rotulo: 'Veículo', render: (c) => <span className="mono font-medium">{c.placa}</span> },
    {
      chave: 'litros',
      rotulo: 'Litros',
      alinhamento: 'right',
      render: (c) => <span className="tabular">{formatarLitros(c.litros)}</span>,
    },
    {
      chave: 'km',
      rotulo: 'KM',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (c) => <span className="tabular">{formatarNumero(c.km)}</span>,
    },
    {
      chave: 'consumo',
      rotulo: 'Consumo',
      alinhamento: 'right',
      render: (c) => (
        <span className={cn('tabular', c.consumo > 40 && 'font-medium text-[var(--color-warning-fg)]')}>
          {c.consumo > 0 ? formatarConsumo(c.consumo) : '—'}
        </span>
      ),
    },
    {
      chave: 'precoMedio',
      rotulo: 'Preço médio/L',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (c) => <span className="tabular">{formatarMoeda(c.precoMedio)}</span>,
    },
    {
      chave: 'valor',
      rotulo: 'Total',
      alinhamento: 'right',
      render: (c) => <span className="tabular font-medium">{formatarMoeda(c.valor)}</span>,
    },
  ]

  return (
    <PageShell
      titulo="Relatórios"
      descricao="DRE, rentabilidade e consumo de combustível. Todos exportáveis para conferência contábil."
    >
      <Tabs defaultValue="dre">
        <TabsList>
          <TabsTrigger value="dre">
            <PieChart />
            DRE
          </TabsTrigger>
          <TabsTrigger value="rentabilidade">
            <Truck />
            Rentabilidade
          </TabsTrigger>
          <TabsTrigger value="combustivel">
            <Fuel />
            Combustível
          </TabsTrigger>
          <TabsTrigger value="cpk">
            <Gauge />
            CPK
          </TabsTrigger>
        </TabsList>

        {/* DRE */}
        <TabsContent value="dre">
          {carregandoDRE || !dre ? (
            <SkeletonGrafico altura={300} />
          ) : (
            <div className="space-y-4">
              <MetricaBanda>
                <Metrica destaque rotulo="Lucro bruto" valor={dre.lucroBruto} formato="moeda" />
                <Metrica rotulo="Receita bruta" valor={dre.receitaBruta} formato="moeda" />
                <Metrica rotulo="Despesa total" valor={dre.despesaTotal} formato="moeda" />
                <Metrica rotulo="Margem" valor={dre.margem} formato="percentual" />
              </MetricaBanda>

              <div className="pt-2">
                  <ChartContainer
                    titulo="Demonstração do resultado"
                    descricao={dre.periodo}
                    altura={320}
                    acao={
                      <Button
                        variante="secondary"
                        tamanho="sm"
                        icone={<Download />}
                        onClick={() =>
                          relatoriosService.exportar(
                            'dre',
                            [
                              { chave: 'periodo', rotulo: 'Mês' },
                              { chave: 'receita', rotulo: 'Receita', formato: 'moeda' },
                              { chave: 'despesa', rotulo: 'Despesa', formato: 'moeda' },
                              { chave: 'lucro', rotulo: 'Lucro', formato: 'moeda' },
                            ],
                            dre.serie,
                          )
                        }
                      >
                        Exportar
                      </Button>
                    }
                  >
                    <GraficoLinha
                      dados={dre.serie}
                      eixoX="periodo"
                      formato="moeda"
                      series={[
                        { chave: 'receita', rotulo: 'Receita', cor: 'var(--chart-2)', area: true },
                        { chave: 'despesa', rotulo: 'Despesa', cor: 'var(--chart-6)' },
                        { chave: 'lucro', rotulo: 'Lucro', cor: 'var(--chart-1)', tracejada: true },
                      ]}
                    />
                  </ChartContainer>
              </div>

              <div className="border-t border-[var(--color-border)] pt-6">
                  <h3 className="font-display text-base font-semibold tracking-tight">
                    Custos por categoria
                  </h3>
                  <div className="mt-3 h-[260px]">
                    <GraficoBarras
                      dados={dre.categorias.map((c) => ({ categoria: c.categoria, valor: c.valor }))}
                      eixoX="categoria"
                      horizontal
                      formato="moeda"
                      series={[{ chave: 'valor', rotulo: 'Custo', cor: 'var(--chart-3)' }]}
                    />
                  </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Rentabilidade */}
        <TabsContent value="rentabilidade">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5">
              {AGRUPAMENTOS.map((a) => (
                <button
                  key={a.valor}
                  type="button"
                  onClick={() => setAgrupamento(a.valor)}
                  aria-pressed={agrupamento === a.valor}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors',
                    agrupamento === a.valor
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]',
                  )}
                >
                  {a.rotulo}
                </button>
              ))}
            </div>

            <Button
              variante="secondary"
              tamanho="sm"
              icone={<FileSpreadsheet />}
              className="ml-auto"
              onClick={() =>
                relatoriosService.exportar(
                  `rentabilidade-${agrupamento}`,
                  [
                    { chave: 'rotulo', rotulo: 'Item' },
                    { chave: 'viagens', rotulo: 'Viagens' },
                    { chave: 'km', rotulo: 'KM' },
                    { chave: 'receita', rotulo: 'Receita', formato: 'moeda' },
                    { chave: 'despesa', rotulo: 'Despesa', formato: 'moeda' },
                    { chave: 'lucro', rotulo: 'Lucro', formato: 'moeda' },
                    { chave: 'margem', rotulo: 'Margem (%)' },
                  ],
                  rentabilidade.map((l) => ({ ...l, margem: l.margem.toFixed(1) })),
                )
              }
            >
              Exportar
            </Button>
          </div>

          <Table
            colunas={colunasRentabilidade}
            dados={rentabilidade}
            chaveItem={(l) => l.chave}
            carregando={carregandoRent}
            vazioTitulo="Sem dados de rentabilidade"
            vazioDescricao="A rentabilidade é calculada a partir das rotas já entregues."
          />

          <p className="mt-3 text-xs text-[var(--color-text-muted)]">
            Margem verde acima de 25%, amarela entre 10% e 25%, vermelha abaixo de 10%. Despesas são
            atribuídas pelo vínculo direto do lançamento (veículo, motorista ou rota).
          </p>
        </TabsContent>

        {/* Combustível */}
        <TabsContent value="combustivel">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[13px] text-[var(--color-text-secondary)]">
              Consumo dos últimos 90 dias, por veículo
            </p>
            <Button
              variante="secondary"
              tamanho="sm"
              icone={<Download />}
              onClick={() =>
                relatoriosService.exportar(
                  'combustivel',
                  [
                    { chave: 'placa', rotulo: 'Veículo' },
                    { chave: 'litros', rotulo: 'Litros' },
                    { chave: 'km', rotulo: 'KM' },
                    { chave: 'consumo', rotulo: 'Consumo (L/100km)' },
                    { chave: 'precoMedio', rotulo: 'Preço médio/L', formato: 'moeda' },
                    { chave: 'valor', rotulo: 'Total', formato: 'moeda' },
                  ],
                  (combustivel as LinhaCombustivel[]).map((c) => ({
                    ...c,
                    consumo: c.consumo.toFixed(1),
                  })),
                )
              }
            >
              Exportar
            </Button>
          </div>

          <Table
            colunas={colunasCombustivel}
            dados={combustivel as LinhaCombustivel[]}
            chaveItem={(c) => c.id}
            carregando={carregandoComb}
            vazioTitulo="Sem abastecimentos no período"
            vazioDescricao="Registre abastecimentos para acompanhar o consumo por veículo."
          />
        </TabsContent>
        <TabsContent value="cpk">
          <PainelCPK />
        </TabsContent>
      </Tabs>
    </PageShell>
  )
}
