<script setup lang="ts">
import { CalendarDays, ChevronDown } from 'lucide-vue-next'
import EnergyPill from './EnergyPill.vue'

const props = withDefaults(
  defineProps<{ 
    dateLabel?: string; 
    pickerOpen?: boolean; 
    energyPercent?: number; 
    minReservePercent?: number 
  }>(),
  { 
    dateLabel: '04/09 星期四', 
    pickerOpen: false, 
    energyPercent: 100, 
    minReservePercent: 20 
  },
)

const emit = defineEmits<{ 
  (e: 'toggle-date-picker'): void;
  (e: 'edit-energy'): void;
}>()

function handleClick() {
  emit('toggle-date-picker')
}

function handleEnergyEdit() {
  emit('edit-energy')
}
</script>

<template>
  <header class="fixed top-0 z-30 flex w-full justify-between px-[24px] py-4 gap-3">
    <button type="button"
      class="flex backdrop-blur-sm max-w-[402px] items-center justify-between rounded-full border border-neutral-200 bg-white/80 px-4 py-2 text-left shadow-sm shrink-0 grow-0"
      @click="handleClick">
      <span class="flex items-center gap-2">
        <CalendarDays :size="18" class="text-neutral-700" />
        <span class="text-[16px] font-medium leading-[1.326] text-neutral-900">{{ props.dateLabel }}</span>
      </span>
      <ChevronDown :size="18"
        :class="['text-neutral-700 transition-transform duration-200', props.pickerOpen ? 'rotate-180' : '']" />
    </button>
    <energy-pill 
      class="md:block" 
      :percent="energyPercent" 
      :min_reserve="minReservePercent"
      @edit="handleEnergyEdit"
    />
  </header>
</template>

<style scoped></style>
