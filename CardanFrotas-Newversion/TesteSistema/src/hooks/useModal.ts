import { useCallback, useState } from 'react'

/**
 * Estado de um modal com carga útil tipada — cobre o caso comum de
 * "abrir o modal já sabendo em qual registro ele opera".
 */
export function useModal<T = undefined>() {
  const [aberto, setAberto] = useState(false)
  const [dados, setDados] = useState<T | undefined>(undefined)

  const abrir = useCallback((carga?: T) => {
    setDados(carga)
    setAberto(true)
  }, [])

  const fechar = useCallback(() => {
    setAberto(false)
    // Mantém os dados durante a animação de saída para o conteúdo não
    // desaparecer antes de o modal terminar de fechar.
    setTimeout(() => setDados(undefined), 250)
  }, [])

  return { aberto, dados, abrir, fechar, setAberto }
}
