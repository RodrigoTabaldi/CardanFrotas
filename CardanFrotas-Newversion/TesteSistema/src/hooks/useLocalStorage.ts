import { useCallback, useEffect, useState } from 'react'
import { logger } from '@/utils/logger'

/**
 * `useState` espelhado no localStorage, sincronizado entre abas.
 * Falha silenciosamente em modo privado em vez de derrubar a tela.
 */
export function useLocalStorage<T>(chave: string, valorInicial: T) {
  const [valor, setValor] = useState<T>(() => {
    try {
      const bruto = localStorage.getItem(chave)
      return bruto ? (JSON.parse(bruto) as T) : valorInicial
    } catch {
      return valorInicial
    }
  })

  const definir = useCallback(
    (novo: T | ((anterior: T) => T)) => {
      setValor((anterior) => {
        const resolvido = typeof novo === 'function' ? (novo as (a: T) => T)(anterior) : novo
        try {
          localStorage.setItem(chave, JSON.stringify(resolvido))
        } catch (erro) {
          logger.warn(`Não foi possível persistir "${chave}"`, erro)
        }
        return resolvido
      })
    },
    [chave],
  )

  useEffect(() => {
    const aoMudar = (evento: StorageEvent) => {
      if (evento.key !== chave || evento.newValue === null) return
      try {
        setValor(JSON.parse(evento.newValue) as T)
      } catch {
        /* payload de outra aba corrompido — ignora */
      }
    }
    window.addEventListener('storage', aoMudar)
    return () => window.removeEventListener('storage', aoMudar)
  }, [chave])

  return [valor, definir] as const
}
