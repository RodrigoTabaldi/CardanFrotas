import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { PosicaoVeiculo } from '@/types'
import { rastreamentoService } from '@/services/api/rastreamento.service'
import { websocketService } from '@/services/websocket/websocketService'
import { authStorage } from '@/services/storage/authStorage'

export const chavesRastreamento = {
  todas: ['rastreamento'] as const,
  posicoes: () => [...chavesRastreamento.todas, 'posicoes'] as const,
  historico: (id: string) => [...chavesRastreamento.todas, 'historico', id] as const,
}

/**
 * Posições dos veículos em tempo real.
 *
 * A carga inicial vem do REST; a partir daí o canal de tempo real atualiza
 * apenas os veículos que se moveram. Mantemos o estado num Map local, e não
 * no cache do React Query, porque a ~1 evento por segundo o custo de
 * reescrever o cache inteiro apareceria no perfil de render.
 */
export function usePosicoes() {
  const [posicoes, setPosicoes] = useState<Map<string, PosicaoVeiculo>>(new Map())
  const [conectado, setConectado] = useState(false)
  const idsAtualizados = useRef<Set<string>>(new Set())

  const consulta = useQuery({
    queryKey: chavesRastreamento.posicoes(),
    queryFn: () => rastreamentoService.posicoes(),
    // Rede de segurança: se o canal cair, o polling ainda traz dados
    refetchInterval: 90_000,
  })

  useEffect(() => {
    if (!consulta.data) return
    setPosicoes(new Map(consulta.data.map((p) => [p.veiculoId, p])))
  }, [consulta.data])

  useEffect(() => {
    websocketService.connect(authStorage.obterToken() ?? undefined)
    setConectado(true)

    const cancelar = websocketService.subscribe((evento) => {
      if (evento.tipo !== 'posicao') return
      const posicao = evento.payload

      idsAtualizados.current.add(posicao.veiculoId)
      setPosicoes((anterior) => {
        const proximo = new Map(anterior)
        proximo.set(posicao.veiculoId, posicao)
        return proximo
      })
    })

    return () => {
      cancelar()
      websocketService.disconnect()
      setConectado(false)
    }
  }, [])

  const lista = useMemo(() => Array.from(posicoes.values()), [posicoes])

  return {
    posicoes: lista,
    mapa: posicoes,
    conectado,
    carregando: consulta.isLoading,
    erro: consulta.error,
    /** Veículos que receberam atualização nesta sessão — dispara o flash na UI */
    atualizados: idsAtualizados.current,
  }
}

export function useHistoricoTrajeto(veiculoId: string | undefined) {
  return useQuery({
    queryKey: chavesRastreamento.historico(veiculoId ?? ''),
    queryFn: () => rastreamentoService.historico(veiculoId!),
    enabled: Boolean(veiculoId),
    staleTime: 5 * 60 * 1000,
  })
}
