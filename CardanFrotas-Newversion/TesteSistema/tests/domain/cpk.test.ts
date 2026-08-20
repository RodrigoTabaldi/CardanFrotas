import { describe, expect, it } from 'vitest'
import { calcularCPK, TenantDivergente } from '@/domain/cpk/calcularCPK'
import type { DadosCPK, ParametrosFixosVeiculo } from '@/domain/cpk/tipos'
import { arredondarBancario, centavos, deReais, ratear } from '@/domain/dinheiro'
import {
  competenciaDe,
  competenciaFechada,
  limitesDaCompetencia,
  resolverCPKDaCompetencia,
  type RepositorioSnapshotCPK,
} from '@/domain/cpk/snapshot'

const TENANT = 'tenant-a'
const OUTRO_TENANT = 'tenant-b'
const VEICULO = 'veic-001'

/* Janeiro de 2026 inteiro: 31 dias, para o rateio de fixos ser conferível. */
const INICIO = '2026-01-01T00:00:00.000Z'
const FIM = '2026-01-31T23:59:59.999Z'

function parametros(over: Partial<ParametrosFixosVeiculo> = {}): ParametrosFixosVeiculo {
  return {
    tenantId: TENANT,
    veiculoId: VEICULO,
    tipoVeiculo: 'seco',
    valorAquisicaoCentavos: deReais(600_000), // R$ 600.000
    valorResidualCentavos: deReais(120_000), // R$ 120.000
    vidaUtilMeses: 120, // depreciação de R$ 4.000/mês
    ipvaAnualCentavos: deReais(9_000), // R$ 750/mês
    licenciamentoAnualCentavos: deReais(240), // R$ 20/mês
    seguroMensalCentavos: deReais(3_000),
    salarioEncargosMensalCentavos: deReais(8_840),
    valorAtualCentavos: deReais(480_000),
    taxaCustoCapitalAnual: 0.12, // R$ 4.800/mês
    ...over,
  }
}

function dados(over: Partial<DadosCPK> = {}): DadosCPK {
  return {
    parametros: parametros(),
    lancamentos: [
      { tenantId: TENANT, veiculoId: VEICULO, categoria: 'combustivel', valorCentavos: deReais(21_000), data: '2026-01-10T12:00:00.000Z' },
      { tenantId: TENANT, veiculoId: VEICULO, categoria: 'pedagio', valorCentavos: deReais(3_200), data: '2026-01-12T12:00:00.000Z' },
      { tenantId: TENANT, veiculoId: VEICULO, categoria: 'arla', valorCentavos: deReais(800), data: '2026-01-14T12:00:00.000Z' },
      { tenantId: TENANT, veiculoId: VEICULO, categoria: 'corretiva', valorCentavos: deReais(2_400), data: '2026-01-20T12:00:00.000Z' },
    ],
    pneus: [
      {
        tenantId: TENANT,
        veiculoId: VEICULO,
        valorCentavos: deReais(22_000),
        vidaUtilKm: 110_000, // R$ 0,20 por km
        kmInstalacao: 300_000,
        dataInstalacao: '2025-06-01T00:00:00.000Z',
      },
    ],
    leituras: [
      { tenantId: TENANT, veiculoId: VEICULO, km: 400_000, data: '2026-01-01T06:00:00.000Z' },
      { tenantId: TENANT, veiculoId: VEICULO, km: 410_000, data: '2026-01-31T18:00:00.000Z' },
    ],
    cpkFrotaMesmoTipo: [],
    ...over,
  }
}

describe('arredondamento bancário', () => {
  it('empata para o par, e não sempre para cima', () => {
    expect(arredondarBancario(2.5)).toBe(2)
    expect(arredondarBancario(3.5)).toBe(4)
    expect(arredondarBancario(-2.5)).toBe(-2)
    expect(arredondarBancario(-3.5)).toBe(-4)
  })

  it('não é enganado pelo erro de ponto flutuante', () => {
    // 2.675 * 100 dá 267.49999999999997 em IEEE-754
    expect(arredondarBancario(2.675, 2)).toBe(2.68)
    expect(centavos(1.005 * 100)).toBe(100)
  })

  it('não devolve -0', () => {
    expect(Object.is(arredondarBancario(-0.4), 0)).toBe(true)
  })
})

describe('rateio sem perda de centavo', () => {
  it('a soma das partes é exatamente o total', () => {
    const partes = ratear(100, [1, 1, 1])
    expect(partes.reduce((a, b) => a + b, 0)).toBe(100)
    expect(partes).toEqual([34, 33, 33])
  })

  it('devolve zeros quando não há pesos', () => {
    expect(ratear(500, [0, 0])).toEqual([0, 0])
  })
})

describe('calcularCPK — caminho feliz', () => {
  const r = calcularCPK(VEICULO, INICIO, FIM, dados())

  it('mede o km pelo intervalo das leituras do período', () => {
    expect(r.kmRodado).toBe(10_000)
  })

  it('rateia os fixos pela fração do mês', () => {
    // 31 dias / 30.436875 ≈ 1.0185 mês
    // (4000 + 750 + 20 + 3000 + 8840 + 4800) * 1.0185 ≈ R$ 21.833
    const fixo = r.custoFixoCentavos
    expect(fixo).toBeGreaterThan(deReais(21_700))
    expect(fixo).toBeLessThan(deReais(21_950))
  })

  it('rateia o pneu por vida útil, não pela nota de compra', () => {
    const pneu = r.breakdown.find((b) => b.categoria === 'pneu')!
    // R$ 22.000 / 110.000 km = R$ 0,20/km × 10.000 km = R$ 2.000
    expect(pneu.custoCentavos).toBe(deReais(2_000))
  })

  it('soma variáveis lançados no período', () => {
    // 21.000 + 3.200 + 800 + 2.400 + 2.000 (pneu) = R$ 29.400
    expect(r.custoVariavelCentavos).toBe(deReais(29_400))
  })

  it('cpk_total é a soma exata de fixo e variável', () => {
    expect(r.custoTotalCentavos).toBe(r.custoFixoCentavos + r.custoVariavelCentavos)
    expect(r.cpkTotal).toBeCloseTo(
      arredondarBancario(r.custoTotalCentavos / r.kmRodado, 2),
      2,
    )
  })

  it('o breakdown fecha 100% e vem ordenado por peso', () => {
    const soma = r.breakdown.reduce((a, b) => a + b.custoCentavos, 0)
    expect(soma).toBe(r.custoTotalCentavos)

    const percentuais = r.breakdown.reduce((a, b) => a + b.percentual, 0)
    expect(percentuais).toBeGreaterThan(99);
    expect(percentuais).toBeLessThan(101)

    const custos = r.breakdown.map((b) => b.custoCentavos)
    expect([...custos].sort((a, b) => b - a)).toEqual(custos)
  })

  it('classifica cada categoria na natureza certa', () => {
    expect(r.breakdown.find((b) => b.categoria === 'combustivel')!.natureza).toBe('variavel')
    expect(r.breakdown.find((b) => b.categoria === 'depreciacao')!.natureza).toBe('fixo')
  })
})

describe('calcularCPK — desvio contra a frota', () => {
  it('mede o desvio percentual contra a mediana do mesmo tipo', () => {
    const r = calcularCPK(VEICULO, INICIO, FIM, dados({ cpkFrotaMesmoTipo: [400, 500, 600] }))
    expect(r.medianaFrotaCpk).toBe(500)
    expect(r.desvioMedianaPercentual).toBeCloseTo(((r.cpkTotal - 500) / 500) * 100, 1)
  })

  it('sem comparáveis, o desvio é null e não zero', () => {
    const r = calcularCPK(VEICULO, INICIO, FIM, dados({ cpkFrotaMesmoTipo: [] }))
    expect(r.desvioMedianaPercentual).toBeNull()
    expect(r.medianaFrotaCpk).toBeNull()
  })

  it('ignora CPK zerado ou inválido de pares sem quilometragem', () => {
    const r = calcularCPK(VEICULO, INICIO, FIM, dados({ cpkFrotaMesmoTipo: [0, NaN, 500] }))
    expect(r.medianaFrotaCpk).toBe(500)
  })
})

describe('calcularCPK — bordas', () => {
  it('veículo parado não vira CPK infinito', () => {
    const r = calcularCPK(
      VEICULO,
      INICIO,
      FIM,
      dados({
        leituras: [{ tenantId: TENANT, veiculoId: VEICULO, km: 400_000, data: '2026-01-05T00:00:00.000Z' }],
      }),
    )

    expect(r.semQuilometragem).toBe(true)
    expect(r.kmRodado).toBe(0)
    expect(r.cpkTotal).toBe(0)
    expect(Number.isFinite(r.cpkTotal)).toBe(true)
    // O custo fixo continua existindo — é esse o ponto do indicador
    expect(r.custoFixoCentavos).toBeGreaterThan(0)
    expect(r.desvioMedianaPercentual).toBeNull()
  })

  it('hodômetro retrocedendo não gera km negativo', () => {
    const r = calcularCPK(
      VEICULO,
      INICIO,
      FIM,
      dados({
        leituras: [
          { tenantId: TENANT, veiculoId: VEICULO, km: 410_000, data: '2026-01-02T00:00:00.000Z' },
          { tenantId: TENANT, veiculoId: VEICULO, km: 400_000, data: '2026-01-28T00:00:00.000Z' },
        ],
      }),
    )
    expect(r.kmRodado).toBe(0)
  })

  it('ignora lançamento fora do período', () => {
    const r = calcularCPK(
      VEICULO,
      INICIO,
      FIM,
      dados({
        lancamentos: [
          { tenantId: TENANT, veiculoId: VEICULO, categoria: 'combustivel', valorCentavos: deReais(9_999), data: '2025-12-20T00:00:00.000Z' },
        ],
      }),
    )
    expect(r.breakdown.find((b) => b.categoria === 'combustivel')!.custoCentavos).toBe(0)
  })

  it('ignora lançamento de outro veículo', () => {
    const r = calcularCPK(
      VEICULO,
      INICIO,
      FIM,
      dados({
        lancamentos: [
          { tenantId: TENANT, veiculoId: 'veic-999', categoria: 'combustivel', valorCentavos: deReais(9_999), data: '2026-01-10T00:00:00.000Z' },
        ],
      }),
    )
    expect(r.breakdown.find((b) => b.categoria === 'combustivel')!.custoCentavos).toBe(0)
  })

  it('recusa dado de outro tenant em vez de somá-lo', () => {
    expect(() =>
      calcularCPK(
        VEICULO,
        INICIO,
        FIM,
        dados({
          lancamentos: [
            { tenantId: OUTRO_TENANT, veiculoId: VEICULO, categoria: 'combustivel', valorCentavos: deReais(50_000), data: '2026-01-10T00:00:00.000Z' },
          ],
        }),
      ),
    ).toThrow(TenantDivergente)
  })

  it('recusa parâmetros de outro veículo', () => {
    expect(() => calcularCPK('veic-999', INICIO, FIM, dados())).toThrow(/veic-999/)
  })

  it('vida útil zerada não divide por zero', () => {
    const r = calcularCPK(
      VEICULO,
      INICIO,
      FIM,
      dados({ parametros: parametros({ vidaUtilMeses: 0 }) }),
    )
    expect(Number.isFinite(r.custoFixoCentavos)).toBe(true)
    expect(r.breakdown.find((b) => b.categoria === 'depreciacao')!.custoCentavos).toBe(0)
  })

  it('período de um dia rateia proporcionalmente, não o mês cheio', () => {
    const umDia = calcularCPK(VEICULO, '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z', dados())
    const mesCheio = calcularCPK(VEICULO, INICIO, FIM, dados())
    expect(umDia.custoFixoCentavos).toBeLessThan(mesCheio.custoFixoCentavos / 25)
  })
})

describe('snapshot mensal', () => {
  it('deriva competência e limites do mês', () => {
    expect(competenciaDe('2026-01-17T10:00:00.000Z')).toBe('2026-01-01')
    const { inicio, fim } = limitesDaCompetencia('2026-02-01')
    expect(inicio).toBe('2026-02-01T00:00:00.000Z')
    expect(fim).toBe('2026-02-28T23:59:59.999Z')
  })

  it('mês corrente não é considerado fechado', () => {
    const agora = new Date('2026-03-15T00:00:00.000Z')
    expect(competenciaFechada('2026-03-01', agora)).toBe(false)
    expect(competenciaFechada('2026-02-01', agora)).toBe(true)
  })

  function repositorioFake() {
    const store = new Map<string, ReturnType<typeof calcularCPK>>()
    let gravacoes = 0
    const repo: RepositorioSnapshotCPK = {
      async buscar(t, v, c) {
        return store.get(`${t}:${v}:${c}`) ?? null
      },
      async salvar(s) {
        gravacoes += 1
        store.set(`${s.tenantId}:${s.veiculoId}:${competenciaDe(s.inicio)}`, s)
      },
      listarPorCompetencia: async () => [],
    }
    return { repo, gravacoes: () => gravacoes }
  }

  it('mês fechado grava uma vez e depois serve do snapshot', async () => {
    const { repo, gravacoes } = repositorioFake()
    const agora = new Date('2026-03-15T00:00:00.000Z')
    let calculos = 0

    const calcular = async (inicio: string, fim: string) => {
      calculos += 1
      return calcularCPK(VEICULO, inicio, fim, dados())
    }

    const opcoes = {
      tenantId: TENANT,
      veiculoId: VEICULO,
      competencia: '2026-01-01',
      repositorio: repo,
      calcular,
      agora,
    }

    await resolverCPKDaCompetencia(opcoes)
    await resolverCPKDaCompetencia(opcoes)
    await resolverCPKDaCompetencia(opcoes)

    expect(calculos).toBe(1)
    expect(gravacoes()).toBe(1)
  })

  it('mês corrente recalcula sempre e não vira snapshot', async () => {
    const { repo, gravacoes } = repositorioFake()
    const agora = new Date('2026-01-15T00:00:00.000Z')
    let calculos = 0

    const opcoes = {
      tenantId: TENANT,
      veiculoId: VEICULO,
      competencia: '2026-01-01',
      repositorio: repo,
      calcular: async (inicio: string, fim: string) => {
        calculos += 1
        return calcularCPK(VEICULO, inicio, fim, dados())
      },
      agora,
    }

    await resolverCPKDaCompetencia(opcoes)
    await resolverCPKDaCompetencia(opcoes)

    expect(calculos).toBe(2)
    expect(gravacoes()).toBe(0)
  })

  it('forçar reprocessa mesmo com snapshot gravado', async () => {
    const { repo } = repositorioFake()
    const agora = new Date('2026-03-15T00:00:00.000Z')
    let calculos = 0

    const base = {
      tenantId: TENANT,
      veiculoId: VEICULO,
      competencia: '2026-01-01',
      repositorio: repo,
      calcular: async (inicio: string, fim: string) => {
        calculos += 1
        return calcularCPK(VEICULO, inicio, fim, dados())
      },
      agora,
    }

    await resolverCPKDaCompetencia(base)
    await resolverCPKDaCompetencia({ ...base, forcar: true })

    expect(calculos).toBe(2)
  })
})
