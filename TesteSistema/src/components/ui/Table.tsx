import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from './Button'
import { SkeletonTabela } from './Loading'
import { EmptyState } from './EmptyState'

export interface Coluna<T> {
  chave: string
  rotulo: string
  /** Campo real para ordenação, quando difere de `chave`. */
  campoOrdenacao?: string
  ordenavel?: boolean
  alinhamento?: 'left' | 'right' | 'center'
  larguraClasse?: string
  /** Oculta a coluna abaixo de md — para tabelas densas no celular. */
  ocultarMobile?: boolean
  render: (item: T) => ReactNode
}

export interface TableProps<T> {
  colunas: Array<Coluna<T>>
  dados: T[]
  chaveItem: (item: T) => string
  carregando?: boolean
  aoClicarLinha?: (item: T) => void
  itemSelecionado?: (item: T) => boolean
  ordenarPor?: string
  ordem?: 'asc' | 'desc'
  aoOrdenar?: (campo: string) => void
  vazioTitulo?: string
  vazioDescricao?: string
  vazioAcao?: ReactNode
  /** Sem borda e sem fundo próprio — a tabela assenta direto sobre o canvas. */
  semMoldura?: boolean
  className?: string
}

/**
 * Tabela de dados do produto.
 *
 * O cabeçalho é sticky porque as listas operacionais são longas e o gestor
 * perde o contexto ao rolar. A tabela não anima linha a linha: entrada
 * escalonada em toda lista vira efeito espalhado, e uma tabela de 50 linhas
 * fica visivelmente lenta para quem só queria ler o número.
 */
export function Table<T>({
  colunas,
  dados,
  chaveItem,
  carregando = false,
  aoClicarLinha,
  itemSelecionado,
  ordenarPor,
  ordem = 'asc',
  aoOrdenar,
  vazioTitulo = 'Nenhum registro encontrado',
  vazioDescricao = 'Ajuste os filtros ou cadastre um novo registro.',
  vazioAcao,
  semMoldura = false,
  className,
}: TableProps<T>) {
  const moldura = semMoldura
    ? ''
    : 'rounded-[var(--card-radius)] border border-[var(--color-border)] bg-[var(--card-bg)]'
  const alinhar = (a?: string) =>
    a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left'

  if (carregando) {
    return (
      <div className={cn('overflow-hidden', moldura, className)}>
        <SkeletonTabela colunas={colunas.length} />
      </div>
    )
  }

  if (dados.length === 0) {
    return (
      <div className={cn(moldura, className)}>
        <EmptyState titulo={vazioTitulo} descricao={vazioDescricao} acao={vazioAcao} />
      </div>
    )
  }

  return (
    <div className={cn('overflow-hidden', moldura, className)}>
      {/* A tabela rola dentro do próprio container: a página nunca rola na horizontal */}
      <div className="scrollbar-slim overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--color-bg)]">
            <tr>
              {colunas.map((coluna) => {
                const campo = coluna.campoOrdenacao ?? coluna.chave
                const ativa = ordenarPor === campo
                const podeOrdenar = coluna.ordenavel && aoOrdenar

                return (
                  <th
                    key={coluna.chave}
                    scope="col"
                    aria-sort={ativa ? (ordem === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn(
                      'border-b border-[var(--color-border)] px-4 py-2.5',
                      'text-[12px] font-medium text-[var(--color-text-muted)]',
                      alinhar(coluna.alinhamento),
                      coluna.larguraClasse,
                      coluna.ocultarMobile && 'hidden md:table-cell',
                    )}
                  >
                    {podeOrdenar ? (
                      <button
                        type="button"
                        onClick={() => aoOrdenar(campo)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded transition-colors hover:text-[var(--color-text)]',
                          ativa && 'text-[var(--color-primary)]',
                          coluna.alinhamento === 'right' && 'flex-row-reverse',
                        )}
                      >
                        {coluna.rotulo}
                        {ativa ? (
                          ordem === 'asc' ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      coluna.rotulo
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody>
            {dados.map((item) => {
              const selecionado = itemSelecionado?.(item)

              return (
                <tr
                  key={chaveItem(item)}
                  onClick={aoClicarLinha ? () => aoClicarLinha(item) : undefined}
                  onKeyDown={
                    aoClicarLinha
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            aoClicarLinha(item)
                          }
                        }
                      : undefined
                  }
                  tabIndex={aoClicarLinha ? 0 : undefined}
                  role={aoClicarLinha ? 'button' : undefined}
                  aria-selected={selecionado}
                  className={cn(
                    'border-b border-[var(--color-border)] last:border-0',
                    'transition-colors duration-150',
                    aoClicarLinha && 'cursor-pointer',
                    selecionado
                      ? 'bg-[var(--color-primary-subtle)]'
                      : 'hover:bg-[var(--table-row-hover)]',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                  )}
                >
                  {colunas.map((coluna) => (
                    <td
                      key={coluna.chave}
                      className={cn(
                        'px-4 py-3',
                        alinhar(coluna.alinhamento),
                        coluna.ocultarMobile && 'hidden md:table-cell',
                      )}
                    >
                      {coluna.render(item)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export interface PaginationProps {
  pagina: number
  totalPaginas: number
  total: number
  porPagina: number
  aoMudarPagina: (pagina: number) => void
  aoMudarPorPagina?: (porPagina: number) => void
}

export function Pagination({
  pagina,
  totalPaginas,
  total,
  porPagina,
  aoMudarPagina,
  aoMudarPorPagina,
}: PaginationProps) {
  const primeiro = total === 0 ? 0 : (pagina - 1) * porPagina + 1
  const ultimo = Math.min(pagina * porPagina, total)

  // Janela deslizante de 5 páginas ao redor da atual
  const paginas: number[] = []
  const inicio = Math.max(1, Math.min(pagina - 2, totalPaginas - 4))
  const fim = Math.min(totalPaginas, inicio + 4)
  for (let p = inicio; p <= fim; p++) paginas.push(p)

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 py-3"
      aria-label="Paginação"
    >
      <p className="text-[13px] text-[var(--color-text-secondary)]">
        <span className="tabular">{primeiro}</span>–<span className="tabular">{ultimo}</span> de{' '}
        <span className="tabular font-medium text-[var(--color-text)]">{total}</span>
      </p>

      <div className="flex items-center gap-1">
        {aoMudarPorPagina && (
          <select
            value={porPagina}
            onChange={(e) => aoMudarPorPagina(Number(e.target.value))}
            aria-label="Registros por página"
            className="mr-2 h-8 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-[13px]"
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} / página
              </option>
            ))}
          </select>
        )}

        <Button
          variante="ghost"
          tamanho="icone-sm"
          onClick={() => aoMudarPagina(pagina - 1)}
          disabled={pagina <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft />
        </Button>

        {paginas.map((p) => (
          <Button
            key={p}
            variante={p === pagina ? 'primary' : 'ghost'}
            tamanho="icone-sm"
            onClick={() => aoMudarPagina(p)}
            aria-current={p === pagina ? 'page' : undefined}
            aria-label={`Página ${p}`}
            className="tabular"
          >
            {p}
          </Button>
        ))}

        <Button
          variante="ghost"
          tamanho="icone-sm"
          onClick={() => aoMudarPagina(pagina + 1)}
          disabled={pagina >= totalPaginas}
          aria-label="Próxima página"
        >
          <ChevronRight />
        </Button>
      </div>
    </nav>
  )
}
