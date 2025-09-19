<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ minutes: number; isCurrent?: boolean }>(), {
  isCurrent: false,
})

const label = computed(() => {
  const m = Math.round(props.minutes)
  if (m <= 0) return '0分钟'
  const h = Math.floor(m / 60)
  const mm = m % 60
  if (h > 0 && mm === 0) return `${h}小时`
  if (h === 0) return `${m}分钟`
  return `${h}小时${mm}分钟`
})
</script>

<template>
  <!-- 时间分割标记：更深的虚线与更浅的文字，更大留白 -->
  <div class="flex items-center gap-4 px-2 py-3">
    <div class="h-[42px] w-0 border-l-[3px] border-[#7D7D7D] border-dashed" />
    <div class="text-[15px] font-medium text-[#747474]">{{ label }}</div>
  </div>
  
</template>

<style scoped></style>
