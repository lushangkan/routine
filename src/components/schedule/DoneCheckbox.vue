<script setup lang="ts">
import { CheckboxRoot, CheckboxIndicator } from 'reka-ui'
import { computed } from 'vue'
import { Check } from 'lucide-vue-next'

const props = withDefaults(defineProps<{ checked?: boolean }>(), {
  checked: false,
})

// 视觉规范：
// - 已完成：白底、2px 深色描边、黑色勾（与设计一致）
// - 未完成：白底、2px 灰色描边、无勾
const boxClass = computed(() =>
  props.checked
    ? 'border-neutral-900 bg-white text-neutral-900'
    : 'border-neutral-400 bg-white text-transparent'
)
</script>

<template>
  <!-- 使用 Reka UI 的 Checkbox，但此处为纯样式演示，禁用交互 -->
  <CheckboxRoot
    :checked="props.checked"
    disabled
    aria-label="已完成"
    class="grid h-[19px] w-[19px] place-items-center rounded-[5px] border-2 transition-colors"
    :class="boxClass"
  >
    <CheckboxIndicator>
      <Check :size="14" />
    </CheckboxIndicator>
  </CheckboxRoot>

</template>

<style scoped></style>
