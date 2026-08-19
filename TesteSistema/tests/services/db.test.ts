import { describe, expect, it } from 'vitest'
import {
  avancarSimulacao,
  custosPorCategoria,
  db,
  listarPosicoes,
  paginar,
  resumoFinanceiro,
  resumoOperacional,
  serieTemporalMensal,
} from '@/services/mock/db'

describe('paginar', () => {
  const itens = Array.from({ length: 25 }, (_, i) => ({ id: String(i), nome: `Item ${i}`, valor: 25 - i }))

  it('divide os resultados em páginas', () => {
    const p = paginar(itens, { pagina: 2, porPagina: 10 })
    expect(p.dados).toHaveLength(10)
    expect(p.total).toBe(25)
    expect(p.totalPaginas).toBe(3)
    expect(p.dados[0].id).toBe('10')
  })

  it('a última página traz apenas o resto', () => {
    expect(paginar(itens, { pagina: 3, porPagina: 10 }).dados).toHaveLength(5)
  })

  it('busca em profundidade nos campos do objeto', () => {
    expect(paginar(itens, { busca: 'Item 7' }).total).toBe(1)
    expect(paginar(itens, { busca: 'inexistente' }).total).toBe(0)
  })

  it('ordena por campo numérico nas duas direções', () => {
    expect(paginar(itens, { ordenarPor: 'valor', ordem: 'asc' }).dados[0].valor).toBe(1)
    expect(paginar(itens, { ordenarPor: 'valor', ordem: 'desc' }).dados[0].valor).toBe(25)
  })

  it('devolve ao menos uma página quando não há resultados', () => {
    expect(paginar([], {}).totalPaginas).toBe(1)
  })
})

describe('base de demonstração', () => {
  it('gera um conjunto coerente de entidades', () => {
    expect(db.veiculos.length).toBeGreaterThan(0)
    expect(db.motoristas.length).toBeGreaterThan(0)
    expect(db.rotas.length).toBeGreaterThan(0)
    expect(db.despesas.length).toBeGreaterThan(0)
  })

  it('só cria rotas com veículo e motorista existentes', () => {
    const idsVeiculo = new Set(db.veiculos.map((v) => v.id))
    const idsMotorista = new Set(db.motoristas.map((m) => m.id))

    for (const rota of db.rotas) {
      expect(idsVeiculo.has(rota.veiculo.id)).toBe(true)
      expect(idsMotorista.has(rota.motorista.id)).toBe(true)
    }
  })

  it('nunca deixa a distância percorrida ultrapassar a total', () => {
    for (const rota of db.rotas) {
      expect(rota.distanciaPercorrida).toBeLessThanOrEqual(rota.distanciaTotal)
    }
  })

  it('toda rota entregue tem prova de entrega', () => {
    for (const rota of db.rotas.filter((r) => r.status === 'entregue')) {
      expect(rota.provaEntrega).toBeDefined()
    }
  })
})

describe('agregações do dashboard', () => {
  it('resumo financeiro fecha a conta lucro = receita − despesa', () => {
    const r = resumoFinanceiro(30)
    expect(r.lucroBruto).toBeCloseTo(r.receita - r.despesa, 5)
  })

  it('a série temporal cobre exatamente os meses pedidos', () => {
    expect(serieTemporalMensal(12)).toHaveLength(12)
    expect(serieTemporalMensal(6)).toHaveLength(6)
  })

  it('os percentuais por categoria somam 100', () => {
    const categorias = custosPorCategoria(30)
    const soma = categorias.reduce((acc, c) => acc + c.percentual, 0)
    expect(soma).toBeCloseTo(100, 1)
  })

  it('o resumo operacional não conta mais veículos do que existem', () => {
    const op = resumoOperacional()
    expect(op.frotaAtiva).toBeLessThanOrEqual(op.frotaTotal)
    expect(op.emOperacao).toBeLessThanOrEqual(op.frotaTotal)
  })
})

describe('simulação de rastreamento', () => {
  it('gera uma posição por veículo não sucateado', () => {
    const posicoes = listarPosicoes()
    const esperado = db.veiculos.filter((v) => v.status !== 'sucata').length
    expect(posicoes).toHaveLength(esperado)
  })

  it('avança apenas os veículos com rota ativa e mantém coordenadas válidas', () => {
    const alterados = avancarSimulacao()

    for (const posicao of alterados) {
      expect(posicao.rota).toBeDefined()
      expect(posicao.lat).toBeGreaterThan(-90)
      expect(posicao.lat).toBeLessThan(90)
      expect(posicao.velocidade).toBeGreaterThanOrEqual(0)
      expect(posicao.rota!.distanciaPercorrida).toBeLessThanOrEqual(posicao.rota!.distanciaTotal)
    }
  })
})
