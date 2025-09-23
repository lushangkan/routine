<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { Difficulty, Importance, type Subtask } from '../../models/event'
import DoneCheckbox from './DoneCheckbox.vue'

const props = withDefaults(
  defineProps<{
    title: string
    timeLabel: string
    importance?: Importance
    isDone?: boolean
    isCurrent?: boolean
    subtasks?: Subtask[]
    isExpanded?: boolean
    costPct?: number
    difficulty?: Difficulty
  }>(),
  {
    importance: Importance.Normal,
    isDone: false,
    isCurrent: false,
    isExpanded: false,
    costPct: 0,
    difficulty: Difficulty.Normal,
  }
)

const emit = defineEmits<{
  (e: 'update:isDone', value: boolean): void
  (e: 'toggle-expand'): void
  (e: 'toggle-subtask', payload: { id: string; done: boolean }): void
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

const subtasks = computed(() => props.subtasks ?? [])
const hasSubtasks = computed(() => subtasks.value.length > 0)

// 精力消耗显示和颜色
const costDisplay = computed(() => {
  const cost = Math.max(1, Math.round(props.costPct))
  return `消耗${cost}%`
})

const difficultyColorClass = computed(() => {
  switch (props.difficulty) {
    case Difficulty.Easy:
      return 'text-neutral-400'
    case Difficulty.Normal:
      return 'text-black'
    case Difficulty.Hard:
      return 'text-orange-600'
    case Difficulty.Extreme:
      return 'text-red-800'
    default:
      return 'text-black'
  }
})

function handleCardClick() {
  if (!hasSubtasks.value) return
  emit('toggle-expand')
}

function handleSubtaskToggle(id: string, done: boolean) {
  emit('toggle-subtask', { id, done })
}
</script>

<template>
  <article class="relative w-full">
    <div
      class="relative flex w-full items-center gap-2 rounded-[15px] border border-neutral-200 bg-white p-2.5 shadow-[0_3px_7px_rgba(0,0,0,0.04),0_12px_14px_rgba(0,0,0,0.035),0_24px_16px_rgba(0,0,0,0.03)] transition-colors"
      :class="[
        hasSubtasks ? 'cursor-pointer select-none' : 'cursor-default',
        props.isCurrent ? 'bg-neutral-50' : 'bg-white',
        hasSubtasks && props.isExpanded ? 'rounded-b-none border-b-0' : '',
      ]" @click="handleCardClick">
      <div class="flex w-6 shrink-0 items-center justify-center text-neutral-400 transition-transform duration-200"
        :class="[
          hasSubtasks ? 'opacity-100' : 'opacity-0',
          props.isExpanded ? 'rotate-180 text-neutral-600' : '',
        ]">
        <ChevronDown v-if="hasSubtasks" :size="16" />
      </div>

      <div class="flex min-h-[46px] flex-1 flex-col justify-between gap-2 px-1">
        <div class="flex items-center gap-2">
          <div class="text-[15px] font-semibold leading-[1.326]">{{ props.title }}</div>
        </div>
        <div class="flex items-center gap-3 py-2 text-[12px] leading-[1.326] text-black/80">
          <span>{{ props.timeLabel }}</span>
          <span :class="difficultyColorClass">{{ costDisplay }}</span>
        </div>
      </div>

      <DoneCheckbox v-model:checked="isDoneProxy" />
    </div>

    <div v-if="hasSubtasks && props.isExpanded"
      class="relative -mt-[1px] overflow-hidden rounded-b-[15px] border border-neutral-200 border-t-0 bg-neutral-100">
      <div class="flex gap-2.5 px-2.5 py-3">
        <div class="w-6 shrink-0" aria-hidden="true"></div>
        <ul class="flex flex-1 flex-col gap-2">
          <li v-for="subtask in subtasks" :key="subtask.id" class="flex items-center gap-3 rounded-lg px-2 py-2">
            <DoneCheckbox :checked="subtask.done" @update:checked="handleSubtaskToggle(subtask.id, $event)"
              :class="['shrink-0', subtask.done ? 'opacity-60' : 'opacity-100']" />
            <span class="text-[13px] leading-[1.35] text-neutral-700 transition-colors"
              :class="subtask.done ? 'text-neutral-400 line-through' : ''">
              {{ subtask.title }}
            </span>
          </li>
        </ul>
      </div>
    </div>

    <div v-if="showImportanceBar" class="pointer-events-none absolute left-0 top-0 h-full w-[14px] rounded-l-[15px]"
      :class="importanceColorClass" />
  </article>
</template>

<style scoped></style>
