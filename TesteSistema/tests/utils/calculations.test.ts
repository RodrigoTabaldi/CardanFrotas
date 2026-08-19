import { describe, expect, it } from 'vitest'
import {
  calcularAutonomia,
  calcularConsumo,
  calcularDirecao,
  calcularDistancia,
  calcularETA,
  calcularMPL,
  calcularProgresso,
  calcularRentabilidade,
  calcularUtilizacaoFrota,
  calcularVariacao,
  projetarCusto,
} from '@/utils/calculations'

describe('calcularRentabilidade', () => {
  it('calcula lucro, margem e indicadores por km', () => {
    // Cenário do briefing: receita 1000, combustível 200, pedágio 50
    const r = calcularRentabilidade(1000, [200, 50], 500)

    expect(r.despesaTotal).toBe(250)
    expect(r.lucroBruto).toBe(750)
    expect(r.margem).toBe(75)
    expect(r.custoPorKm).toBe(0.5)
    expect(r.receitaPorKm).toBe(2)
    expect(r.lucroPorKm).toBe(1.5)
  })

  it('reconhece prejuízo quando a despesa supera a receita', () => {
    const r = calcularRentabilidade(800, [500, 450], 400)
    expect(r.lucroBruto).toBe(-150)
    expect(r.margem).toBeCloseTo(-18.75, 2)
  })

  it('não divide por zero quando não há receita nem distância', () => {
    const r = calcularRentabilidade(0, [], 0)
    expect(r.margem).toBe(0)
    expect(r.custoPorKm).toBe(0)
    expect(Number.isFinite(r.receitaPorKm)).toBe(true)
  })
})

describe('calcularConsumo', () => {
  it('converte litros e odômetro em L/100km', () => {
    // 40 L em 100 km → 40 L/100km
    expect(calcularConsumo(40, 1000, 1100)).toBe(40)
    expect(calcularConsumo(150, 10000, 10500)).toBe(30)
  })

  it('devolve zero para leituras inconsistentes', () => {
    expect(calcularConsumo(40, 1100, 1000)).toBe(0)
    expect(calcularConsumo(0, 1000, 1100)).toBe(0)
    expect(calcularConsumo(40, 1000, 1000)).toBe(0)
  })
})

describe('calcularAutonomia', () => {
  it('devolve km por litro', () => {
    expect(calcularAutonomia(100, 250)).toBe(2.5)
  })

  it('devolve zero sem litros', () => {
    expect(calcularAutonomia(0, 250)).toBe(0)
  })
})

describe('calcularMPL', () => {
  it('pondera pelo volume, não pela média simples dos preços', () => {
    const mpl = calcularMPL([
      { litros: 100, valorTotal: 600 }, // R$ 6,00/L
      { litros: 300, valorTotal: 2100 }, // R$ 7,00/L
    ])
    // Média simples daria 6,50; ponderada dá 6,75
    expect(mpl).toBe(6.75)
  })

  it('devolve zero sem abastecimentos', () => {
    expect(calcularMPL([])).toBe(0)
  })
})

describe('calcularVariacao', () => {
  it('calcula a variação percentual', () => {
    expect(calcularVariacao(120, 100)).toBe(20)
    expect(calcularVariacao(80, 100)).toBe(-20)
  })

  it('evita Infinity quando a base é zero', () => {
    expect(calcularVariacao(50, 0)).toBe(100)
    expect(calcularVariacao(0, 0)).toBe(0)
  })

  it('trata base negativa pelo valor absoluto', () => {
    expect(calcularVariacao(-50, -100)).toBe(50)
  })
})

describe('calcularDistancia', () => {
  it('aproxima a distância São Paulo → Rio de Janeiro', () => {
    const km = calcularDistancia(-23.5505, -46.6333, -22.9068, -43.1729)
    // ~357 km em linha reta
    expect(km).toBeGreaterThan(350)
    expect(km).toBeLessThan(365)
  })

  it('devolve zero para o mesmo ponto', () => {
    expect(calcularDistancia(-23.55, -46.63, -23.55, -46.63)).toBe(0)
  })
})

describe('calcularDirecao', () => {
  it('devolve norte ao subir na latitude', () => {
    expect(Math.round(calcularDirecao(-23, -46, -22, -46))).toBe(0)
  })

  it('devolve leste ao subir na longitude', () => {
    expect(Math.round(calcularDirecao(0, -46, 0, -45))).toBe(90)
  })
})

describe('calcularETA', () => {
  it('projeta a chegada pela velocidade média', () => {
    const agora = new Date('2026-07-28T10:00:00Z')
    const eta = calcularETA(120, 60, agora)
    expect(eta.toISOString()).toBe('2026-07-28T12:00:00.000Z')
  })

  it('usa velocidade de estrada quando o veículo está parado', () => {
    const agora = new Date('2026-07-28T10:00:00Z')
    const eta = calcularETA(62, 0, agora)
    // 62 km a 60 km/h assumidos ≈ 1h02
    expect(eta.getTime()).toBeGreaterThan(agora.getTime())
    expect(Number.isFinite(eta.getTime())).toBe(true)
  })
})

describe('calcularProgresso', () => {
  it('devolve o percentual percorrido', () => {
    expect(calcularProgresso(50, 200)).toBe(25)
  })

  it('limita entre 0 e 100', () => {
    expect(calcularProgresso(300, 200)).toBe(100)
    expect(calcularProgresso(-10, 200)).toBe(0)
    expect(calcularProgresso(10, 0)).toBe(0)
  })
})

describe('calcularUtilizacaoFrota', () => {
  it('calcula a taxa sobre os veículos disponíveis', () => {
    expect(calcularUtilizacaoFrota(30, 40)).toBe(75)
  })

  it('não passa de 100% nem divide por zero', () => {
    expect(calcularUtilizacaoFrota(50, 40)).toBe(100)
    expect(calcularUtilizacaoFrota(5, 0)).toBe(0)
  })
})

describe('projetarCusto', () => {
  it('projeta o próximo ponto de uma série crescente', () => {
    expect(projetarCusto([100, 200, 300, 400])).toBeCloseTo(500, 5)
  })

  it('devolve o próprio valor quando há um único ponto', () => {
    expect(projetarCusto([420])).toBe(420)
  })

  it('devolve zero para série vazia', () => {
    expect(projetarCusto([])).toBe(0)
  })

  it('nunca projeta custo negativo', () => {
    expect(projetarCusto([500, 300, 100])).toBeGreaterThanOrEqual(0)
  })
})
