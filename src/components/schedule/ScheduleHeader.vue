<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    dateLabel?: string
    open?: boolean
  }>(),
  { dateLabel: '04/09 星期四', open: false },
)

const emit = defineEmits<{ (e: 'toggle'): void }>()

function handleClick() {
  emit('toggle')
}
</script>

<template>
  <button
    type="button"
    class="flex w-full items-center justify-between gap-3 rounded-[22px] border border-neutral-200 bg-white px-5 py-4 text-left text-[16px] font-medium leading-[1.326] text-neutral-900 shadow-[0_10px_26px_rgba(15,23,42,0.14)] transition active:scale-[0.99]"
    :aria-expanded="props.open"
    @click="handleClick"
  >
    <span>{{ props.dateLabel }}</span>
    <ChevronDown
      class="h-5 w-5 text-neutral-500 transition-transform duration-200"
      :class="props.open ? 'rotate-180' : ''"
      aria-hidden="true"
    />
  </button>
</template>

<style scoped></style>

