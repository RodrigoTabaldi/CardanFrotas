import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/utils/cn'
import { Button } from './Button'

const larguras = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-[calc(100vw-2rem)]',
} as const

export interface ModalProps {
  aberto: boolean
  aoMudar: (aberto: boolean) => void
  titulo: string
  descricao?: string
  children: ReactNode
  rodape?: ReactNode
  largura?: keyof typeof larguras
  /** Impede o fechamento por overlay/Esc — para formulários com dados não salvos. */
  bloqueado?: boolean
}

/**
 * Radix cuida do focus trap, do `aria-modal`, do scroll lock e do retorno de
 * foco ao gatilho. Nós cuidamos do movimento: overlay em fade, conteúdo
 * entrando com uma curva spring — algo que se abre duas vezes ao dia pode
 * se dar esse luxo.
 */
export function Modal({
  aberto,
  aoMudar,
  titulo,
  descricao,
  children,
  rodape,
  largura = 'md',
  bloqueado = false,
}: ModalProps) {
  return (
    <Dialog.Root open={aberto} onOpenChange={aoMudar}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 z-[var(--z-overlay)] bg-[var(--modal-overlay-bg)]',
            'backdrop-blur-[var(--modal-backdrop-blur)]',
            'data-[state=open]:animate-fade-in',
          )}
        />

        <Dialog.Content
          onPointerDownOutside={(e) => bloqueado && e.preventDefault()}
          onEscapeKeyDown={(e) => bloqueado && e.preventDefault()}
          className={cn(
            'fixed left-1/2 top-1/2 z-[var(--z-modal)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2',
            'flex max-h-[calc(100dvh-4rem)] flex-col overflow-hidden',
            'rounded-[var(--modal-radius)] border border-[var(--color-border)]',
            'bg-[var(--color-surface)] shadow-[var(--modal-shadow)]',
            'data-[state=open]:animate-scale-in',
            larguras[largura],
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] px-6 py-4">
            <div className="min-w-0">
              <Dialog.Title className="font-display text-lg font-semibold tracking-tight">
                {titulo}
              </Dialog.Title>
              {descricao && (
                <Dialog.Description className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
                  {descricao}
                </Dialog.Description>
              )}
            </div>

            {!bloqueado && (
              <Dialog.Close asChild>
                <Button variante="ghost" tamanho="icone-sm" aria-label="Fechar">
                  <X />
                </Button>
              </Dialog.Close>
            )}
          </div>

          <div className="scrollbar-slim flex-1 overflow-y-auto px-6 py-5">{children}</div>

          {rodape && (
            <div className="flex items-center justify-end gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-6 py-4">
              {rodape}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export interface ConfirmDialogProps {
  aberto: boolean
  aoMudar: (aberto: boolean) => void
  titulo: string
  descricao: string
  rotuloConfirmar?: string
  rotuloCancelar?: string
  destrutivo?: boolean
  carregando?: boolean
  aoConfirmar: () => void
}

export function ConfirmDialog({
  aberto,
  aoMudar,
  titulo,
  descricao,
  rotuloConfirmar = 'Confirmar',
  rotuloCancelar = 'Cancelar',
  destrutivo = false,
  carregando = false,
  aoConfirmar,
}: ConfirmDialogProps) {
  return (
    <Modal
      aberto={aberto}
      aoMudar={aoMudar}
      titulo={titulo}
      descricao={descricao}
      largura="sm"
      rodape={
        <>
          <Button variante="secondary" onClick={() => aoMudar(false)} disabled={carregando}>
            {rotuloCancelar}
          </Button>
          <Button
            variante={destrutivo ? 'danger' : 'primary'}
            onClick={aoConfirmar}
            carregando={carregando}
          >
            {rotuloConfirmar}
          </Button>
        </>
      }
    >
      <p className="text-sm text-[var(--color-text-secondary)]">
        {destrutivo
          ? 'Esta ação não pode ser desfeita.'
          : 'Confirme para prosseguir com a operação.'}
      </p>
    </Modal>
  )
}
