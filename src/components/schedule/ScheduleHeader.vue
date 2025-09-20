<script setup lang="ts">
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{ dateLabel?: string }>(),
  { dateLabel: '04/09 星期四' },
)

const emit = defineEmits<{
  (e: 'open-date-picker'): void
  (e: 'go-prev'): void
  (e: 'go-next'): void
}>()

function handlePrevClick() {
  emit('go-prev')
}

function handleNextClick() {
  emit('go-next')
}

function handleDatePicker() {
  emit('open-date-picker')
}
</script>

<template>
  <header
    class="fixed top-0 z-20 flex w-full items-center justify-center px-4 pt-[calc(env(safe-area-inset-top,0px)+12px)] pb-3 backdrop-blur-md"
  >
    <div class="flex w-full max-w-[420px] items-center gap-3 rounded-2xl border border-white/20 bg-white/80 px-3 py-2 shadow-sm">
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-neutral-600 shadow-sm"
        aria-label="上一天"
        @click="handlePrevClick"
      >
        <ChevronLeft class="h-5 w-5" />
      </button>
      <button
        type="button"
        class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-3 py-2 text-[15px] font-medium text-white"
        @click="handleDatePicker"
      >
        <span class="truncate">{{ props.dateLabel }}</span>
        <ChevronDown class="h-4 w-4" />
      </button>
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-neutral-600 shadow-sm"
        aria-label="下一天"
        @click="handleNextClick"
      >
        <ChevronRight class="h-5 w-5" />
      </button>
    </div>
  </header>
</template>

<style scoped></style>

