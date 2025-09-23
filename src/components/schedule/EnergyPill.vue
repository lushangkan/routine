<script setup lang="ts">
import { SquarePen } from 'lucide-vue-next';
import { computed } from 'vue'

const props = withDefaults(defineProps<{ percent?: number, min_reserve?: number }>(), {
  percent: 50,
  min_reserve: 20,
})

const emit = defineEmits<{ edit: [] }>()

// Background gradient split at `percent`.
const gradientStyle = computed(() => ({
  background: `linear-gradient(90deg, #BA1A1A 0%, #BA1A1A ${props.min_reserve}%, #000 ${props.min_reserve}%, #000 ${props.percent}%, #fff ${props.percent}%, #fff 100%)`,
}))

const label = computed(() => `剩余能量 ${props.percent}%`)

function handleEditClick() {
  emit('edit')
}
</script>

<template>
  <div
    class="flex-1 relative flex justify-center items-center backdrop-blur-sm shadow-md h-auto my-0.5 w-42 overflow-hidden rounded-full outline-1 outline-black/30"
    :style="gradientStyle">
    <span class="text-[12px] font-semibold text-white text-center mix-blend-difference">
      {{ label }}
    </span>
  </div>
  <button
    type="button"
    class="text-black p-2 backdrop-blur-sm shadow-sm rounded-full border border-black/20 h-11 w-11 flex justify-center items-center shrink-0 grow-0"
    aria-label="编辑今日能量"
    @click="handleEditClick"
  >
    <SquarePen class="w-[18px] h-[18px] stroke-2" />
  </button>
</template>

<style scoped></style>
