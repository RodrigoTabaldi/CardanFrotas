import { useEffect, useState } from 'react'

/** Atrasa a propagação de um valor — usado em campos de busca. */
export function useDebounce<T>(valor: T, atraso = 350): T {
  const [debounced, setDebounced] = useState(valor)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(valor), atraso)
    return () => clearTimeout(timer)
  }, [valor, atraso])

  return debounced
}
