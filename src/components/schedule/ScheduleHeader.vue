<script setup lang="ts">
import { CalendarDays, ChevronDown } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{ dateLabel?: string; pickerOpen?: boolean }>(),
  { dateLabel: '04/09 星期四', pickerOpen: false },
)

const emit = defineEmits<{ (e: 'toggle-date-picker'): void }>()

function handleClick() {
  emit('toggle-date-picker')
}
</script>

<template>
  <header class="fixed top-0 z-30 flex w-full justify-center px-[24px] py-4 backdrop-blur-sm">
    <button
      type="button"
      class="flex w-full max-w-[402px] items-center justify-between rounded-full border border-neutral-200 bg-white/80 px-4 py-2 text-left shadow-sm"
      @click="handleClick"
    >
      <span class="flex items-center gap-2">
        <CalendarDays :size="18" class="text-neutral-700" />
        <span class="text-[16px] font-medium leading-[1.326] text-neutral-900">{{ props.dateLabel }}</span>
      </span>
      <ChevronDown
        :size="18"
        :class="['text-neutral-700 transition-transform duration-200', props.pickerOpen ? 'rotate-180' : '']"
      />
    </button>
  </header>
</template>

<style scoped></style>

