<script setup lang="ts">
import { computed } from 'vue'
import { Importance } from '../../models/event'
import DoneCheckbox from './DoneCheckbox.vue'

const props = withDefaults(
  defineProps<{
    title: string
    timeLabel: string
    importance?: Importance
    isDone?: boolean
    isCurrent?: boolean
  }>(),
  {
    importance: Importance.Normal,
    isDone: false,
    isCurrent: false,
  }
)

const emit = defineEmits<{
  (e: 'update:isDone', value: boolean): void
}>()

// 重要性色条：Low=灰、Normal=无、Medium=黄、High=红
const importanceColorClass = computed(() => {
  switch (props.importance) {
    case Importance.High:
      return 'bg-[#BA1A1A]'
    case Importance.Medium:
      return 'bg-amber-400'
    case Importance.Low:
      return 'bg-neutral-400'
    default:
      return ''
  }
})

const showImportanceBar = computed(() => props.importance !== Importance.Normal)

const isDoneProxy = computed({
  get: () => props.isDone ?? false,
  set: (val: boolean) => emit('update:isDone', val),
})
</script>

<template>
  <!-- 卡片：白底、圆角 15、1px 边框，柔和阴影 -->
  <article
    class="relative flex w-full items-center justify-between gap-2 rounded-[15px] border border-neutral-200 bg-white p-2.5 shadow-[0_3px_7px_rgba(0,0,0,0.04),0_12px_14px_rgba(0,0,0,0.035),0_24px_16px_rgba(0,0,0,0.03)]"
  >
    <!-- Importance bar -->
    <!-- 左侧重要性色条（固定 14px 宽，更贴近设计） -->
    <div
      v-if="showImportanceBar"
      class="absolute left-0 top-0 h-full w-[14px] rounded-l-[15px]"
      :class="importanceColorClass"
    />

    <div class="flex min-h-[46px] flex-1 flex-col justify-between gap-2 px-2 pl-4">
      <div class="flex items-center justify-start gap-2">
        <div class="text-[15px] font-semibold leading-[1.326]">{{ props.title }}</div>
      </div>
      <!-- 次要信息：降低对比度至 80% 更接近设计 -->
      <div class="flex items-center gap-3 py-2 text-[12px] leading-[1.326] text-black/80">
        <span>{{ props.timeLabel }}</span>
      </div>
    </div>

    <!-- Done checkbox (Reka UI) -->
    <DoneCheckbox v-model:checked="isDoneProxy" />
  </article>
</template>

<style scoped></style>
