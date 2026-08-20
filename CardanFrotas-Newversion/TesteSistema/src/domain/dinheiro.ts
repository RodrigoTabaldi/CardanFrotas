/**
 * Dinheiro em centavos inteiros.
 *
 * Os módulos antigos (`Despesa.valor`, `Rota.valorFrete`) guardam reais em
 * `number` e continuam como estão — não é papel deste arquivo migrá-los.
 * Todo módulo novo trabalha em centavos, e a conversão acontece só na
 * fronteira, via `deReais`/`paraReais`.
 */

/** Valor monetário em centavos. Sempre inteiro. */
export type Centavos = number

export class ValorMonetarioInvalido extends Error {
  constructor(valor: number) {
    super(`Valor monetário deve ser inteiro em centavos; recebido ${valor}`)
    this.name = 'ValorMonetarioInvalido'
  }
}

export function assertCentavos(valor: number): asserts valor is Centavos {
  if (!Number.isInteger(valor)) throw new ValorMonetarioInvalido(valor)
}

/**
 * Arredondamento bancário (half-to-even).
 *
 * O `Math.round` do JS empata sempre para cima, o que enviesa somatórios de
 * rateio para maior — num CPK com dezenas de rubricas o erro acumula e a
 * conta não fecha com o razão. Half-to-even distribui os empates.
 */
export function arredondarBancario(valor: number, casas = 0): number {
  if (!Number.isFinite(valor)) return 0

  const fator = 10 ** casas
  const escalado = valor * fator
  const piso = Math.floor(escalado)
  const resto = escalado - piso

  // Tolerância para o erro de ponto flutuante: 2.675 * 100 vira 267.49999…
  const EPSILON = 1e-9

  let resultado: number
  if (Math.abs(resto - 0.5) < EPSILON) {
    resultado = piso % 2 === 0 ? piso : piso + 1
  } else {
    resultado = Math.round(escalado)
  }

  // `|| 0` elimina o -0, que serializa como "-0" em JSON
  return resultado / fator || 0
}

/** Arredonda para centavos inteiros usando half-to-even. */
export function centavos(valor: number): Centavos {
  return arredondarBancario(valor, 0)
}

export function deReais(reais: number): Centavos {
  return centavos(reais * 100)
}

export function paraReais(valor: Centavos): number {
  return valor / 100
}

export function formatarCentavos(valor: Centavos): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    paraReais(valor),
  )
}

/**
 * Rateia um total em centavos entre pesos, sem perder nem criar centavo.
 * A sobra da divisão é distribuída nos maiores restos (método de Hamilton),
 * então a soma das partes é sempre exatamente o total.
 */
export function ratear(total: Centavos, pesos: number[]): Centavos[] {
  const somaPesos = pesos.reduce((a, p) => a + p, 0)
  if (somaPesos <= 0) return pesos.map(() => 0)

  const brutos = pesos.map((p) => (total * p) / somaPesos)
  const pisos = brutos.map((b) => Math.floor(b))
  let sobra = total - pisos.reduce((a, p) => a + p, 0)

  const ordemPorResto = brutos
    .map((b, i) => ({ i, resto: b - Math.floor(b) }))
    .sort((a, b) => b.resto - a.resto)

  const resultado = [...pisos]
  for (const { i } of ordemPorResto) {
    if (sobra <= 0) break
    resultado[i] += 1
    sobra -= 1
  }

  return resultado
}

/** Mediana de uma lista numérica. Devolve 0 para lista vazia. */
export function mediana(valores: number[]): number {
  if (valores.length === 0) return 0
  const ordenado = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenado.length / 2)
  return ordenado.length % 2 === 0
    ? (ordenado[meio - 1] + ordenado[meio]) / 2
    : ordenado[meio]
}
