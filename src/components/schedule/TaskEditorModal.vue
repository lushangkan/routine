<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  Label,
  RadioGroupItem,
  RadioGroupRoot,
  SwitchRoot,
  SwitchThumb,
} from 'reka-ui'
import { Importance, type CalendarEvent, type Subtask } from '@/models/event'
import {
  defaultEventRange,
  parseDateTimeLocal,
  toDateTimeLocalValue,
} from '@/utils/datetime'
import { nanoid } from 'nanoid'

export interface TaskEditorSubmitPayload {
  id?: string
  title: string
  description?: string
  start?: string
  durationMin: number
  importance: Importance
  isDone: boolean
  subtasks?: Subtask[]
  createdAt: string
  updatedAt: string
  timezone: string
}

const props = withDefaults(
  defineProps<{
    open: boolean
    mode?: 'create' | 'edit'
    event: CalendarEvent | null
    eventsForDay: CalendarEvent[]
    defaultDay?: Date | null
  }>(),
  {
    mode: 'create',
  },
)

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'submit', payload: TaskEditorSubmitPayload): void
}>()

interface FormState {
  id?: string
  title: string
  description: string
  startLocal: string
  durationMin: number
  isFixed: boolean
  importance: Importance
  isDone: boolean
  subtasks: Subtask[]
}

const formState = reactive<FormState>({
  id: undefined,
  title: '',
  description: '',
  startLocal: '',
  durationMin: 30,
  isFixed: false,
  importance: Importance.Normal,
  isDone: false,
  subtasks: [],
})

const metaCreatedAt = ref('')
const metaTimezone = ref(Intl.DateTimeFormat().resolvedOptions().timeZone)
const titleInputRef = ref<HTMLInputElement | null>(null)
const errorMessage = ref('')
const isInternalSubmitting = ref(false)

const startDate = computed(() => (formState.isFixed ? parseDateTimeLocal(formState.startLocal) : null))
const endDate = computed(() => {
  if (!formState.isFixed) return null
  const s = startDate.value
  if (!s) return null
  return new Date(s.getTime() + Math.max(0, Math.round(formState.durationMin)) * 60000)
})

const conflictingEvent = computed(() => {
  if (!formState.isFixed || !startDate.value || !endDate.value) return null
  return (
    props.eventsForDay.find((evt) => {
      if (!evt.start) return false // 仅与固定任务比较
      if (props.mode === 'edit' && props.event && evt.id === props.event.id) return false
      const evtStart = new Date(evt.start)
      const evtEnd = new Date(evtStart.getTime() + (evt.durationMin ?? 0) * 60000)
      return startDate.value! < evtEnd && endDate.value! > evtStart
    }) ?? null
  )
})

const isRangeInvalid = computed(() => {
  if (!formState.isFixed) return false
  if (!startDate.value || !endDate.value) return true
  return startDate.value >= endDate.value
})

const importanceModel = computed({
  get: () => String(formState.importance),
  set: (val: string) => {
    formState.importance = Number(val) as Importance
  },
})

const taskTypeModel = computed({
  get: () => (formState.isFixed ? 'fixed' : 'flex'),
  set: (val: string) => {
    formState.isFixed = val === 'fixed'
  },
})

const keyboardOffset = ref(0)

function handleViewportChange() {
  const viewport = window.visualViewport
  if (!viewport) {
    keyboardOffset.value = 0
    return
  }
  const offset = window.innerHeight - viewport.height - viewport.offsetTop
  keyboardOffset.value = offset > 0 ? offset : 0
}

onMounted(() => {
  const viewport = window.visualViewport
  if (!viewport) return
  viewport.addEventListener('resize', handleViewportChange)
  viewport.addEventListener('scroll', handleViewportChange)
})

onBeforeUnmount(() => {
  const viewport = window.visualViewport
  if (!viewport) return
  viewport.removeEventListener('resize', handleViewportChange)
  viewport.removeEventListener('scroll', handleViewportChange)
})

watch(
  () => props.open,
  async (value) => {
    if (value) {
      initialiseForm()
      await nextTick()
      handleViewportChange()
      titleInputRef.value?.focus()
    } else {
      errorMessage.value = ''
      isInternalSubmitting.value = false
      keyboardOffset.value = 0
    }
  },
)

watch(
  () => props.event,
  () => {
    if (props.open) {
      initialiseForm()
    }
  },
)

watch(
  () => [formState.title, formState.startLocal, formState.durationMin, formState.isFixed],
  () => {
    if (errorMessage.value) {
      errorMessage.value = ''
    }
  },
)

function initialiseForm() {
  errorMessage.value = ''
  isInternalSubmitting.value = false
  if (props.mode === 'edit' && props.event) {
    const { event } = props
    formState.id = event.id
    formState.title = event.title
    formState.description = event.description ?? ''
    formState.isFixed = !!event.start
    formState.startLocal = event.start ? toDateTimeLocalValue(new Date(event.start)) : ''
    formState.durationMin = event.durationMin
    formState.importance = event.importance
    formState.isDone = event.isDone
    formState.subtasks = event.subtasks ? event.subtasks.map((item) => ({ ...item })) : []
    metaCreatedAt.value = event.createdAt
    metaTimezone.value = event.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  } else {
    const { start } = defaultEventRange(props.defaultDay ?? undefined)
    formState.id = undefined
    formState.title = ''
    formState.description = ''
    formState.isFixed = false // 默认灵活任务
    formState.startLocal = toDateTimeLocalValue(start)
    formState.durationMin = 30
    formState.importance = Importance.Normal
    formState.isDone = false
    formState.subtasks = []
    metaCreatedAt.value = new Date().toISOString()
    metaTimezone.value = Intl.DateTimeFormat().resolvedOptions().timeZone
  }
}

const contentStyle = computed(() => {
  const translate = keyboardOffset.value > 0 ? `translateY(-${keyboardOffset.value}px)` : undefined
  return translate ? ({ transform: translate } as const) : undefined
})

function handleClose() {
  emit('update:open', false)
}

function addSubtask() {
  formState.subtasks = [
    ...formState.subtasks,
    { id: nanoid(), title: '', done: false },
  ]
}

function removeSubtask(id: string) {
  formState.subtasks = formState.subtasks.filter((item) => item.id !== id)
}

function sanitiseSubtasks(): Subtask[] | undefined {
  const cleaned = formState.subtasks
    .map((item) => ({ ...item, title: item.title.trim() }))
    .filter((item) => item.title.length > 0)
  return cleaned.length > 0 ? cleaned : undefined
}

function handleSubmit() {
  if (isInternalSubmitting.value) return

  const trimmedTitle = formState.title.trim()
  if (!trimmedTitle) {
    errorMessage.value = '请填写标题'
    return
  }
  if (formState.durationMin <= 0 || !Number.isFinite(formState.durationMin)) {
    errorMessage.value = '请填写有效的时长（分钟）'
    return
  }
  if (formState.isFixed) {
    if (!startDate.value) {
      errorMessage.value = '请填写开始时间'
      return
    }
    if (isRangeInvalid.value) {
      errorMessage.value = '结束时间必须晚于开始时间'
      return
    }
    if (conflictingEvent.value) {
      errorMessage.value = '该时间段与其它日程冲突'
      return
    }
  }

  isInternalSubmitting.value = true
  const nowISO = new Date().toISOString()
  const payload: TaskEditorSubmitPayload = {
    id: formState.id,
    title: trimmedTitle,
    description: formState.description.trim() || undefined,
    start: formState.isFixed && startDate.value ? startDate.value.toISOString() : undefined,
    durationMin: Math.round(formState.durationMin),
    importance: formState.importance,
    isDone: formState.isDone,
    subtasks: sanitiseSubtasks(),
    createdAt: formState.id ? metaCreatedAt.value : nowISO,
    updatedAt: nowISO,
    timezone: metaTimezone.value,
  }

  emit('submit', payload)
  isInternalSubmitting.value = false
}

const saveDisabled = computed(() => {
  if (isInternalSubmitting.value) return true
  if (!formState.title.trim()) return true
  if (formState.durationMin <= 0) return true
  if (formState.isFixed) {
    if (!startDate.value) return true
    if (isRangeInvalid.value) return true
    if (conflictingEvent.value) return true
  }
  return false
})
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-20" />
      <DialogContent
        :style="contentStyle"
        class="z-20 fixed left-0 bottom-0 flex h-[60%] w-full max-h-[720px] flex-col rounded-t-3xl border border-neutral-200 border-b-0 bg-white px-5 pb-5 pt-4 shadow-[0_-12px_32px_rgba(0,0,0,0.12)]"
      >
        <header class="flex items-center justify-between pb-2">
          <DialogTitle class="text-[18px] font-semibold text-neutral-900">
            {{ mode === 'edit' ? '编辑日程' : '新增日程' }}
          </DialogTitle>
          <DialogClose as-child>
            <button
              type="button"
              class="rounded-full px-3 py-1 text-[13px] text-neutral-500 transition hover:bg-neutral-100"
              @click="handleClose"
            >
              关闭
            </button>
          </DialogClose>
        </header>

        <form class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1" @submit.prevent="handleSubmit">
          <div class="flex flex-col gap-2">
            <Label for="task-title" class="text-[13px] font-medium text-neutral-700">标题 *</Label>
            <input
              id="task-title"
              ref="titleInputRef"
              v-model="formState.title"
              type="text"
              class="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-[15px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
              placeholder="例如：下午会议"
              autocomplete="off"
            />
          </div>

          <div class="flex flex-col gap-2">
            <Label for="task-desc" class="text-[13px] font-medium text-neutral-700">简介</Label>
            <textarea
              id="task-desc"
              v-model="formState.description"
              rows="3"
              class="w-full resize-none rounded-xl border border-neutral-300 bg-white px-3 py-2 text-[15px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
              placeholder="补充说明"
            />
          </div>

          <div class="flex flex-col gap-3">
            <Label class="text-[13px] font-medium text-neutral-700">任务类型</Label>
            <RadioGroupRoot v-model="taskTypeModel" class="grid grid-cols-2 gap-2">
              <RadioGroupItem value="flex" class="rounded-xl border border-neutral-300 px-3 py-2 text-left text-[13px] text-neutral-700 transition data-[state=checked]:border-neutral-900 data-[state=checked]:bg-neutral-900 data-[state=checked]:text-white">
                灵活任务
              </RadioGroupItem>
              <RadioGroupItem value="fixed" class="rounded-xl border border-neutral-300 px-3 py-2 text-left text-[13px] text-neutral-700 transition data-[state=checked]:border-neutral-900 data-[state=checked]:bg-neutral-900 data-[state=checked]:text-white">
                固定任务
              </RadioGroupItem>
            </RadioGroupRoot>
          </div>

          <div class="flex flex-col gap-3">
            <div class="flex flex-col gap-2">
              <Label class="text-[13px] font-medium text-neutral-700">时长（分钟） *</Label>
              <input
                v-model.number="formState.durationMin"
                inputmode="numeric"
                type="number"
                min="1"
                step="1"
                class="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-[15px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
                placeholder="例如 45"
              />
            </div>
            <div v-if="formState.isFixed" class="flex flex-col gap-2">
              <Label class="text-[13px] font-medium text-neutral-700">开始时间 *</Label>
              <input
                v-model="formState.startLocal"
                type="datetime-local"
                class="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-[15px] text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
              <p v-if="isRangeInvalid" class="text-[12px] text-neutral-600">结束时间需晚于开始时间</p>
              <p v-if="conflictingEvent" class="text-[12px] text-neutral-600">
                与「{{ conflictingEvent.title }}」时间冲突，请调整后再保存
              </p>
            </div>
          </div>

          <div class="flex flex-col gap-3">
            <Label class="text-[13px] font-medium text-neutral-700">重要性</Label>
            <RadioGroupRoot
              v-model="importanceModel"
              class="grid grid-cols-2 gap-2"
              aria-label="重要性选择"
            >
              <RadioGroupItem
                v-for="option in [
                  { label: '普通', value: Importance.Normal },
                  { label: '较低', value: Importance.Low },
                  { label: '较高', value: Importance.Medium },
                  { label: '最高', value: Importance.High },
                ]"
                :key="option.value"
                :value="String(option.value)"
                class="rounded-xl border border-neutral-300 px-3 py-2 text-left text-[13px] text-neutral-700 transition data-[state=checked]:border-neutral-900 data-[state=checked]:bg-neutral-900 data-[state=checked]:text-white"
              >
                <span>{{ option.label }}</span>
              </RadioGroupItem>
            </RadioGroupRoot>
          </div>

          <div class="flex flex-col gap-3">
            <Label class="text-[13px] font-medium text-neutral-700">子任务</Label>
            <div v-if="formState.subtasks.length === 0" class="rounded-xl border border-dashed border-neutral-300 px-4 py-3 text-[13px] text-neutral-500">
              暂无子任务，可下方添加
            </div>
            <div
              v-for="item in formState.subtasks"
              :key="item.id"
              class="flex items-center gap-2 rounded-xl border border-neutral-300 px-3 py-2"
            >
              <input
                v-model="item.title"
                type="text"
                class="flex-1 bg-transparent text-[14px] text-neutral-900 focus:outline-none"
                placeholder="子任务内容"
              />
              <label class="flex items-center gap-2 text-[12px] text-neutral-600">
                <input v-model="item.done" type="checkbox" class="h-4 w-4 rounded border border-neutral-400" />
                完成
              </label>
              <button
                type="button"
                class="rounded-full border border-neutral-300 px-2 py-1 text-[12px] text-neutral-600"
                @click="removeSubtask(item.id)"
              >
                删除
              </button>
            </div>
            <button
              type="button"
              class="w-full rounded-xl border border-neutral-400 px-3 py-2 text-[13px] text-neutral-700"
              @click="addSubtask"
            >
              + 添加子任务
            </button>
          </div>

          <div class="flex flex-col gap-2">
            <Label class="text-[13px] font-medium text-neutral-700">任务完成状态</Label>
            <div class="flex items-center justify-between rounded-xl border border-neutral-300 px-3 py-3">
              <span class="text-[14px] text-neutral-700">已完成</span>
              <SwitchRoot
                v-model="formState.isDone"
                class="relative inline-flex h-6 w-12 items-center rounded-full border border-neutral-400 bg-white transition data-[state=checked]:border-neutral-900 data-[state=checked]:bg-neutral-900"
                aria-label="是否完成"
              >
                <SwitchThumb
                  class="block h-4 w-4 translate-x-1 rounded-full bg-neutral-400 transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-white"
                />
              </SwitchRoot>
            </div>
          </div>

          <div v-if="errorMessage" class="rounded-xl border border-neutral-900 bg-neutral-100 px-3 py-2 text-[13px] text-neutral-900">
            {{ errorMessage }}
          </div>

          <div class="mt-auto flex items-center justify-end gap-3 pt-2">
            <DialogClose as-child>
              <button
                type="button"
                class="rounded-full border border-neutral-300 px-4 py-2 text-[14px] text-neutral-600"
                @click="handleClose"
              >
                取消
              </button>
            </DialogClose>
            <button
              type="submit"
              class="rounded-full bg-neutral-900 px-5 py-2 text-[14px] font-medium text-white disabled:opacity-40"
              :disabled="saveDisabled"
            >
              保存
            </button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
