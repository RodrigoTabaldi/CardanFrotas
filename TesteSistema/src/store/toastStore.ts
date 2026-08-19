import { create } from 'zustand'

export type VarianteToast = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  variante: VarianteToast
  titulo: string
  descricao?: string
  /** ms; 0 mantém o toast até o usuário fechar */
  duracao: number
  acao?: { rotulo: string; aoClicar: () => void }
}

interface ToastState {
  toasts: Toast[]
  adicionar: (toast: Omit<Toast, 'id' | 'duracao'> & { duracao?: number }) => string
  remover: (id: string) => void
  limpar: () => void
}

/** Além de 3, a pilha vira ruído e cobre a interface. */
const MAXIMO_VISIVEL = 3

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],

  adicionar(toast) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    // Erros esperam mais tempo: o usuário costuma precisar ler duas vezes
    const duracao = toast.duracao ?? (toast.variante === 'error' ? 8000 : 5000)

    set((estado) => ({ toasts: [...estado.toasts, { ...toast, id, duracao }].slice(-MAXIMO_VISIVEL) }))

    if (duracao > 0) {
      setTimeout(() => get().remover(id), duracao)
    }

    return id
  },

  remover: (id) => set((estado) => ({ toasts: estado.toasts.filter((t) => t.id !== id) })),
  limpar: () => set({ toasts: [] }),
}))

/** Atalho imperativo — chamável de serviços e handlers, fora de componentes. */
export const toast = {
  sucesso: (titulo: string, descricao?: string) =>
    useToastStore.getState().adicionar({ variante: 'success', titulo, descricao }),
  erro: (titulo: string, descricao?: string) =>
    useToastStore.getState().adicionar({ variante: 'error', titulo, descricao }),
  aviso: (titulo: string, descricao?: string) =>
    useToastStore.getState().adicionar({ variante: 'warning', titulo, descricao }),
  info: (titulo: string, descricao?: string) =>
    useToastStore.getState().adicionar({ variante: 'info', titulo, descricao }),
}
