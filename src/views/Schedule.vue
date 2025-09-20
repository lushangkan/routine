<script setup lang="ts">
defineOptions({ name: 'ScheduleView' })
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import ScheduleHeader from '../components/schedule/ScheduleHeader.vue'
import TaskCard from '../components/schedule/TaskCard.vue'
import FabAdd from '../components/common/FabAdd.vue'
import TaskActionPopover from '../components/schedule/TaskActionPopover.vue'
import TaskEditorModal, {
  type TaskEditorSubmitPayload,
} from '../components/schedule/TaskEditorModal.vue'
import { Importance, type CalendarEvent, type Subtask } from '../models/event'
import { useDayEvents } from '@/composables/useDayEvents'
import { toast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'
import { deleteEvent, updateEvent, swapOrders, addEventWithRules, updateEventWithRules } from '@/db'
import { nanoid } from 'nanoid'
import ScheduleDatePicker from '@/components/schedule/ScheduleDatePicker.vue'
import { toDayKey, formatDuration, endFromStartAndDuration } from '@/utils/datetime'

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

const selectedDate = ref(startOfDay(new Date()))
const datePickerOpen = ref(false)
const { events: eventsRaw, loading } = useDayEvents(selectedDate)

type UiEvent = {
  id: string
  title: string
  start?: Date
  durationMin: number
  importance: Importance
  isDone: boolean
  description?: string
  subtasks: Subtask[]
  order: number
  dayKey: string
  raw: CalendarEvent
  isCurrent: boolean
}

function formatLabel(d: Date) {
  const h = d.getHours()
  const m = d.getMinutes().toString().padStart(2, '0')
  const isAM = h < 12
  const hour12 = ((h + 11) % 12) + 1
  return `${isAM ? '上午' : '下午'} ${hour12}:${m}`
}

const now = computed(() => new Date())

const uiEvents = computed<UiEvent[]>(() => {
  return eventsRaw.value.map((e: CalendarEvent) => {
    const start = e.start ? new Date(e.start) : undefined
    const isCurrent = !!(start && now.value >= start && now.value < endFromStartAndDuration(start, e.durationMin))
    const ui: UiEvent = {
      id: e.id,
      title: e.title,
      start,
      durationMin: e.durationMin,
      importance: e.importance,
      isDone: e.isDone,
      description: e.description,
      subtasks: e.subtasks ?? [],
      order: e.order,
      dayKey: e.dayKey,
      raw: e,
      isCurrent,
    }
    return ui
  })
})

const dateLabel = computed(() => {
  const d = selectedDate.value
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
  return `${month}/${day} ${weekday}`
})

function handleToggleDatePicker() {
  datePickerOpen.value = !datePickerOpen.value
}

function handleDatePickerOpenChange(value: boolean) {
  datePickerOpen.value = value
}

function handleDateSelect(value: Date) {
  selectedDate.value = startOfDay(value)
  datePickerOpen.value = false
}

async function onToggleDone(id: string, value: boolean) {
  try {
    await updateEvent(id, { isDone: value, updatedAt: new Date().toISOString() })
  } catch (error) {
    console.error('[schedule] 状态更新失败', error)
    toast.error('状态更新失败', { description: getErrorMessage(error) })
  }
}

const editorOpen = ref(false)
const editorMode = ref<'create' | 'edit'>('create')
const editingEvent = ref<CalendarEvent | null>(null)

const popoverOpen = ref(false)
const popoverAnchor = shallowRef<HTMLElement | null>(null)
const popoverEvent = ref<CalendarEvent | null>(null)

const expandedEventIds = ref<string[]>([])

const longPressTimer = ref<number | null>(null)
const activePointerId = ref<number | null>(null)
const longPressTriggered = ref(false)
const LONG_PRESS_DELAY = 450

function cancelLongPress() {
  if (longPressTimer.value !== null) {
    clearTimeout(longPressTimer.value)
    longPressTimer.value = null
  }
  activePointerId.value = null
}

function handleEventPointerDown(event: CalendarEvent, pointerEvent: PointerEvent) {
  if (pointerEvent.pointerType === 'mouse' && pointerEvent.button !== 0) return
  longPressTriggered.value = false
  cancelLongPress()
  activePointerId.value = pointerEvent.pointerId
  const target = pointerEvent.currentTarget as HTMLElement | null
  if (!target) return
  longPressTimer.value = window.setTimeout(() => {
    openPopover(event, target)
  }, LONG_PRESS_DELAY)
}

function handleEventPointerUp(pointerEvent: PointerEvent) {
  if (activePointerId.value !== null && pointerEvent.pointerId !== activePointerId.value) return
  cancelLongPress()
  if (longPressTriggered.value) {
    window.setTimeout(() => {
      longPressTriggered.value = false
    })
  }
}

function handleEventPointerLeave(pointerEvent: PointerEvent) {
  if (activePointerId.value !== null && pointerEvent.pointerId !== activePointerId.value) return
  cancelLongPress()
}

function handleEventPointerCancel() {
  cancelLongPress()
  if (longPressTriggered.value) {
    window.setTimeout(() => {
      longPressTriggered.value = false
    })
  }
}

function openPopover(event: CalendarEvent, anchor: HTMLElement) {
  cancelLongPress()
  longPressTriggered.value = true
  popoverEvent.value = event
  popoverAnchor.value = anchor
  popoverOpen.value = true
}

function closePopover() {
  popoverOpen.value = false
  popoverAnchor.value = null
  popoverEvent.value = null
}

function isEventExpanded(id: string) {
  return expandedEventIds.value.includes(id)
}

function toggleEventExpanded(id: string) {
  if (isEventExpanded(id)) {
    expandedEventIds.value = expandedEventIds.value.filter((item) => item !== id)
  } else {
    expandedEventIds.value = [...expandedEventIds.value, id]
  }
}

function handleEventToggleExpand(eventId: string) {
  if (longPressTriggered.value) {
    longPressTriggered.value = false
    return
  }
  toggleEventExpanded(eventId)
}

async function handleSubtaskToggle(eventId: string, payload: { id: string; done: boolean }) {
  const event = eventsRaw.value.find((item) => item.id === eventId)
  if (!event || !event.subtasks) return

  const updatedSubtasks: Subtask[] = event.subtasks.map((subtask) => {
    const normalized: Subtask = {
      id: subtask.id,
      title: subtask.title,
      done: subtask.done,
    }

    if (subtask.id === payload.id) {
      normalized.done = payload.done
    }

    return normalized
  })

  try {
    await updateEvent(eventId, {
      subtasks: updatedSubtasks,
      updatedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[schedule] 子任务更新失败', error)
    toast.error('子任务更新失败', { description: getErrorMessage(error) })
  }
}

function handlePopoverClose() {
  closePopover()
}

function handlePopoverEdit() {
  if (!popoverEvent.value) return
  const event = popoverEvent.value
  closePopover()
  openEditor('edit', event)
}

async function handlePopoverDelete() {
  if (!popoverEvent.value) return
  const id = popoverEvent.value.id
  try {
    await deleteEvent(id)
    toast.success('日程已删除', { description: '该任务已被移除。' })
  } catch (error) {
    console.error('[schedule] 删除失败', error)
    toast.error('删除失败', { description: getErrorMessage(error) })
  } finally {
    closePopover()
  }
}

function openEditor(mode: 'create' | 'edit', event: CalendarEvent | null = null) {
  editorMode.value = mode
  editingEvent.value = event
  editorOpen.value = true
}

function handleFabClick() {
  closePopover()
  openEditor('create')
}

async function handleMoveUp(id: string) {
  const list = eventsRaw.value
  const idx = list.findIndex((e) => e.id === id)
  if (idx <= 0) {
    toast.error('不可早于其他任务')
    return
  }
  const cur = list[idx]
  const prev = list[idx - 1]
  const dayKey = cur.dayKey
  const curFixed = !!cur.start
  const prevFixed = !!prev.start
  if (curFixed && prevFixed) {
    toast.error('不可早于其他任务')
    return
  }
  try {
    await swapOrders(dayKey, cur.id, prev.id)
  } catch (error) {
    console.error('[schedule] 上移失败', error)
    toast.error('上移失败', { description: getErrorMessage(error) })
  }
}

async function handleMoveDown(id: string) {
  const list = eventsRaw.value
  const idx = list.findIndex((e) => e.id === id)
  if (idx < 0 || idx >= list.length - 1) {
    toast.error('不可晚于其他任务')
    return
  }
  const cur = list[idx]
  const next = list[idx + 1]
  const dayKey = cur.dayKey
  const curFixed = !!cur.start
  const nextFixed = !!next.start
  if (curFixed && nextFixed) {
    toast.error('不可晚于其他任务')
    return
  }
  try {
    await swapOrders(dayKey, cur.id, next.id)
  } catch (error) {
    console.error('[schedule] 下移失败', error)
    toast.error('下移失败', { description: getErrorMessage(error) })
  }
}

async function handleEditorSubmit(payload: TaskEditorSubmitPayload) {
  try {
    const nowISO = new Date().toISOString()
    const selectedDayKey = toDayKey(selectedDate.value)

    if (editorMode.value === 'edit' && payload.id) {
      await updateEventWithRules(payload.id, {
        title: payload.title,
        description: payload.description,
        start: payload.start,
        durationMin: payload.durationMin,
        importance: payload.importance,
        isDone: payload.isDone,
        // 若是灵活任务，dayKey 由视图当天决定；固定任务则由 start 推导
        dayKey: payload.start ? undefined : selectedDayKey,
        subtasks: payload.subtasks,
        updatedAt: payload.updatedAt ?? nowISO,
        timezone: payload.timezone,
      })
      toast.success('日程已更新', { description: '修改已保存。' })
    } else {
      const id = payload.id ?? nanoid()
      await addEventWithRules({
        id,
        title: payload.title,
        description: payload.description,
        start: payload.start,
        durationMin: payload.durationMin,
        // 灵活任务用当前视图 dayKey；固定任务由 DB 用 start 推导
        dayKey: payload.start ? undefined : selectedDayKey,
        order: 0,
        importance: payload.importance,
        isDone: payload.isDone,
        subtasks: payload.subtasks,
        createdAt: payload.createdAt ?? nowISO,
        updatedAt: payload.updatedAt ?? nowISO,
        timezone: payload.timezone,
      } as unknown as CalendarEvent)
      toast.success('已添加日程', { description: '新任务已保存。' })
    }
    editorOpen.value = false
  } catch (error) {
    console.error('[schedule] 保存失败', error)
    toast.error('保存失败', { description: getErrorMessage(error) })
  }
}


watch(editorOpen, (value) => {
  if (!value) {
    editingEvent.value = null
  }
})

watch(selectedDate, () => {
  closePopover()
  expandedEventIds.value = []
  cancelLongPress()
})

watch(
  eventsRaw,
  (list) => {
    if (popoverEvent.value && !list.some((evt) => evt.id === popoverEvent.value?.id)) {
      closePopover()
    }

    const validIds = new Set(list.filter((evt) => (evt.subtasks?.length ?? 0) > 0).map((evt) => evt.id))
    if (expandedEventIds.value.some((id) => !validIds.has(id))) {
      expandedEventIds.value = expandedEventIds.value.filter((id) => validIds.has(id))
    }
  },
  { deep: true },
)

onBeforeUnmount(() => {
  cancelLongPress()
})
</script>

<template>
  <section
    class="relative mx-auto flex h-full max-w-[402px] flex-col items-center gap-6 overflow-y-auto px-[31px] pb-24 pt-16">
    <ScheduleHeader :date-label="dateLabel" :picker-open="datePickerOpen"
      @toggle-date-picker="handleToggleDatePicker" />
    <ScheduleDatePicker :open="datePickerOpen" :selected-date="selectedDate" @update:open="handleDatePickerOpenChange"
      @select="handleDateSelect" />

    <div class="flex w-full flex-col items-center gap-2 py-2">
      <template v-if="loading">
        <div class="w-full py-10 text-center text-neutral-500">
          加载中…
        </div>
      </template>

      <template v-else-if="uiEvents.length === 0">
        <div class="w-full py-10 text-center text-neutral-500">
          这一天还没有日程
        </div>
      </template>

      <template v-else>
        <template v-for="ev in uiEvents" :key="ev.id">
          <div class="w-full">
            <div :class="['rounded-md', ev.isCurrent ? 'bg-neutral-100' : '']">
              <div v-if="ev.start" class="flex items-center gap-2 px-[2px] pt-2">
                <div class="text-[14px] leading-[1.326] text-neutral-500">
                  {{ formatLabel(ev.start) }}
                </div>
              </div>
              <div class="px-0 py-2" @pointerdown="handleEventPointerDown(ev.raw, $event)"
                @pointerup="handleEventPointerUp($event)" @pointerleave="handleEventPointerLeave($event)"
                @pointercancel="handleEventPointerCancel" @contextmenu.prevent>
                <TaskCard :title="ev.title" :time-label="formatDuration(ev.durationMin)" :description="ev.description"
                  :importance="ev.importance" :is-done="ev.isDone" @update:is-done="onToggleDone(ev.id, $event)"
                  :is-current="ev.isCurrent" :subtasks="ev.subtasks" :is-expanded="isEventExpanded(ev.id)"
                  @toggle-expand="handleEventToggleExpand(ev.id)" @toggle-subtask="handleSubtaskToggle(ev.id, $event)"
                  @move-up="handleMoveUp(ev.id)" @move-down="handleMoveDown(ev.id)" />
              </div>
            </div>
          </div>
        </template>
      </template>
    </div>

    <div class="pointer-events-none fixed right-[31px] bottom-[85px]">
      <div class="pointer-events-auto">
        <FabAdd @click="handleFabClick" />
      </div>
    </div>
  </section>

  <TaskActionPopover :open="popoverOpen" :anchor="popoverAnchor" @close="handlePopoverClose" @edit="handlePopoverEdit"
    @delete="handlePopoverDelete" />

  <TaskEditorModal :open="editorOpen" :mode="editorMode" :event="editingEvent" :events-for-day="eventsRaw"
    :default-day="selectedDate" @update:open="editorOpen = $event" @submit="handleEditorSubmit" />
</template>

<style scoped></style>
