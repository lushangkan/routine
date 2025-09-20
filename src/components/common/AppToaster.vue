<script setup lang="ts">
defineOptions({ name: 'AppToaster' })
import { onBeforeUnmount } from 'vue'
import {
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastRoot,
  ToastTitle,
  ToastViewport,
} from 'reka-ui'
import { type ToastVariant, useToast } from '@/composables/useToast'

const { toasts, removeToast } = useToast()

const removalTimers = new Map<string, number>()

function getVariantClasses(variant: ToastVariant) {
  switch (variant) {
    case 'success':
      return 'border-emerald-300 bg-emerald-50/95 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/10 dark:text-emerald-100'
    case 'error':
      return 'border-rose-300 bg-rose-50/95 text-rose-900 dark:border-rose-400/60 dark:bg-rose-500/10 dark:text-rose-100'
    default:
      return 'border-neutral-200 bg-white/95 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900/90 dark:text-neutral-100'
  }
}

function scheduleRemoval(id: string, open: boolean) {
  const existing = removalTimers.get(id)
  if (open) {
    if (existing) {
      window.clearTimeout(existing)
      removalTimers.delete(id)
    }
    return
  }

  if (existing) return

  const timer = window.setTimeout(() => {
    removeToast(id)
    removalTimers.delete(id)
  }, 220)

  removalTimers.set(id, timer)
}

onBeforeUnmount(() => {
  removalTimers.forEach((timer) => window.clearTimeout(timer))
  removalTimers.clear()
})
</script>

<template>
  <ToastProvider label="通知" :duration="4500" swipe-direction="up">
    <ToastViewport
      class="pointer-events-none fixed left-1/2 top-0 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 pb-6 focus:outline-none"
      style="padding-top: calc(env(safe-area-inset-top, 0px) + 1rem)"
    />
    <ToastRoot
      v-for="item in toasts"
      :key="item.id"
      v-model:open="item.open"
      :duration="item.duration"
      :class="[
        'pointer-events-auto relative w-full overflow-hidden rounded-2xl border px-4 py-3 shadow-lg ring-1 ring-black/5 backdrop-blur transition data-[swipe=move]:translate-y-[var(--reka-toast-swipe-move-y)] data-[swipe=end]:translate-y-[var(--reka-toast-swipe-end-y)]',
        getVariantClasses(item.variant),
      ]"
      @update:open="(open: boolean) => scheduleRemoval(item.id, open)"
    >
      <div class="flex items-start gap-3">
        <div class="flex-1">
          <ToastTitle class="text-[15px] font-semibold leading-tight">
            {{ item.title }}
          </ToastTitle>
          <ToastDescription v-if="item.description" class="mt-1 text-[13px] leading-snug text-neutral-600 dark:text-neutral-300">
            {{ item.description }}
          </ToastDescription>
        </div>
        <ToastClose as-child>
          <button
            type="button"
            class="rounded-full p-1 text-[13px] text-neutral-500 transition hover:bg-black/5 hover:text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="关闭通知"
          >
            ✕
          </button>
        </ToastClose>
      </div>
    </ToastRoot>
  </ToastProvider>
</template>
