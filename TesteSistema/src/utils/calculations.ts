import type { Despesa } from '@/types/despesa.types'

/**
 * Núcleo financeiro do produto. Estas funções decidem se uma rota deu lucro,
 * então são puras, testadas, e nunca dependem de estado de UI.
 */

export interface ResultadoRentabilidade {
  receita: number
  despesaTotal: number
  lucroBruto: number
  /** % sobre a receita */
  margem: number
  /** R$ por km rodado */
  custoPorKm: number
  receitaPorKm: number
  lucroPorKm: number
}

export function calcularRentabilidade(
  receita: number,
  despesas: number[],
  distanciaKm: number,
): ResultadoRentabilidade {
  const despesaTotal = despesas.reduce((acc, d) => acc + d, 0)
  const lucroBruto = receita - despesaTotal
  return {
    receita,
    despesaTotal,
    lucroBruto,
    margem: receita > 0 ? (lucroBruto / receita) * 100 : 0,
    custoPorKm: distanciaKm > 0 ? despesaTotal / distanciaKm : 0,
    receitaPorKm: distanciaKm > 0 ? receita / distanciaKm : 0,
    lucroPorKm: distanciaKm > 0 ? lucroBruto / distanciaKm : 0,
  }
}

/** Consumo em L/100km entre duas leituras de odômetro. */
export function calcularConsumo(
  litros: number,
  odometroAntes: number,
  odometroDepois: number,
): number {
  const km = odometroDepois - odometroAntes
  if (km <= 0 || litros <= 0) return 0
  return (litros / km) * 100
}

/** km/L — como o motorista pensa, ao contrário do L/100km do gestor. */
export function calcularAutonomia(litros: number, kmRodados: number): number {
  if (litros <= 0) return 0
  return kmRodados / litros
}

/** Média ponderada do preço do litro no período (MPL). */
export function calcularMPL(abastecimentos: Array<{ litros: number; valorTotal: number }>): number {
  const totalLitros = abastecimentos.reduce((acc, a) => acc + a.litros, 0)
  const totalValor = abastecimentos.reduce((acc, a) => acc + a.valorTotal, 0)
  return totalLitros > 0 ? totalValor / totalLitros : 0
}

/**
 * Variação percentual contra o período anterior.
 * Base zero não tem variação definida — devolvemos 0 em vez de Infinity,
 * porque um KPI mostrando "∞%" é pior que um mostrando "—".
 */
export function calcularVariacao(atual: number, anterior: number): number {
  if (anterior === 0) return atual === 0 ? 0 : 100
  return ((atual - anterior) / Math.abs(anterior)) * 100
}

/** Distância em km entre dois pontos (Haversine). */
export function calcularDistancia(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371
  const rad = (g: number) => (g * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** Rumo em graus (0 = norte) — usado para girar o ícone do caminhão no mapa. */
export function calcularDirecao(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (g: number) => (g * Math.PI) / 180
  const dLng = rad(lng2 - lng1)
  const y = Math.sin(dLng) * Math.cos(rad(lat2))
  const x =
    Math.cos(rad(lat1)) * Math.sin(rad(lat2)) -
    Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(dLng)
  return (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360
}

/** ETA a partir da distância restante e da velocidade média. */
export function calcularETA(
  distanciaRestanteKm: number,
  velocidadeMediaKmh: number,
  agora: Date = new Date(),
): Date {
  // Veículo parado: assume a velocidade média de estrada para não devolver Infinity
  const velocidade = velocidadeMediaKmh > 5 ? velocidadeMediaKmh : 60
  const horas = distanciaRestanteKm / velocidade
  return new Date(agora.getTime() + horas * 3600 * 1000)
}

export function calcularProgresso(percorrido: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.max(0, (percorrido / total) * 100))
}

export function agruparDespesasPorCategoria(
  despesas: Despesa[],
): Array<{ categoria: string; valor: number; percentual: number }> {
  const total = despesas.reduce((acc, d) => acc + d.valor, 0)
  const mapa = new Map<string, number>()
  for (const d of despesas) {
    mapa.set(d.categoria, (mapa.get(d.categoria) ?? 0) + d.valor)
  }
  return Array.from(mapa, ([categoria, valor]) => ({
    categoria,
    valor,
    percentual: total > 0 ? (valor / total) * 100 : 0,
  })).sort((a, b) => b.valor - a.valor)
}

/**
 * Taxa de utilização da frota: veículos rodando sobre veículos disponíveis.
 * Veículos em manutenção ou sucateados saem do denominador — cobrar
 * utilização de um caminhão parado na oficina distorce o indicador.
 */
export function calcularUtilizacaoFrota(
  emOperacao: number,
  ativos: number,
): number {
  if (ativos <= 0) return 0
  return Math.min(100, (emOperacao / ativos) * 100)
}

/**
 * Projeção linear simples de custo com base na tendência recente.
 * É a base do card de forecast — deliberadamente transparente, não um modelo
 * opaco. Substituir por regressão do backend quando houver histórico real.
 */
export function projetarCusto(historico: number[], periodosAFrente = 1): number {
  if (historico.length === 0) return 0
  if (historico.length === 1) return historico[0]

  const n = historico.length
  const somaX = (n * (n - 1)) / 2
  const somaY = historico.reduce((a, b) => a + b, 0)
  const somaXY = historico.reduce((acc, y, x) => acc + x * y, 0)
  const somaX2 = historico.reduce((acc, _, x) => acc + x * x, 0)

  const denominador = n * somaX2 - somaX * somaX
  if (denominador === 0) return somaY / n

  const inclinacao = (n * somaXY - somaX * somaY) / denominador
  const intercepto = (somaY - inclinacao * somaX) / n
  return Math.max(0, intercepto + inclinacao * (n - 1 + periodosAFrente))
}
