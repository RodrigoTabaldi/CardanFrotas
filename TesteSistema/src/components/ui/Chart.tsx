import { useMemo, type ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ComposedChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { cn } from '@/utils/cn'
import { formatarMoedaCompacta, formatarMoeda, formatarNumero, formatarPercentual } from '@/utils/formatters'

/**
 * Wrappers de gráfico do FleetTrack.
 *
 * Regras que os gráficos deste produto seguem:
 *  · a paleta vem dos tokens `--chart-*`, que já são retematizados no dark mode
 *  · o eixo Y usa notação compacta (R$ 78 mil), porque um gestor lê a ordem
 *    de grandeza, não o centavo — o valor exato aparece no tooltip
 *  · grade só na horizontal: linhas verticais competem com as próprias séries
 *  · a animação de entrada roda uma vez, em 600ms; atualizações de dados
 *    fazem morph, sem redesenhar do zero
 */

export const CORES_GRAFICO = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
] as const

const eixoBase = {
  stroke: 'var(--chart-axis)',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const

type Formato = 'moeda' | 'numero' | 'percentual'

function formatarValor(valor: number, formato: Formato = 'numero'): string {
  if (formato === 'moeda') return formatarMoeda(valor)
  if (formato === 'percentual') return formatarPercentual(valor)
  return formatarNumero(valor)
}

function formatarEixo(valor: number, formato: Formato = 'numero'): string {
  if (formato === 'moeda') return formatarMoedaCompacta(valor)
  if (formato === 'percentual') return `${valor}%`
  return valor >= 1000 ? `${(valor / 1000).toFixed(0)}k` : String(valor)
}

interface TooltipCustomizadoProps {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string; dataKey: string }>
  label?: string
  formato?: Formato
}

function TooltipCustomizado({ active, payload, label, formato }: TooltipCustomizadoProps) {
  if (!active || !payload?.length) return null

  return (
    <div className="animate-scale-in rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 shadow-[var(--shadow-lg)]">
      {label && <p className="mb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">{label}</p>}
      <div className="space-y-1">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center gap-2 text-[13px]">
            <span
              className="size-2 shrink-0 rounded-[2px]"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span className="text-[var(--color-text-secondary)]">{item.name}</span>
            <span className="tabular ml-auto font-medium">{formatarValor(item.value, formato)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ==========================================================================
   Contêiner
   ========================================================================== */
export interface ChartContainerProps {
  titulo?: string
  descricao?: string
  acao?: ReactNode
  altura?: number
  children: ReactNode
  className?: string
}

export function ChartContainer({
  titulo,
  descricao,
  acao,
  altura = 280,
  children,
  className,
}: ChartContainerProps) {
  return (
    <div className={cn('flex flex-col', className)}>
      {(titulo || acao) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            {titulo && <h3 className="font-display text-base font-semibold tracking-tight">{titulo}</h3>}
            {descricao && (
              <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">{descricao}</p>
            )}
          </div>
          {acao}
        </div>
      )}
      <div style={{ height: altura }} className="w-full">
        {children}
      </div>
    </div>
  )
}

/* ==========================================================================
   Linha — séries temporais (receita × despesa × lucro)
   ========================================================================== */
export interface SerieConfig {
  chave: string
  rotulo: string
  cor: string
  /** Preenche a área abaixo da linha — reserve para a série principal. */
  area?: boolean
  tracejada?: boolean
}

/**
 * Genérico em `T` de propósito: os gráficos recebem os próprios tipos do
 * domínio (SerieTemporal, CustoPorCategoria) sem exigir index signature
 * nem `as any` na chamada.
 */
export interface LineChartProps<T extends object> {
  dados: readonly T[]
  eixoX: keyof T & string
  series: SerieConfig[]
  formato?: Formato
  mostrarLegenda?: boolean
}

export function GraficoLinha<T extends object>({
  dados,
  eixoX,
  series,
  formato = 'moeda',
  mostrarLegenda = true,
}: LineChartProps<T>) {
  // Recharts só aceita <Area> como filho gráfico do AreaChart e <Line> como
  // filho do LineChart — misturar os dois num só faz o outro sumir sem erro.
  // Quando há área E linha, o contêiner tem de ser o ComposedChart.
  const temArea = series.some((s) => s.area)
  const temLinha = series.some((s) => !s.area)
  const Grafico = temArea && temLinha ? ComposedChart : temArea ? AreaChart : LineChart

  return (
    <ResponsiveContainer width="100%" height="100%">
      <Grafico data={dados as T[]} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          {series
            .filter((s) => s.area)
            .map((s) => (
              <linearGradient key={s.chave} id={`gradiente-${s.chave}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.cor} stopOpacity={0.24} />
                <stop offset="100%" stopColor={s.cor} stopOpacity={0} />
              </linearGradient>
            ))}
        </defs>

        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
        <XAxis dataKey={eixoX} {...eixoBase} dy={4} />
        <YAxis {...eixoBase} tickFormatter={(v: number) => formatarEixo(v, formato)} width={64} />
        <Tooltip content={<TooltipCustomizado formato={formato} />} cursor={{ stroke: 'var(--chart-grid)' }} />

        {mostrarLegenda && (
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            formatter={(valor) => (
              <span style={{ color: 'var(--color-text-secondary)' }}>{valor}</span>
            )}
          />
        )}

        {series.map((s, i) =>
          s.area ? (
            <Area
              key={s.chave}
              type="monotone"
              dataKey={s.chave}
              name={s.rotulo}
              stroke={s.cor}
              strokeWidth={2}
              fill={`url(#gradiente-${s.chave})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
              animationDuration={600}
              animationBegin={i * 80}
              animationEasing="ease-in-out"
            />
          ) : (
            <Line
              key={s.chave}
              type="monotone"
              dataKey={s.chave}
              name={s.rotulo}
              stroke={s.cor}
              strokeWidth={2}
              strokeDasharray={s.tracejada ? '5 5' : undefined}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
              animationDuration={600}
              animationBegin={i * 80}
              animationEasing="ease-in-out"
            />
          ),
        )}
      </Grafico>
    </ResponsiveContainer>
  )
}

/* ==========================================================================
   Barras — comparativos e rankings
   ========================================================================== */
export interface BarChartProps<T extends object> {
  dados: readonly T[]
  eixoX: keyof T & string
  series: SerieConfig[]
  formato?: Formato
  horizontal?: boolean
  mostrarLegenda?: boolean
}

export function GraficoBarras<T extends object>({
  dados,
  eixoX,
  series,
  formato = 'moeda',
  horizontal = false,
  mostrarLegenda = false,
}: BarChartProps<T>) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={dados as T[]}
        layout={horizontal ? 'vertical' : 'horizontal'}
        margin={{ top: 8, right: 12, left: horizontal ? 8 : -12, bottom: 0 }}
        barCategoryGap={horizontal ? '22%' : '28%'}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--chart-grid)"
          vertical={horizontal}
          horizontal={!horizontal}
        />

        {horizontal ? (
          <>
            <XAxis type="number" {...eixoBase} tickFormatter={(v: number) => formatarEixo(v, formato)} />
            <YAxis type="category" dataKey={eixoX} {...eixoBase} width={130} />
          </>
        ) : (
          <>
            <XAxis dataKey={eixoX} {...eixoBase} dy={4} />
            <YAxis {...eixoBase} tickFormatter={(v: number) => formatarEixo(v, formato)} width={64} />
          </>
        )}

        <Tooltip
          content={<TooltipCustomizado formato={formato} />}
          cursor={{ fill: 'var(--color-surface-hover)', opacity: 0.6 }}
        />

        {mostrarLegenda && (
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        )}

        {series.map((s, i) => (
          <Bar
            key={s.chave}
            dataKey={s.chave}
            name={s.rotulo}
            fill={s.cor}
            radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            animationDuration={600}
            animationBegin={i * 80}
            animationEasing="ease-out"
            maxBarSize={horizontal ? 22 : 48}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

/* ==========================================================================
   Rosca — composição de custos
   ========================================================================== */
export interface PieChartProps {
  dados: Array<{ nome: string; valor: number }>
  formato?: Formato
  /** Texto exibido no miolo — normalmente o total. */
  centro?: { rotulo: string; valor: string }
}

/**
 * Além de seis fatias as cores deixam de ser distinguíveis e a rampa começa a
 * se repetir. A cauda vira uma fatia "Outros" — o gráfico continua honesto,
 * e o detalhe fica na tabela, que é onde ele é útil.
 */
const MAX_FATIAS = 6

function agruparCauda(dados: Array<{ nome: string; valor: number }>) {
  const ordenados = [...dados].sort((a, b) => b.valor - a.valor)
  if (ordenados.length <= MAX_FATIAS) return ordenados

  const principais = ordenados.slice(0, MAX_FATIAS - 1)
  const resto = ordenados.slice(MAX_FATIAS - 1)
  return [...principais, { nome: 'Outros', valor: resto.reduce((a, c) => a + c.valor, 0) }]
}

export function GraficoRosca({ dados, formato = 'moeda', centro }: PieChartProps) {
  // Fatias ordenadas: a maior primeiro, começando às 12h, como se lê um relógio
  const ordenados = useMemo(() => agruparCauda(dados), [dados])

  return (
    <div className="relative h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={ordenados}
            dataKey="valor"
            nameKey="nome"
            cx="50%"
            cy="50%"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={2}
            startAngle={90}
            endAngle={-270}
            animationDuration={600}
            animationEasing="ease-out"
            stroke="var(--color-surface)"
            strokeWidth={2}
          >
            {ordenados.map((_, i) => (
              <Cell key={i} fill={CORES_GRAFICO[i % CORES_GRAFICO.length]} />
            ))}
          </Pie>
          <Tooltip content={<TooltipCustomizado formato={formato} />} />
        </PieChart>
      </ResponsiveContainer>

      {centro && (
        // O miolo da rosca é estreito: só cabe o valor abreviado. O exato vive
        // na legenda, onde há linha inteira para ele.
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[26%] text-center">
          <span className="text-[12px] text-[var(--color-text-muted)]">{centro.rotulo}</span>
          <span className="tabular font-display text-lg font-semibold leading-tight">
            {centro.valor}
          </span>
        </div>
      )}
    </div>
  )
}

/** Legenda externa — mais legível que rótulos sobre as fatias. */
export function LegendaRosca({
  dados,
  formato = 'moeda',
}: {
  dados: Array<{ nome: string; valor: number; percentual?: number }>
  formato?: Formato
}) {
  // A legenda espelha o agrupamento do gráfico, senão cor e rótulo divergem
  const ordenados = agruparCauda(dados).map((fatia) => ({
    ...fatia,
    percentual: dados.find((d) => d.nome === fatia.nome)?.percentual,
  }))

  return (
    <ul className="space-y-2">
      {ordenados.map((item, i) => (
        <li key={item.nome} className="flex items-center gap-2.5 text-[13px]">
          <span
            className="size-2.5 shrink-0 rounded-[3px]"
            style={{ backgroundColor: CORES_GRAFICO[i % CORES_GRAFICO.length] }}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate text-[var(--color-text-secondary)]">{item.nome}</span>
          {item.percentual !== undefined && (
            <span className="tabular text-[var(--color-text-muted)]">
              {item.percentual.toFixed(0)}%
            </span>
          )}
          <span className="tabular font-medium">{formatarValor(item.valor, formato)}</span>
        </li>
      ))}
    </ul>
  )
}
