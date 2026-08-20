import type { EventoTempoReal, PosicaoVeiculo } from '@/types'
import { logger } from '@/utils/logger'
import { USANDO_MOCK } from '@/services/api/apiClient'
import { avancarSimulacao } from '@/services/mock/db'

type Handler = (evento: EventoTempoReal) => void

/**
 * Canal de tempo real do rastreamento.
 *
 * Duas implementações atrás de uma interface:
 *   · WebSocket real, com reconexão exponencial, quando há backend
 *   · simulador local, que avança as posições em memória, no modo demo
 *
 * Os componentes assinam `subscribe` e nunca sabem qual está ativo.
 */
class WebSocketService {
  private ws: WebSocket | null = null
  private handlers = new Set<Handler>()
  private tentativas = 0
  private timerReconexao: ReturnType<typeof setTimeout> | null = null
  private timerSimulacao: ReturnType<typeof setInterval> | null = null
  private encerradoDeProposito = false

  private get url(): string {
    return import.meta.env.VITE_WS_URL ?? 'ws://localhost:3001/ws'
  }

  connect(token?: string) {
    this.encerradoDeProposito = false

    if (USANDO_MOCK) {
      this.iniciarSimulacao()
      return
    }

    if (this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) return

    try {
      this.ws = new WebSocket(token ? `${this.url}?token=${encodeURIComponent(token)}` : this.url)
    } catch (erro) {
      logger.error('Não foi possível abrir o WebSocket', erro)
      this.agendarReconexao()
      return
    }

    this.ws.onopen = () => {
      this.tentativas = 0
      logger.info('WebSocket conectado')
    }

    this.ws.onmessage = (evento) => {
      try {
        this.emitir(JSON.parse(evento.data) as EventoTempoReal)
      } catch {
        logger.warn('Mensagem de tempo real ignorada — payload inválido')
      }
    }

    this.ws.onerror = () => logger.warn('Erro no canal de tempo real')

    this.ws.onclose = () => {
      if (!this.encerradoDeProposito) this.agendarReconexao()
    }
  }

  /** Backoff exponencial com teto de 30s — não martelamos um servidor caído. */
  private agendarReconexao() {
    if (this.timerReconexao) return
    const espera = Math.min(1000 * 2 ** this.tentativas, 30_000)
    this.tentativas += 1
    logger.info(`Reconectando o canal de tempo real em ${espera}ms`)

    this.timerReconexao = setTimeout(() => {
      this.timerReconexao = null
      this.connect()
    }, espera)
  }

  private iniciarSimulacao() {
    if (this.timerSimulacao) return

    this.timerSimulacao = setInterval(() => {
      const posicoes = avancarSimulacao()
      for (const posicao of posicoes) {
        this.emitir({ tipo: 'posicao', payload: posicao satisfies PosicaoVeiculo })
      }
    }, 4000)
  }

  private emitir(evento: EventoTempoReal) {
    for (const handler of this.handlers) {
      try {
        handler(evento)
      } catch (erro) {
        // Um assinante quebrado não pode derrubar os demais
        logger.error('Handler de tempo real lançou exceção', erro)
      }
    }
  }

  /** Devolve a função de cancelamento — pronta para `useEffect`. */
  subscribe(handler: Handler): () => void {
    this.handlers.add(handler)
    return () => {
      this.handlers.delete(handler)
    }
  }

  disconnect() {
    this.encerradoDeProposito = true

    if (this.timerReconexao) {
      clearTimeout(this.timerReconexao)
      this.timerReconexao = null
    }
    if (this.timerSimulacao) {
      clearInterval(this.timerSimulacao)
      this.timerSimulacao = null
    }

    this.ws?.close()
    this.ws = null
    this.handlers.clear()
  }
}

export const websocketService = new WebSocketService()
