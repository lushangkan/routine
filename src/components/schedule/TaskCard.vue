<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { Importance, type Subtask } from '../../models/event'
import DoneCheckbox from './DoneCheckbox.vue'

const props = withDefaults(
  defineProps<{
    title: string
    timeLabel: string
    importance?: Importance
    isDone?: boolean
    isCurrent?: boolean
    subtasks?: Subtask[]
  }>(),
  {
    importance: Importance.Normal,
    isDone: false,
    isCurrent: false,
    subtasks: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:isDone', value: boolean): void
  (e: 'toggle-subtask', subtaskId: string, value: boolean): void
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

const hasSubtasks = computed(() => (props.subtasks?.length ?? 0) > 0)

const isExpanded = ref(false)

const cardLeftPaddingClass = computed(() =>
  showImportanceBar.value ? 'pl-[26px]' : 'pl-3',
)

watch(hasSubtasks, (value) => {
  if (!value) {
    isExpanded.value = false
  }
})

function handleCardClick() {
  if (!hasSubtasks.value) return
  isExpanded.value = !isExpanded.value
}

function handleSubtaskToggle(subtaskId: string, value: boolean) {
  emit('toggle-subtask', subtaskId, value)
}

function handleSubtaskRowClick(subtask: Subtask) {
  emit('toggle-subtask', subtask.id, !subtask.done)
}
</script>

<template>
  <!-- 卡片：白底、圆角 15、1px 边框，柔和阴影 -->
  <article
    class="relative w-full overflow-hidden rounded-[15px] border border-neutral-200 bg-white shadow-[0_3px_7px_rgba(0,0,0,0.04),0_12px_14px_rgba(0,0,0,0.035),0_24px_16px_rgba(0,0,0,0.03)]"
  >
    <div
      class="relative z-10 flex items-center gap-2 pr-3 py-2.5 transition-colors"
      :class="[
        cardLeftPaddingClass,
        hasSubtasks ? 'cursor-pointer active:bg-neutral-50' : '',
      ]"
      :role="hasSubtasks ? 'button' : undefined"
      :aria-expanded="hasSubtasks ? isExpanded : undefined"
      :tabindex="hasSubtasks ? 0 : undefined"
      @click="handleCardClick"
      @keydown.enter.prevent="handleCardClick"
      @keydown.space.prevent="handleCardClick"
    >
      <div
        class="flex h-full w-5 shrink-0 items-center justify-center text-neutral-500 transition-transform"
        :class="[
          hasSubtasks ? 'opacity-100' : 'opacity-0',
          isExpanded ? 'rotate-180' : '',
        ]"
        aria-hidden="true"
      >
        <ChevronDown :size="18" />
      </div>
      <div class="flex min-h-[46px] flex-1 flex-col justify-between gap-2">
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
    </div>

    <div
      v-if="hasSubtasks && isExpanded"
      class="relative z-10 bg-neutral-100 pr-3 pb-3 pt-2"
      :class="cardLeftPaddingClass"
    >
      <div class="flex items-start gap-2">
        <div class="w-5 shrink-0" aria-hidden="true"></div>
        <ul class="flex flex-1 flex-col gap-2 text-[14px] leading-[1.3] text-neutral-700">
          <li
            v-for="subtask in props.subtasks"
            :key="subtask.id"
            class="flex items-center gap-3"
            :class="subtask.done ? 'opacity-60' : ''"
          >
            <DoneCheckbox
              :checked="subtask.done"
              @update:checked="handleSubtaskToggle(subtask.id, $event)"
            />
            <button
              type="button"
              class="flex-1 rounded-md bg-transparent px-1 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-300"
              @click="handleSubtaskRowClick(subtask)"
            >
              <span :class="subtask.done ? 'line-through text-neutral-500' : ''">
                {{ subtask.title }}
              </span>
            </button>
          </li>
        </ul>
      </div>
    </div>

    <!-- Importance bar -->
    <!-- 左侧重要性色条（固定 14px 宽，更贴近设计） -->
    <div
      v-if="showImportanceBar"
      class="pointer-events-none absolute left-0 top-0 h-full w-[14px] rounded-l-[15px]"
      :class="importanceColorClass"
    />
  </article>
</template>

<style scoped></style>
