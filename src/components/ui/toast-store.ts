import { create } from 'zustand'

type Tone = 'success' | 'error'

interface ToastItem {
  id: number
  text: string
  tone: Tone
}

interface ToastState {
  current: ToastItem | null
  show: (text: string, tone?: Tone) => void
  dismiss: (id: number) => void
}

const DURATION_MS = 2600
let nextId = 1
let timer: ReturnType<typeof setTimeout> | undefined

export const useToastStore = create<ToastState>((set, get) => ({
  current: null,
  show: (text, tone = 'success') => {
    const id = nextId++
    set({ current: { id, text, tone } })
    clearTimeout(timer)
    timer = setTimeout(() => {
      get().dismiss(id)
    }, DURATION_MS)
  },
  dismiss: (id) => {
    if (get().current?.id === id) set({ current: null })
  },
}))

/** Muestra una confirmación breve ("Gasto añadido") que desaparece sola. */
export function toast(text: string, tone: Tone = 'success') {
  useToastStore.getState().show(text, tone)
}
