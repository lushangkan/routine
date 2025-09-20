<script setup lang="ts">
import { Plus } from 'lucide-vue-next'

const emit = defineEmits<{ (e: 'click', event: MouseEvent): void }>()

function handleClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <button
    type="button"
    class="grid h-[65px] w-[65px] place-items-center rounded-full border border-neutral-500 bg-black shadow-[0px_2px_4px_rgba(0,0,0,0.1),0px_8px_8px_rgba(0,0,0,0.09),0px_17px_10px_rgba(0,0,0,0.05),0px_31px_12px_rgba(0,0,0,0.01),0px_48px_13px_rgba(0,0,0,0)]"
    aria-label="新增"
    @click="handleClick"
  >
    <Plus class="text-white stroke-4" :size="24" />
  </button>
</template>

<style scoped></style>

