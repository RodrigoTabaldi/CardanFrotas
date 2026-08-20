import { useMemo, useState } from 'react'
import { Download, Fuel, Plus, Receipt, Search, Sparkles } from 'lucide-react'
import type { Despesa, TipoDespesa } from '@/types'
import { cn } from '@/utils/cn'
import { TIPOS_DESPESA } from '@/utils/constants'
import {
  formatarConsumo,
  formatarData,
  formatarLitros,
  formatarMoeda,
  formatarMoedaCompacta,
  formatarNumero,
  formatarPercentual,
} from '@/utils/formatters'
import { relatoriosService } from '@/services/api/relatorios.service'
import { useDebounce } from '@/hooks/useDebounce'
import { useDashboardFinanceiro } from '@/hooks/useDashboard'
import { useDespesas, useUltimosAbastecimentos } from '@/hooks/useDespesas'
import { useModal } from '@/hooks/useModal'
import { usePaginacao } from '@/hooks/usePaginacao'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ChartContainer, GraficoLinha, GraficoRosca, LegendaRosca } from '@/components/ui/Chart'
import { Input, Select } from '@/components/ui/Input'
import { Skeleton, SkeletonGrafico } from '@/components/ui/Loading'
import { Pagination, Table, type Coluna } from '@/components/ui/Table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { PageShell } from '@/components/layout/PageShell'
import { Secao } from '@/components/layout/Secao'
import { Metrica, MetricaBanda } from '@/components/dashboard/Metrica'
import { PermissionGate } from '@/components/auth/ProtectedRoute'
import { AbastecimentoForm } from '@/components/financeiro/AbastecimentoForm'

interface LinhaAbastecimento {
  id: string
  data: string
  placa: string
  motorista: string
  litros: number
  valorLitro: number
  valor: number
  posto: string
  consumo: number
}

export default function Financeiro() {
  const [dias, setDias] = useState(30)
  const [tipo, setTipo] = useState<TipoDespesa | 'todos'>('todos')
  const [busca, setBusca] = useState('')
  const buscaDebounced = useDebounce(busca)
  const paginacao = usePaginacao({ ordenarPor: 'data', ordem: 'desc' })
  const modalAbastecimento = useModal()

  const { data: resumo, isLoading: carregandoResumo } = useDashboardFinanceiro(dias)
  const { data: abastecimentos = [], isLoading: carregandoAbastecimentos } =
    useUltimosAbastecimentos(10)

  const paramsDespesas = useMemo(
    () => ({ tipo, busca: buscaDebounced, ...paginacao.params }),
    [tipo, buscaDebounced, paginacao.params],
  )
  const { data: despesas, isLoading: carregandoDespesas } = useDespesas(paramsDespesas)

  const colunasDespesas: Array<Coluna<Despesa>> = [
    {
      chave: 'data',
      rotulo: 'Data',
      ordenavel: true,
      render: (d) => <span className="tabular text-[13px]">{formatarData(d.data)}</span>,
    },
    {
      chave: 'descricao',
      rotulo: 'Descrição',
      render: (d) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{d.descricao}</p>
          <p className="text-xs text-[var(--color-text-secondary)]">{d.categoria}</p>
        </div>
      ),
    },
    {
      chave: 'veiculo',
      rotulo: 'Veículo',
      ocultarMobile: true,
      render: (d) => <span className="tabular text-[13px]">{d.veiculo?.placa ?? '—'}</span>,
    },
    {
      chave: 'motorista',
      rotulo: 'Motorista',
      ocultarMobile: true,
      render: (d) => (
        <span className="truncate text-[13px]">{d.motorista?.nome ?? '—'}</span>
      ),
    },
    {
      chave: 'formaPagamento',
      rotulo: 'Pagamento',
      ocultarMobile: true,
      render: (d) => (
        <Badge tom="neutral" tamanho="sm">
          {d.formaPagamento}
        </Badge>
      ),
    },
    {
      chave: 'valor',
      rotulo: 'Valor',
      ordenavel: true,
      alinhamento: 'right',
      render: (d) => <span className="tabular font-medium">{formatarMoeda(d.valor)}</span>,
    },
  ]

  const colunasAbastecimento: Array<Coluna<LinhaAbastecimento>> = [
    {
      chave: 'data',
      rotulo: 'Data',
      render: (a) => <span className="tabular text-[13px]">{formatarData(a.data)}</span>,
    },
    {
      chave: 'placa',
      rotulo: 'Veículo',
      render: (a) => <span className="tabular font-medium">{a.placa}</span>,
    },
    {
      chave: 'motorista',
      rotulo: 'Motorista',
      ocultarMobile: true,
      render: (a) => <span className="truncate text-[13px]">{a.motorista}</span>,
    },
    {
      chave: 'litros',
      rotulo: 'Litros',
      alinhamento: 'right',
      render: (a) => <span className="tabular">{formatarLitros(a.litros)}</span>,
    },
    {
      chave: 'valorLitro',
      rotulo: 'Preço/L',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (a) => <span className="tabular">{formatarMoeda(a.valorLitro)}</span>,
    },
    {
      chave: 'consumo',
      rotulo: 'Consumo',
      alinhamento: 'right',
      ocultarMobile: true,
      render: (a) => (
        <span className={cn('tabular', a.consumo > 40 && 'text-[var(--color-warning-fg)]')}>
          {a.consumo > 0 ? formatarConsumo(a.consumo) : '—'}
        </span>
      ),
    },
    {
      chave: 'posto',
      rotulo: 'Posto',
      ocultarMobile: true,
      render: (a) => <span className="truncate text-[13px]">{a.posto}</span>,
    },
    {
      chave: 'valor',
      rotulo: 'Total',
      alinhamento: 'right',
      render: (a) => <span className="tabular font-medium">{formatarMoeda(a.valor)}</span>,
    },
  ]

  function exportarDespesas() {
    relatoriosService.exportar(
      'despesas',
      [
        { chave: 'data', rotulo: 'Data', formato: 'data' },
        { chave: 'tipo', rotulo: 'Tipo' },
        { chave: 'descricao', rotulo: 'Descrição' },
        { chave: 'categoria', rotulo: 'Categoria' },
        { chave: 'placa', rotulo: 'Veículo' },
        { chave: 'motorista', rotulo: 'Motorista' },
        { chave: 'valor', rotulo: 'Valor', formato: 'moeda' },
      ],
      (despesas?.dados ?? []).map((d) => ({
        data: d.data,
        tipo: d.tipo,
        descricao: d.descricao,
        categoria: d.categoria,
        placa: d.veiculo?.placa ?? '',
        motorista: d.motorista?.nome ?? '',
        valor: d.valor,
      })),
    )
  }

  return (
    <PageShell
      titulo="Financeiro"
      descricao="Receita, custo e margem da operação — com o combustível separado, por ser o maior item da conta."
      acoes={
        <>
          <div className="flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5">
            {[30, 90, 180].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDias(d)}
                aria-pressed={dias === d}
                className={cn(
                  'rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors',
                  dias === d
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]',
                )}
              >
                {d} dias
              </button>
            ))}
          </div>

          <PermissionGate permissao="despesas:criar">
            <Button icone={<Plus />} onClick={() => modalAbastecimento.abrir()}>
              Abastecimento
            </Button>
          </PermissionGate>
        </>
      }
    >
      {carregandoResumo || !resumo ? (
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
            rotulo="Lucro bruto"
            valor={resumo.lucroBruto}
            formato="moeda"
            variacao={resumo.variacaoLucro}
            nota={`margem de ${formatarPercentual(resumo.margem, 0)}`}
          />
          <Metrica
            rotulo="Receita"
            valor={resumo.receita}
            formato="moeda"
            variacao={resumo.variacaoReceita}
          />
          <Metrica
            rotulo="Despesas"
            valor={resumo.despesa}
            formato="moeda"
            variacao={resumo.variacaoDespesa}
            variacaoInvertida
          />
          <Metrica
            rotulo="Custo por quilômetro"
            valor={formatarMoeda(resumo.custoPorKm)}
            nota={`${formatarNumero(resumo.kmRodados)} km rodados`}
          />
        </MetricaBanda>
      )}

      <Secao titulo="Evolução e composição" descricao={`Últimos ${dias} dias`}>
        <div className="grid gap-x-8 gap-y-10 lg:grid-cols-[1.4fr_1fr]">
          {carregandoResumo || !resumo ? (
            <>
              <SkeletonGrafico />
              <SkeletonGrafico />
            </>
          ) : (
            <>
              <ChartContainer titulo="Receita, despesa e lucro" descricao="12 meses" altura={290}>
                <GraficoLinha
                  dados={resumo.serie}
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
                <h3 className="font-display text-base font-semibold tracking-tight">
                  Composição dos custos
                </h3>
                <div className="mt-3 h-[180px]">
                  <GraficoRosca
                    dados={resumo.categorias.map((c) => ({ nome: c.categoria, valor: c.valor }))}
                    centro={{ rotulo: 'Total', valor: formatarMoedaCompacta(resumo.despesa) }}
                  />
                </div>
                <div className="mt-5">
                  <LegendaRosca
                    dados={resumo.categorias.map((c) => ({
                      nome: c.categoria,
                      valor: c.valor,
                      percentual: c.percentual,
                    }))}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </Secao>

      {resumo && !carregandoResumo && (
        <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4 border-y border-[var(--color-border)] py-4">
          <p className="flex items-center gap-2 text-[13px] font-medium">
            <Sparkles className="size-4 text-[var(--color-forecast)]" aria-hidden="true" />
            Projeção para o próximo mês
            <span className="font-normal text-[var(--color-text-muted)]">
              regressão linear sobre 12 meses fechados
            </span>
          </p>

          <div className="flex flex-wrap gap-x-10 gap-y-3">
            <Projecao rotulo="Receita prevista" valor={formatarMoeda(resumo.previsaoReceita)} />
            <Projecao rotulo="Despesa prevista" valor={formatarMoeda(resumo.previsaoDespesa)} />
            <Projecao
              rotulo="Margem projetada"
              valor={formatarPercentual(
                resumo.previsaoReceita > 0
                  ? ((resumo.previsaoReceita - resumo.previsaoDespesa) / resumo.previsaoReceita) * 100
                  : 0,
                0,
              )}
            />
          </div>
        </div>
      )}

      {/* Abas de lançamentos */}
      <Secao className="mt-10">
        <Tabs defaultValue="abastecimentos">
          <TabsList>
            <TabsTrigger value="abastecimentos">
              <Fuel />
              Abastecimentos
            </TabsTrigger>
            <TabsTrigger value="despesas">
              <Receipt />
              Todas as despesas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="abastecimentos">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                {resumo &&
                  `${formatarNumero(resumo.kmRodados)} km rodados no período · combustível é ${
                    resumo.categorias.find((c) => c.categoria === 'Combustível')?.percentual.toFixed(0) ?? 0
                  }% do custo`}
              </p>
            </div>

            <Table
              colunas={colunasAbastecimento}
              dados={abastecimentos as LinhaAbastecimento[]}
              chaveItem={(a) => a.id}
              carregando={carregandoAbastecimentos}
              vazioTitulo="Nenhum abastecimento registrado"
              vazioDescricao="Registre o primeiro abastecimento para acompanhar o consumo da frota."
              vazioAcao={
                <PermissionGate permissao="despesas:criar">
                  <Button icone={<Plus />} onClick={() => modalAbastecimento.abrir()}>
                    Registrar abastecimento
                  </Button>
                </PermissionGate>
              }
            />
          </TabsContent>

          <TabsContent value="despesas">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Input
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value)
                  paginacao.resetar()
                }}
                placeholder="Descrição, veículo ou motorista"
                icone={<Search />}
                tamanho="sm"
                larguraTotal={false}
                className="w-full sm:w-72"
                aria-label="Buscar despesas"
              />

              <Select
                value={tipo}
                onChange={(e) => {
                  setTipo(e.target.value as TipoDespesa | 'todos')
                  paginacao.resetar()
                }}
                opcoes={[
                  { valor: 'todos', rotulo: 'Todos os tipos' },
                  ...TIPOS_DESPESA.map((t) => ({ valor: t.valor, rotulo: t.rotulo })),
                ]}
                className="h-8 w-auto text-[13px]"
                aria-label="Filtrar por tipo"
              />

              <Button
                variante="secondary"
                tamanho="sm"
                icone={<Download />}
                onClick={exportarDespesas}
                className="ml-auto"
              >
                Exportar
              </Button>
            </div>

            <Table
              colunas={colunasDespesas}
              dados={despesas?.dados ?? []}
              chaveItem={(d) => d.id}
              carregando={carregandoDespesas}
              ordenarPor={paginacao.ordenarPor}
              ordem={paginacao.ordem}
              aoOrdenar={paginacao.ordenar}
              vazioTitulo="Nenhuma despesa encontrada"
              vazioDescricao="Ajuste os filtros para ver os lançamentos do período."
            />

            {despesas && despesas.total > 0 && (
              <Pagination
                pagina={despesas.pagina}
                totalPaginas={despesas.totalPaginas}
                total={despesas.total}
                porPagina={despesas.porPagina}
                aoMudarPagina={paginacao.irPara}
                aoMudarPorPagina={paginacao.definirPorPagina}
              />
            )}
          </TabsContent>
        </Tabs>
      </Secao>

      <AbastecimentoForm aberto={modalAbastecimento.aberto} aoFechar={modalAbastecimento.fechar} />
    </PageShell>
  )
}

function Projecao({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <p className="tabular font-display text-lg font-semibold">{valor}</p>
      <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">{rotulo}</p>
    </div>
  )
}
