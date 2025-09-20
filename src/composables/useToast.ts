import { nanoid } from 'nanoid'
import { ref } from 'vue'

export type ToastVariant = 'default' | 'success' | 'error'

export interface ToastMessage {
  id: string
  title: string
  description?: string
  variant: ToastVariant
  duration: number
  open: boolean
}

export interface ToastOptions {
  id?: string
  title: string
  description?: string
  variant?: ToastVariant
  duration?: number
}

const DEFAULT_DURATION = 4500

const toasts = ref<ToastMessage[]>([])

function pushToast(options: ToastOptions): ToastMessage {
  const toast: ToastMessage = {
    id: options.id ?? nanoid(),
    title: options.title,
    description: options.description,
    variant: options.variant ?? 'default',
    duration: options.duration ?? DEFAULT_DURATION,
    open: true,
  }

  toasts.value = [...toasts.value, toast]
  return toast
}

function dismissToast(id: string) {
  const target = toasts.value.find((item) => item.id === id)
  if (target) {
    target.open = false
  }
}

function removeToast(id: string) {
  toasts.value = toasts.value.filter((item) => item.id !== id)
}

function showToast(options: ToastOptions) {
  const toast = pushToast(options)
  return {
    id: toast.id,
    dismiss: () => dismissToast(toast.id),
  }
}

export const toast = Object.assign(showToast, {
  success(title: string, options: Omit<ToastOptions, 'title' | 'variant'> = {}) {
    return showToast({ ...options, title, variant: 'success' })
  },
  error(title: string, options: Omit<ToastOptions, 'title' | 'variant'> = {}) {
    return showToast({ ...options, title, variant: 'error' })
  },
})

export function useToast() {
  return {
    toasts,
    dismissToast,
    removeToast,
  }
}
