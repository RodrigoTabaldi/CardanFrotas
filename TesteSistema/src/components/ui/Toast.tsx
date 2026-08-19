import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useToastStore, type VarianteToast } from '@/store/toastStore'
import { cn } from '@/utils/cn'

/**
 * A severidade chega pelo ícone e pela cor dele — não por uma barra colorida
 * na lateral. Borda lateral grossa é o tell mais reconhecível de interface
 * gerada por IA, e não acrescenta nada que o ícone já não diga.
 */
const config: Record<VarianteToast, { icone: typeof CheckCircle2; corIcone: string }> = {
  success: { icone: CheckCircle2, corIcone: 'text-[var(--color-success)]' },
  error: { icone: XCircle, corIcone: 'text-[var(--color-danger)]' },
  warning: { icone: AlertTriangle, corIcone: 'text-[var(--color-warning)]' },
  info: { icone: Info, corIcone: 'text-[var(--color-info)]' },
}

/**
 * Pilha de toasts, ancorada no canto inferior direito.
 *
 * `aria-live="polite"` e não `assertive`: uma confirmação de rota salva não
 * deve interromper o leitor de tela no meio de outra frase. Erros que exigem
 * ação imediata são mostrados no próprio formulário, não aqui.
 */
export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts)
  const remover = useToastStore((s) => s.remover)

  return (
    <div
      className="pointer-events-none fixed bottom-0 right-0 z-[var(--z-toast)] flex w-full max-w-sm flex-col gap-2 p-4"
      role="region"
      aria-label="Notificações"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const { icone: Icone, corIcone } = config[toast.variante]

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16, transition: { duration: 0.16, ease: [0.7, 0, 0.84, 0] } }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-[var(--radius-lg)] border',
                'border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 shadow-[var(--shadow-lg)]',
              )}
              role="status"
              aria-live="polite"
            >
              <Icone className={cn('mt-0.5 size-[18px] shrink-0', corIcone)} aria-hidden="true" />

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug">{toast.titulo}</p>
                {toast.descricao && (
                  <p className="mt-0.5 text-[13px] leading-snug text-[var(--color-text-secondary)]">
                    {toast.descricao}
                  </p>
                )}
                {toast.acao && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.acao!.aoClicar()
                      remover(toast.id)
                    }}
                    className="mt-2 text-[13px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {toast.acao.rotulo}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => remover(toast.id)}
                aria-label="Dispensar notificação"
                className="-m-1 rounded p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
              >
                <X className="size-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
