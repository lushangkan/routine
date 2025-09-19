<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ percent?: number }>(), {
  percent: 50,
})

// Background gradient split at `percent`.
const gradientStyle = computed(() => ({
  background: `linear-gradient(90deg, #000 0%, #000 ${props.percent}%, #fff ${props.percent}%, #fff 100%)`,
}))

const label = computed(() => `剩余能量 ${props.percent}%`)
</script>

<template>
  <div class="relative h-[23.61px] w-[172.03px] overflow-hidden rounded-[10px] border-2 border-black"
    :style="gradientStyle">
    <div class="absolute inset-0 grid place-items-center">
      <span class="absolute text-[12px] font-semibold text-white" style="mix-blend-mode: difference;">
        <span>{{ label }}</span>
      </span>

    </div>
  </div>
</template>

<style scoped></style>
