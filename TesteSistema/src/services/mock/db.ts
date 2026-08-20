/**
 * Banco em memória do modo demonstração.
 *
 * Implementa a mesma superfície que os endpoints REST descritos em docs/API.md,
 * incluindo paginação, busca e ordenação, para que trocar `VITE_USE_MOCK_API`
 * para `false` não exija mudança alguma nos hooks ou componentes.
 */

import type {
  Alerta,
  Despesa,
  Manutencao,
  Motorista,
  Paginado,
  PosicaoVeiculo,
  QueryParams,
  Rota,
  StatusOperacional,
  Veiculo,
} from '@/types'
import {
  calcularDirecao,
  calcularDistancia,
  calcularETA,
  calcularVariacao,
} from '@/utils/calculations'
import { gerarBaseDemo } from './seed'

/**
 * A base é gerada sob demanda, na primeira leitura.
 *
 * Gerar no topo do módulo custaria ~180 dias de despesas sintéticas em todo
 * carregamento da aplicação — inclusive com `VITE_USE_MOCK_API=false`, quando
 * nenhum destes dados é usado. Com o acesso preguiçoso, apontar para a API
 * real não paga nada por este arquivo.
 */
let baseCache: ReturnType<typeof gerarBaseDemo> | null = null

function base() {
  baseCache ??= gerarBaseDemo()
  return baseCache
}

export const db = {
  get veiculos() {
    return base().veiculos
  },
  get motoristas() {
    return base().motoristas
  },
  get rotas() {
    return base().rotas
  },
  get despesas() {
    return base().despesas
  },
  get manutencoes() {
    return base().manutencoes
  },
  get alertas() {
    return base().alertas
  },
  get clientes() {
    return base().clientes
  },
}

/** Latência artificial — sem ela, skeletons e estados de loading nunca aparecem. */
export const atraso = (ms = 220 + Math.random() * 260) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

export function novoId(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/* --------------------------------------------------------------------------
   Busca, ordenação e paginação genéricas
   -------------------------------------------------------------------------- */
function valorEmCaminho(objeto: unknown, caminho: string): unknown {
  return caminho.split('.').reduce<unknown>((acc, chave) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[chave]
    return undefined
  }, objeto)
}

function achatarParaTexto(valor: unknown, profundidade = 0): string {
  if (valor == null || profundidade > 2) return ''
  if (typeof valor === 'object') {
    return Object.values(valor as Record<string, unknown>)
      .map((v) => achatarParaTexto(v, profundidade + 1))
      .join(' ')
  }
  return String(valor)
}

export function paginar<T>(itens: T[], params: QueryParams = {}): Paginado<T> {
  const { pagina = 1, porPagina = 10, busca, ordenarPor, ordem = 'asc' } = params

  let resultado = itens

  if (busca && busca.trim()) {
    const termo = busca.trim().toLowerCase()
    resultado = resultado.filter((item) => achatarParaTexto(item).toLowerCase().includes(termo))
  }

  if (ordenarPor) {
    const dir = ordem === 'desc' ? -1 : 1
    resultado = [...resultado].sort((a, b) => {
      const va = valorEmCaminho(a, ordenarPor)
      const vb = valorEmCaminho(b, ordenarPor)
      if (va == null) return 1
      if (vb == null) return -1
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
      return String(va).localeCompare(String(vb), 'pt-BR', { numeric: true }) * dir
    })
  }

  const total = resultado.length
  const inicio = (pagina - 1) * porPagina

  return {
    dados: resultado.slice(inicio, inicio + porPagina),
    total,
    pagina,
    porPagina,
    totalPaginas: Math.max(1, Math.ceil(total / porPagina)),
  }
}

/* --------------------------------------------------------------------------
   Posições — estado vivo do mapa de rastreamento
   -------------------------------------------------------------------------- */
const posicoes = new Map<string, PosicaoVeiculo>()

function statusOperacionalDe(veiculo: Veiculo, rota: Rota | undefined, velocidade: number): StatusOperacional {
  if (veiculo.status === 'manutencao') return 'manutencao'
  if (!rota) return 'parado'
  if (velocidade > 5) return 'em_transito'
  // Parado perto do destino significa descarga; perto da origem, carregamento
  const progresso = rota.distanciaPercorrida / Math.max(rota.distanciaTotal, 1)
  if (progresso > 0.95) return 'descarregando'
  if (progresso < 0.05) return 'carregando'
  return 'parado'
}

function construirPosicoes() {
  posicoes.clear()

  for (const veiculo of db.veiculos) {
    if (veiculo.status === 'sucata') continue

    const rota = db.rotas.find(
      (r) => r.veiculo.id === veiculo.id && (r.status === 'iniciada' || r.status === 'atrasada'),
    )

    const motorista = rota
      ? db.motoristas.find((m) => m.id === rota.motorista.id)
      : db.motoristas.find((m) => m.status === 'ativo')

    let lat: number
    let lng: number
    let direcao = 0
    let velocidade = 0

    if (rota) {
      const t = rota.distanciaPercorrida / Math.max(rota.distanciaTotal, 1)
      lat = rota.origem.lat + (rota.destino.lat - rota.origem.lat) * t
      lng = rota.origem.lng + (rota.destino.lng - rota.origem.lng) * t
      direcao = calcularDirecao(rota.origem.lat, rota.origem.lng, rota.destino.lat, rota.destino.lng)
      velocidade = Math.random() > 0.15 ? 55 + Math.random() * 40 : 0
    } else {
      // Sem rota: estacionado na base, com dispersão para não empilhar marcadores
      const ultimaRota = db.rotas.find((r) => r.veiculo.id === veiculo.id)
      const ancora = ultimaRota?.destino ?? { lat: -23.5505, lng: -46.6333 }
      lat = ancora.lat + (Math.random() - 0.5) * 0.25
      lng = ancora.lng + (Math.random() - 0.5) * 0.25
    }

    const distanciaRestante = rota ? rota.distanciaTotal - rota.distanciaPercorrida : 0
    const atrasoMinutos = rota
      ? Math.round((Date.now() - +new Date(rota.dataEntregaPrevista)) / 60000)
      : 0

    posicoes.set(veiculo.id, {
      veiculoId: veiculo.id,
      placa: veiculo.placa,
      modelo: `${veiculo.marca} ${veiculo.modelo}`,
      motorista: motorista
        ? { id: motorista.id, nome: motorista.nome }
        : { id: '—', nome: 'Sem motorista alocado' },
      lat,
      lng,
      velocidade: Math.round(velocidade),
      direcao,
      odometro: veiculo.odometro,
      statusOperacional: statusOperacionalDe(veiculo, rota, velocidade),
      statusVeiculo: veiculo.status,
      ultimaAtualizacao: new Date().toISOString(),
      rota: rota
        ? {
            id: rota.id,
            numero: rota.numero,
            origem: `${rota.origem.cidade}/${rota.origem.estado}`,
            destino: `${rota.destino.cidade}/${rota.destino.estado}`,
            distanciaTotal: rota.distanciaTotal,
            distanciaPercorrida: rota.distanciaPercorrida,
            eta: calcularETA(distanciaRestante, velocidade || 62).toISOString(),
            atrasoMinutos: rota.status === 'atrasada' ? Math.max(atrasoMinutos, 25) : Math.max(atrasoMinutos, 0),
            valorFrete: rota.valorFrete,
            cargaPeso: rota.carga.peso,
            cargaCapacidade: veiculo.capacidadeCarga,
            consumoMedio: veiculo.consumoMedio,
          }
        : undefined,
    })
  }
}

/** Pelo mesmo motivo do `base()`, o mapa de posições só é montado no primeiro uso. */
function garantirPosicoes() {
  if (posicoes.size === 0) construirPosicoes()
}

export function listarPosicoes(): PosicaoVeiculo[] {
  garantirPosicoes()
  return Array.from(posicoes.values())
}

/**
 * Avança a simulação um tick. Chamado pelo simulador de tempo real; move os
 * veículos em trânsito ao longo da rota e atualiza velocidade e ETA.
 */
export function avancarSimulacao(): PosicaoVeiculo[] {
  garantirPosicoes()
  const alterados: PosicaoVeiculo[] = []

  for (const posicao of posicoes.values()) {
    if (!posicao.rota || posicao.statusOperacional === 'manutencao') continue

    const rota = db.rotas.find((r) => r.id === posicao.rota!.id)
    if (!rota) continue

    // ~4% de chance de parar (pedágio, refeição, fiscalização)
    const parou = Math.random() < 0.04
    const velocidade = parou ? 0 : Math.round(52 + Math.random() * 43)

    // Cada tick representa alguns minutos de estrada
    const avancoKm = (velocidade / 60) * 2.5
    rota.distanciaPercorrida = Math.min(rota.distanciaTotal, rota.distanciaPercorrida + avancoKm)

    const t = rota.distanciaPercorrida / Math.max(rota.distanciaTotal, 1)
    const lat = rota.origem.lat + (rota.destino.lat - rota.origem.lat) * t
    const lng = rota.origem.lng + (rota.destino.lng - rota.origem.lng) * t

    posicao.direcao = calcularDirecao(posicao.lat, posicao.lng, lat, lng) || posicao.direcao
    posicao.lat = lat
    posicao.lng = lng
    posicao.velocidade = velocidade
    posicao.odometro = Math.round(posicao.odometro + avancoKm)
    posicao.ultimaAtualizacao = new Date().toISOString()
    posicao.statusOperacional = statusOperacionalDe(
      db.veiculos.find((v) => v.id === posicao.veiculoId)!,
      rota,
      velocidade,
    )
    posicao.rota.distanciaPercorrida = Math.round(rota.distanciaPercorrida)
    posicao.rota.eta = calcularETA(
      rota.distanciaTotal - rota.distanciaPercorrida,
      velocidade || 62,
    ).toISOString()

    alterados.push({ ...posicao })
  }

  return alterados
}

/* --------------------------------------------------------------------------
   Agregações do dashboard
   -------------------------------------------------------------------------- */
function noPeriodo(iso: string, dias: number): boolean {
  const t = +new Date(iso)
  const agora = Date.now()
  return t >= agora - dias * 86400000 && t <= agora
}

function noPeriodoAnterior(iso: string, dias: number): boolean {
  const t = +new Date(iso)
  const agora = Date.now()
  return t >= agora - 2 * dias * 86400000 && t < agora - dias * 86400000
}

export function resumoFinanceiro(dias = 30) {
  const receitaAtual = db.rotas
    .filter((r) => r.status === 'entregue' && noPeriodo(r.dataEntregaReal ?? r.dataEntregaPrevista, dias))
    .reduce((acc, r) => acc + r.valorFrete, 0)

  const receitaAnterior = db.rotas
    .filter((r) => r.status === 'entregue' && noPeriodoAnterior(r.dataEntregaReal ?? r.dataEntregaPrevista, dias))
    .reduce((acc, r) => acc + r.valorFrete, 0)

  const despesaAtual = db.despesas
    .filter((d) => noPeriodo(d.data, dias))
    .reduce((acc, d) => acc + d.valor, 0)

  const despesaAnterior = db.despesas
    .filter((d) => noPeriodoAnterior(d.data, dias))
    .reduce((acc, d) => acc + d.valor, 0)

  const lucroAtual = receitaAtual - despesaAtual
  const lucroAnterior = receitaAnterior - despesaAnterior
  const margemAtual = receitaAtual > 0 ? (lucroAtual / receitaAtual) * 100 : 0
  const margemAnterior = receitaAnterior > 0 ? (lucroAnterior / receitaAnterior) * 100 : 0

  return {
    receita: receitaAtual,
    despesa: despesaAtual,
    lucroBruto: lucroAtual,
    margem: margemAtual,
    variacaoReceita: calcularVariacao(receitaAtual, receitaAnterior),
    variacaoDespesa: calcularVariacao(despesaAtual, despesaAnterior),
    variacaoLucro: calcularVariacao(lucroAtual, lucroAnterior),
    variacaoMargem: margemAtual - margemAnterior,
  }
}

export function serieTemporalMensal(meses = 12) {
  const series: Array<{ periodo: string; receita: number; despesa: number; lucro: number }> = []
  const agora = new Date()

  for (let i = meses - 1; i >= 0; i--) {
    const inicio = new Date(agora.getFullYear(), agora.getMonth() - i, 1)
    const fim = new Date(agora.getFullYear(), agora.getMonth() - i + 1, 1)

    const dentro = (iso: string) => {
      const t = +new Date(iso)
      return t >= +inicio && t < +fim
    }

    const receita = db.rotas
      .filter((r) => r.status === 'entregue' && dentro(r.dataEntregaReal ?? r.dataEntregaPrevista))
      .reduce((acc, r) => acc + r.valorFrete, 0)

    const despesa = db.despesas.filter((d) => dentro(d.data)).reduce((acc, d) => acc + d.valor, 0)

    series.push({
      periodo: inicio.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      receita: Math.round(receita),
      despesa: Math.round(despesa),
      lucro: Math.round(receita - despesa),
    })
  }

  return series
}

export function custosPorCategoria(dias = 30) {
  const despesas = db.despesas.filter((d) => noPeriodo(d.data, dias))
  const total = despesas.reduce((acc, d) => acc + d.valor, 0)
  const mapa = new Map<string, number>()

  for (const d of despesas) mapa.set(d.categoria, (mapa.get(d.categoria) ?? 0) + d.valor)

  return Array.from(mapa, ([categoria, valor]) => ({
    categoria,
    valor: Math.round(valor),
    percentual: total > 0 ? (valor / total) * 100 : 0,
  })).sort((a, b) => b.valor - a.valor)
}

export function topRotasLucrativas(limite = 5) {
  const entregues = db.rotas.filter((r) => r.status === 'entregue')

  const porTrecho = new Map<string, { trecho: string; receita: number; viagens: number; km: number }>()

  for (const r of entregues) {
    const chave = `${r.origem.cidade} → ${r.destino.cidade}`
    const atual = porTrecho.get(chave) ?? { trecho: chave, receita: 0, viagens: 0, km: 0 }
    atual.receita += r.valorFrete
    atual.viagens += 1
    atual.km += r.distanciaTotal
    porTrecho.set(chave, atual)
  }

  return Array.from(porTrecho.values())
    .map((t) => ({
      ...t,
      receita: Math.round(t.receita),
      receitaPorKm: t.km > 0 ? t.receita / t.km : 0,
    }))
    .sort((a, b) => b.receita - a.receita)
    .slice(0, limite)
}

export function rankingMotoristas(limite = 8) {
  return db.motoristas
    .filter((m) => m.status === 'ativo')
    .map((m) => {
      const rotasDoMotorista = db.rotas.filter((r) => r.motorista.id === m.id)
      const despesasDoMotorista = db.despesas.filter(
        (d) => d.motorista?.id === m.id && d.tipo === 'abastecimento' && noPeriodo(d.data, 30),
      )
      const entregues = rotasDoMotorista.filter((r) => r.status === 'entregue').length
      const atrasadas = rotasDoMotorista.filter((r) => r.status === 'atrasada').length

      return {
        id: m.id,
        nome: m.nome,
        kmMes: m.kmMes,
        rating: m.rating,
        multas: m.historicoInfracoes.length,
        combustivelMes: Math.round(despesasDoMotorista.reduce((acc, d) => acc + d.valor, 0)),
        entregas: entregues,
        pontualidade: entregues + atrasadas > 0 ? (entregues / (entregues + atrasadas)) * 100 : 100,
      }
    })
    .sort((a, b) => b.kmMes - a.kmMes)
    .slice(0, limite)
}

export function resumoOperacional() {
  const ativos = db.veiculos.filter((v) => v.status === 'ativo')
  const emOperacao = db.rotas.filter((r) => r.status === 'iniciada' || r.status === 'atrasada')
  const posicoesLista = listarPosicoes()

  return {
    frotaTotal: db.veiculos.length,
    frotaAtiva: ativos.length,
    emOperacao: emOperacao.length,
    emManutencao: db.veiculos.filter((v) => v.status === 'manutencao').length,
    offline: posicoesLista.filter((p) => p.statusOperacional === 'offline').length,
    rotasPlanejadas: db.rotas.filter((r) => r.status === 'planejada').length,
    rotasAtrasadas: db.rotas.filter((r) => r.status === 'atrasada').length,
    entreguesHoje: db.rotas.filter(
      (r) => r.status === 'entregue' && noPeriodo(r.dataEntregaReal ?? r.dataEntregaPrevista, 1),
    ).length,
    manutencoesProximas: db.manutencoes.filter(
      (m) => m.status === 'agendada' && +new Date(m.dataAgendada) < Date.now() + 30 * 86400000,
    ).length,
    motoristasAtivos: db.motoristas.filter((m) => m.status === 'ativo').length,
  }
}

/** Distância total rodada no período — denominador do custo por km. */
export function kmRodados(dias = 30): number {
  return db.rotas
    .filter((r) => noPeriodo(r.dataSaida, dias))
    .reduce((acc, r) => acc + r.distanciaPercorrida, 0)
}

export function historicoTrajeto(veiculoId: string) {
  const rota = db.rotas.find(
    (r) => r.veiculo.id === veiculoId && r.rastreamento.length > 0,
  )
  if (!rota) return { veiculoId, pontos: [], paradas: [], velocidadeMedia: 0, velocidadeMaxima: 0, distanciaTotal: 0 }

  const pontos = rota.rastreamento.map((p) => ({
    lat: p.lat,
    lng: p.lng,
    timestamp: p.timestamp,
    velocidade: p.velocidade,
  }))

  const velocidades = pontos.map((p) => p.velocidade)
  const paradas = pontos
    .filter((p) => p.velocidade === 0)
    .map((p) => ({
      lat: p.lat,
      lng: p.lng,
      inicio: p.timestamp,
      duracaoMinutos: 15 + Math.round(Math.random() * 90),
      programada: Math.random() > 0.5,
    }))

  let distancia = 0
  for (let i = 1; i < pontos.length; i++) {
    distancia += calcularDistancia(pontos[i - 1].lat, pontos[i - 1].lng, pontos[i].lat, pontos[i].lng)
  }

  return {
    veiculoId,
    pontos,
    paradas,
    velocidadeMedia: velocidades.length ? velocidades.reduce((a, b) => a + b, 0) / velocidades.length : 0,
    velocidadeMaxima: velocidades.length ? Math.max(...velocidades) : 0,
    distanciaTotal: Math.round(distancia),
  }
}

/* --------------------------------------------------------------------------
   Mutações — mantêm a base coerente para que a UI reflita a mudança na hora
   -------------------------------------------------------------------------- */
export function inserir<T extends { id: string }>(colecao: T[], item: T): T {
  colecao.unshift(item)
  return item
}

export function atualizar<T extends { id: string }>(colecao: T[], id: string, patch: Partial<T>): T {
  const indice = colecao.findIndex((i) => i.id === id)
  if (indice === -1) throw Object.assign(new Error('Registro não encontrado'), { status: 404 })
  colecao[indice] = { ...colecao[indice], ...patch }
  return colecao[indice]
}

export function remover<T extends { id: string }>(colecao: T[], id: string): void {
  const indice = colecao.findIndex((i) => i.id === id)
  if (indice === -1) throw Object.assign(new Error('Registro não encontrado'), { status: 404 })
  colecao.splice(indice, 1)
}

export function porId<T extends { id: string }>(colecao: T[], id: string): T {
  const item = colecao.find((i) => i.id === id)
  if (!item) throw Object.assign(new Error('Registro não encontrado'), { status: 404 })
  return item
}

export type { Alerta, Despesa, Manutencao, Motorista, Rota, Veiculo }
