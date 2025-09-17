<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ percent?: number }>(), {
  percent: 70,
})

// Background gradient split at `percent`.
const gradientStyle = computed(() => ({
  background: `linear-gradient(90deg, #000 0%, #000 ${props.percent}%, #fff ${props.percent}%, #fff 100%)`,
}))

// Two clipped text layers to ensure readability on black/white backgrounds.
const leftClip = computed(() => ({ clipPath: `inset(0 ${100 - props.percent}% 0 0)` }))
const rightClip = computed(() => ({ clipPath: `inset(0 0 0 ${props.percent}%)` }))
const label = computed(() => `剩余能量 ${props.percent}%`)
</script>

<template>
  <div
    class="relative h-[23.61px] w-[172.03px] overflow-hidden rounded-[10px] border-2 border-black"
    :style="gradientStyle"
  >
    <div class="absolute inset-0 grid place-items-center">
      <!-- White text on black side -->
      <span class="absolute text-[12px] font-semibold text-white" :style="leftClip">{{ label }}</span>
      <!-- Black text on white side -->
      <span class="absolute text-[12px] font-semibold text-black" :style="rightClip">{{ label }}</span>
    </div>
  </div>
</template>

<style scoped></style>

