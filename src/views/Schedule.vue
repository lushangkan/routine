<script setup lang="ts">
defineOptions({ name: 'ScheduleView' })
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import ScheduleHeader from '../components/schedule/ScheduleHeader.vue'
import ScheduleDatePicker from '../components/schedule/ScheduleDatePicker.vue'
import TaskCard from '../components/schedule/TaskCard.vue'
import TimeMarker from '../components/schedule/TimeMarker.vue'
import FabAdd from '../components/common/FabAdd.vue'
import TaskActionPopover from '../components/schedule/TaskActionPopover.vue'
import TaskEditorModal, {
  type TaskEditorSubmitPayload,
} from '../components/schedule/TaskEditorModal.vue'
import { Importance, type CalendarEvent, type Subtask } from '../models/event'
import { useDayEvents } from '@/composables/useDayEvents'
import { addEvent, deleteEvent, updateEvent } from '@/db'
import { addDays, isSameDay, startOfDay } from '@/utils/datetime'
import { nanoid } from 'nanoid'

const today = startOfDay(new Date())
const selectedDate = ref<Date>(startOfDay(new Date()))
const datePickerOpen = ref(false)
const { events: eventsRaw, loading } = useDayEvents(selectedDate)

type UiEvent = {
  id: string
  title: string
  start: Date
  end: Date
  importance: Importance
  isDone: boolean
  subtasks: Subtask[]
  raw: CalendarEvent
}

function diffMinutes(a: Date, b: Date) {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 60000))
}

function formatRange(a: Date, b: Date) {
  return `${formatLabel(a)} - ${formatLabel(b)}`
}

function formatLabel(d: Date) {
  const h = d.getHours()
  const m = d.getMinutes().toString().padStart(2, '0')
  const isAM = h < 12
  const hour12 = ((h + 11) % 12) + 1
  return `${isAM ? '上午' : '下午'} ${hour12}:${m}`
}

const now = computed(() => new Date())

interface EventItem {
  type: 'event'
  event: UiEvent
  isCurrent: boolean
}

interface GapItem {
  type: 'gap'
  minutes: number
  isCurrent: boolean
  key: string
}

type Item = EventItem | GapItem

const items = computed<Item[]>(() => {
  const out: Item[] = []
  const evts: UiEvent[] = eventsRaw.value.map((e: CalendarEvent) => ({
    id: e.id,
    title: e.title,
    start: new Date(e.start),
    end: new Date(e.end),
    importance: e.importance,
    isDone: e.isDone,
    subtasks: e.subtasks ?? [],
    raw: e,
  }))
  for (let i = 0; i < evts.length; i++) {
    const e = evts[i]
    const inEvent = now.value >= e.start && now.value < e.end
    out.push({ type: 'event', event: e, isCurrent: inEvent })
    const next = evts[i + 1]
    if (next) {
      const gap = diffMinutes(e.end, next.start)
      if (gap > 1) {
        const inGap = now.value >= e.end && now.value < next.start
        out.push({ type: 'gap', minutes: gap, isCurrent: inGap, key: `${e.id}-${next.id}` })
      }
    }
  }
  return out
})

const dateLabel = computed(() => {
  const d = selectedDate.value
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
  const base = `${month}/${day} ${weekday}`
  const diffDays = Math.round((startOfDay(d).getTime() - today.getTime()) / 86400000)
  if (diffDays === 0) return `今天 · ${base}`
  if (diffDays === 1) return `明天 · ${base}`
  if (diffDays === -1) return `昨天 · ${base}`
  return base
})

const emptyStateMessage = computed(() =>
  isSameDay(selectedDate.value, today) ? '今天还没有日程' : '这一天还没有日程',
)

function setSelectedDate(date: Date) {
  const normalized = startOfDay(date)
  if (normalized.getTime() === selectedDate.value.getTime()) return
  selectedDate.value = normalized
}

function handleDatePickerSelect(date: Date) {
  setSelectedDate(date)
  datePickerOpen.value = false
}

function goToPreviousDay() {
  setSelectedDate(addDays(selectedDate.value, -1))
  datePickerOpen.value = false
}

function goToNextDay() {
  setSelectedDate(addDays(selectedDate.value, 1))
  datePickerOpen.value = false
}

async function onToggleDone(id: string, value: boolean) {
  await updateEvent(id, { isDone: value, updatedAt: new Date().toISOString() })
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
  } catch (error) {
    console.error('[schedule] 删除失败', error)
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
  datePickerOpen.value = false
  openEditor('create')
}

async function handleEditorSubmit(payload: TaskEditorSubmitPayload) {
  try {
    if (editorMode.value === 'edit' && payload.id) {
      await updateEvent(payload.id, {
        title: payload.title,
        description: payload.description,
        start: payload.start,
        end: payload.end,
        importance: payload.importance,
        isDone: payload.isDone,
        subtasks: payload.subtasks,
        updatedAt: payload.updatedAt,
        timezone: payload.timezone,
      })
    } else {
      const id = payload.id ?? nanoid()
      const eventToAdd: CalendarEvent = {
        id,
        title: payload.title,
        description: payload.description,
        start: payload.start,
        end: payload.end,
        importance: payload.importance,
        isDone: payload.isDone,
        subtasks: payload.subtasks,
        createdAt: payload.createdAt,
        updatedAt: payload.updatedAt,
        timezone: payload.timezone,
      }
      await addEvent(eventToAdd)
    }
    editorOpen.value = false
  } catch (error) {
    console.error('[schedule] 保存失败', error)
  }
}

watch(selectedDate, () => {
  closePopover()
  expandedEventIds.value = []
})

watch(editorOpen, (value) => {
  if (!value) {
    editingEvent.value = null
  }
})

watch(
  eventsRaw,
  (list) => {
    if (popoverEvent.value && !list.some((evt) => evt.id === popoverEvent.value?.id)) {
      closePopover()
    }

    const validIds = new Set(
      list
        .filter((evt) => (evt.subtasks?.length ?? 0) > 0)
        .map((evt) => evt.id),
    )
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
    class="relative mx-auto flex h-full max-w-[420px] flex-col items-center gap-6 overflow-y-auto px-6 pb-28 pt-[calc(env(safe-area-inset-top,0px)+120px)]"
  >
    <ScheduleHeader
      :date-label="dateLabel"
      @open-date-picker="datePickerOpen = true"
      @go-prev="goToPreviousDay"
      @go-next="goToNextDay"
    />

    <ScheduleDatePicker
      v-model:open="datePickerOpen"
      :selected-date="selectedDate"
      @select="handleDatePickerSelect"
    />

    <div class="flex w-full flex-col items-center gap-2 py-2">
      <template v-if="loading">
        <div class="w-full py-10 text-center text-neutral-500">
          加载中…
        </div>
      </template>

      <template v-else-if="items.length === 0">
        <div class="w-full py-10 text-center text-neutral-500">
          {{ emptyStateMessage }}
        </div>
      </template>

      <template v-else>
        <template v-for="it in items" :key="it.type === 'event' ? it.event.id : it.key">
          <div v-if="it.type === 'event'" class="w-full">
            <div :class="['rounded-md', it.isCurrent ? 'bg-neutral-100' : '']">
              <div class="flex items-center gap-2 px-[2px] pt-2">
                <div class="text-[14px] leading-[1.326] text-neutral-500">
                  {{ formatLabel(it.event.start) }}
                </div>
              </div>
              <div
                class="px-0 py-2"
                @pointerdown="handleEventPointerDown(it.event.raw, $event)"
                @pointerup="handleEventPointerUp($event)"
                @pointerleave="handleEventPointerLeave($event)"
                @pointercancel="handleEventPointerCancel"
                @contextmenu.prevent
              >
                <TaskCard
                  :title="it.event.title"
                  :time-label="formatRange(it.event.start, it.event.end)"
                  :importance="it.event.importance"
                  :is-done="it.event.isDone"
                  @update:is-done="onToggleDone(it.event.id, $event)"
                  :is-current="it.isCurrent"
                  :subtasks="it.event.subtasks"
                  :is-expanded="isEventExpanded(it.event.id)"
                  @toggle-expand="handleEventToggleExpand(it.event.id)"
                  @toggle-subtask="handleSubtaskToggle(it.event.id, $event)"
                />
              </div>
            </div>
          </div>

          <div v-else class="w-full">
            <div :class="['rounded-md', it.isCurrent ? 'bg-neutral-100' : '']">
              <TimeMarker :minutes="it.minutes" />
            </div>
          </div>
        </template>
      </template>
    </div>

    <div class="pointer-events-none fixed right-6 bottom-[calc(env(safe-area-inset-bottom,0px)+85px)]">
      <div class="pointer-events-auto">
        <FabAdd @click="handleFabClick" />
      </div>
    </div>
  </section>

  <TaskActionPopover
    :open="popoverOpen"
    :anchor="popoverAnchor"
    @close="handlePopoverClose"
    @edit="handlePopoverEdit"
    @delete="handlePopoverDelete"
  />

  <TaskEditorModal
    :open="editorOpen"
    :mode="editorMode"
    :event="editingEvent"
    :events-for-day="eventsRaw"
    :target-date="selectedDate"
    @update:open="editorOpen = $event"
    @submit="handleEditorSubmit"
  />
</template>

<style scoped></style>
