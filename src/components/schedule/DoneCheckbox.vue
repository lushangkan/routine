<script setup lang="ts">
import { computed } from 'vue'
import { Check } from 'lucide-vue-next'

// v-model:checked
const checkedModel = defineModel<boolean>('checked', { default: false })

// 视觉规范：
// - 已完成：白底、2px 深色描边、黑色勾（与设计一致）
// - 未完成：白底、2px 灰色描边、无勾
const boxClass = computed(() =>
  checkedModel.value
    ? 'border-neutral-900 bg-white text-neutral-900'
    : 'border-neutral-400 bg-white text-transparent'
)

function toggle() {
  checkedModel.value = !checkedModel.value
}
</script>

<template>
  <!-- 自定义 Checkbox，支持键盘与鼠标交互 -->
  <div
    role="checkbox"
    :aria-checked="checkedModel"
    tabindex="0"
    @click.stop.prevent="toggle"
    @keydown.space.prevent="toggle"
    @keydown.enter.prevent="toggle"
    aria-label="已完成"
    class="grid h-[19px] w-[19px] cursor-pointer select-none place-items-center rounded-[5px] border-2 transition-colors"
    :class="boxClass"
  >
    <Check :size="14" />
  </div>

</template>

<style scoped></style>
