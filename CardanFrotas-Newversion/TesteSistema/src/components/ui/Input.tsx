import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '@/utils/cn'

const alturas = { sm: 'h-8 text-[13px]', md: 'h-10 text-sm', lg: 'h-12 text-[15px]' } as const

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  rotulo?: string
  erro?: string
  textoAuxiliar?: string
  icone?: ReactNode
  sufixo?: ReactNode
  tamanho?: keyof typeof alturas
  larguraTotal?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, rotulo, erro, textoAuxiliar, icone, sufixo, tamanho = 'md', larguraTotal = true, id, required, ...props },
  ref,
) {
  const idGerado = useId()
  const idCampo = id ?? idGerado
  const idDescricao = `${idCampo}-descricao`
  const temErro = Boolean(erro)

  return (
    <div className={cn('flex flex-col gap-1.5', larguraTotal && 'w-full')}>
      {rotulo && (
        <label htmlFor={idCampo} className="text-[13px] font-medium text-[var(--color-text-secondary)]">
          {rotulo}
          {required && (
            <span className="ml-0.5 text-[var(--color-danger)]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className={cn('relative', temErro && 'animate-shake')}>
        {icone && (
          <span
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] [&_svg]:size-4"
            aria-hidden="true"
          >
            {icone}
          </span>
        )}

        <input
          ref={ref}
          id={idCampo}
          required={required}
          aria-invalid={temErro || undefined}
          aria-describedby={erro || textoAuxiliar ? idDescricao : undefined}
          className={cn(
            'w-full rounded-[var(--input-radius)] border bg-[var(--color-surface)] text-[var(--color-text)]',
            'px-3 outline-none transition-[border-color,box-shadow] duration-200 ease-out',
            'placeholder:text-[var(--color-text-muted)]',
            'disabled:cursor-not-allowed disabled:bg-[var(--color-surface-sunken)] disabled:opacity-60',
            alturas[tamanho],
            icone && 'pl-9',
            sufixo && 'pr-10',
            temErro
              ? 'border-[var(--color-danger)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-danger)_15%,transparent)]'
              : 'border-[var(--input-border)] focus:border-[var(--color-primary)] focus:shadow-[var(--input-focus-ring)]',
            className,
          )}
          {...props}
        />

        {sufixo && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] [&_svg]:size-4">
            {sufixo}
          </span>
        )}
      </div>

      {(erro || textoAuxiliar) && (
        <p
          id={idDescricao}
          role={erro ? 'alert' : undefined}
          className={cn(
            'flex items-center gap-1 text-xs',
            erro ? 'text-[var(--color-danger-fg)]' : 'text-[var(--color-text-muted)]',
          )}
        >
          {erro && <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />}
          {erro ?? textoAuxiliar}
        </p>
      )}
    </div>
  )
})

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  rotulo?: string
  erro?: string
  textoAuxiliar?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, rotulo, erro, textoAuxiliar, id, rows = 3, ...props },
  ref,
) {
  const idGerado = useId()
  const idCampo = id ?? idGerado
  const temErro = Boolean(erro)

  return (
    <div className="flex w-full flex-col gap-1.5">
      {rotulo && (
        <label htmlFor={idCampo} className="text-[13px] font-medium text-[var(--color-text-secondary)]">
          {rotulo}
        </label>
      )}

      <textarea
        ref={ref}
        id={idCampo}
        rows={rows}
        aria-invalid={temErro || undefined}
        className={cn(
          'w-full resize-y rounded-[var(--input-radius)] border bg-[var(--color-surface)] px-3 py-2 text-sm',
          'text-[var(--color-text)] outline-none transition-[border-color,box-shadow] duration-200 ease-out',
          'placeholder:text-[var(--color-text-muted)]',
          temErro
            ? 'border-[var(--color-danger)]'
            : 'border-[var(--input-border)] focus:border-[var(--color-primary)] focus:shadow-[var(--input-focus-ring)]',
          className,
        )}
        {...props}
      />

      {(erro || textoAuxiliar) && (
        <p
          role={erro ? 'alert' : undefined}
          className={cn('text-xs', erro ? 'text-[var(--color-danger-fg)]' : 'text-[var(--color-text-muted)]')}
        >
          {erro ?? textoAuxiliar}
        </p>
      )}
    </div>
  )
})

export interface SelectProps extends InputHTMLAttributes<HTMLSelectElement> {
  rotulo?: string
  erro?: string
  opcoes: Array<{ valor: string; rotulo: string }>
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, rotulo, erro, opcoes, placeholder, id, ...props },
  ref,
) {
  const idGerado = useId()
  const idCampo = id ?? idGerado

  return (
    <div className="flex w-full flex-col gap-1.5">
      {rotulo && (
        <label htmlFor={idCampo} className="text-[13px] font-medium text-[var(--color-text-secondary)]">
          {rotulo}
        </label>
      )}

      <select
        ref={ref}
        id={idCampo}
        aria-invalid={Boolean(erro) || undefined}
        className={cn(
          'h-10 w-full appearance-none rounded-[var(--input-radius)] border bg-[var(--color-surface)]',
          'px-3 pr-9 text-sm text-[var(--color-text)] outline-none',
          'transition-[border-color,box-shadow] duration-200 ease-out',
          // Seta desenhada em CSS: nativa é inconsistente entre navegadores
          "bg-[url(\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23737373' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")] bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat",
          erro
            ? 'border-[var(--color-danger)]'
            : 'border-[var(--input-border)] focus:border-[var(--color-primary)] focus:shadow-[var(--input-focus-ring)]',
          className,
        )}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>

      {erro && (
        <p role="alert" className="text-xs text-[var(--color-danger-fg)]">
          {erro}
        </p>
      )}
    </div>
  )
})
