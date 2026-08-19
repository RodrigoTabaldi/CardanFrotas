import { useCallback, useMemo, useState } from 'react'
import { PAGINACAO_PADRAO } from '@/utils/constants'

export interface EstadoPaginacao {
  pagina: number
  porPagina: number
  ordenarPor?: string
  ordem: 'asc' | 'desc'
}

export function usePaginacao(inicial: Partial<EstadoPaginacao> = {}) {
  const [estado, setEstado] = useState<EstadoPaginacao>({
    pagina: 1,
    porPagina: PAGINACAO_PADRAO,
    ordem: 'asc',
    ...inicial,
  })

  const irPara = useCallback((pagina: number) => setEstado((e) => ({ ...e, pagina })), [])

  // Trocar o tamanho da página volta para a primeira: manter a página 7 com
  // 100 itens por página normalmente leva a um resultado vazio.
  const definirPorPagina = useCallback(
    (porPagina: number) => setEstado((e) => ({ ...e, porPagina, pagina: 1 })),
    [],
  )

  /** Clicar na coluna já ordenada inverte a direção. */
  const ordenar = useCallback((campo: string) => {
    setEstado((e) => ({
      ...e,
      ordenarPor: campo,
      ordem: e.ordenarPor === campo && e.ordem === 'asc' ? 'desc' : 'asc',
      pagina: 1,
    }))
  }, [])

  const resetar = useCallback(() => setEstado((e) => ({ ...e, pagina: 1 })), [])

  const params = useMemo(
    () => ({
      pagina: estado.pagina,
      porPagina: estado.porPagina,
      ordenarPor: estado.ordenarPor,
      ordem: estado.ordem,
    }),
    [estado],
  )

  return { ...estado, params, irPara, definirPorPagina, ordenar, resetar }
}
