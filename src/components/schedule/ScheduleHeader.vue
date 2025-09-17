<script setup lang="ts">
import EnergyPill from './EnergyPill.vue'

const props = withDefaults(
  defineProps<{ dateLabel?: string; energyPercent?: number }>(),
  { dateLabel: '04/09 星期四', energyPercent: 70 }
)
</script>

<template>
  <header class="flex w-full items-center justify-between gap-[55px] px-[2px]">
    <h1 class="text-[16px] font-medium leading-[1.326]">{{ props.dateLabel }}</h1>
    <EnergyPill :percent="props.energyPercent" />
  </header>
</template>

<style scoped></style>

