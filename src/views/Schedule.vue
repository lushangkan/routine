<script setup lang="ts">
defineOptions({ name: 'ScheduleView' })
import { computed, onBeforeUnmount, ref, shallowRef, watch, type WritableComputedOptions } from 'vue'
import ScheduleHeader from '../components/schedule/ScheduleHeader.vue'
import TaskCard from '../components/schedule/TaskCard.vue'
import TimeMarker from '../components/schedule/TimeMarker.vue'
import FabAdd from '../components/common/FabAdd.vue'
import TaskActionPopover from '../components/schedule/TaskActionPopover.vue'
import TaskEditorModal, {
  type TaskEditorSubmitPayload,
} from '../components/schedule/TaskEditorModal.vue'
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
} from 'reka-ui'
import { CalendarDate, getLocalTimeZone, toCalendarDate } from '@internationalized/date'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { Importance, type CalendarEvent } from '../models/event'
import { useDayEvents } from '@/composables/useDayEvents'
import { addEvent, deleteEvent, updateEvent } from '@/db'
import { nanoid } from 'nanoid'

const initialDate = new Date()
const localTimeZone = getLocalTimeZone()
const selectedCalendarDate = ref(
  new CalendarDate(initialDate.getFullYear(), initialDate.getMonth() + 1, initialDate.getDate()),
)
const calendarOpen = ref(false)

type CalendarValueInput = Parameters<typeof toCalendarDate>[0]

const calendarValue = computed<CalendarDate>({
  get: () => selectedCalendarDate.value,
  set: (value: CalendarDate) => {
    const next = value instanceof CalendarDate ? value : toCalendarDate(value as CalendarValueInput)
    selectedCalendarDate.value = next
    calendarOpen.value = false
  },
} as WritableComputedOptions<CalendarDate>)

const selectedDate = computed(() => selectedCalendarDate.value.toDate(localTimeZone))

const { events: eventsRaw, loading } = useDayEvents(selectedDate)

function toggleCalendar() {
  calendarOpen.value = !calendarOpen.value
}

function closeCalendar() {
  calendarOpen.value = false
}

type UiEvent = {
  id: string
  title: string
  start: Date
  end: Date
  importance: Importance
  isDone: boolean
  raw: CalendarEvent
}

function isSameCalendarDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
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

const isTodaySelected = computed(() => isSameCalendarDay(selectedDate.value, new Date()))

const emptyMessage = computed(() => (isTodaySelected.value ? '今天还没有日程' : '这天还没有日程'))

const dateLabel = computed(() => {
  const d = selectedDate.value
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
  const base = `${month}/${day} ${weekday}`
  return isTodaySelected.value ? `${base} · 今天` : base
})

async function onToggleDone(id: string, value: boolean) {
  await updateEvent(id, { isDone: value, updatedAt: new Date().toISOString() })
}

const editorOpen = ref(false)
const editorMode = ref<'create' | 'edit'>('create')
const editingEvent = ref<CalendarEvent | null>(null)

const popoverOpen = ref(false)
const popoverAnchor = shallowRef<HTMLElement | null>(null)
const popoverEvent = ref<CalendarEvent | null>(null)

const longPressTimer = ref<number | null>(null)
const activePointerId = ref<number | null>(null)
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
}

function handleEventPointerLeave(pointerEvent: PointerEvent) {
  if (activePointerId.value !== null && pointerEvent.pointerId !== activePointerId.value) return
  cancelLongPress()
}

function handleEventPointerCancel() {
  cancelLongPress()
}

function openPopover(event: CalendarEvent, anchor: HTMLElement) {
  cancelLongPress()
  popoverEvent.value = event
  popoverAnchor.value = anchor
  popoverOpen.value = true
}

function closePopover() {
  popoverOpen.value = false
  popoverAnchor.value = null
  popoverEvent.value = null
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
  },
  { deep: true },
)

onBeforeUnmount(() => {
  cancelLongPress()
})
</script>

<template>
  <div class="relative h-full">
    <div
      v-if="calendarOpen"
      class="fixed inset-0 z-30 bg-neutral-950/20 backdrop-blur-[2px]"
      @click="closeCalendar"
    ></div>

    <section
      class="relative mx-auto flex h-full max-w-[402px] flex-col gap-6 px-[31px] pb-10 pt-6 overflow-y-auto"
    >
      <div
        class="sticky top-0 z-40 flex w-full flex-col gap-3 bg-white/95 pb-3 pt-2 backdrop-blur supports-[backdrop-filter]:bg-white/70"
      >
        <ScheduleHeader :date-label="dateLabel" :open="calendarOpen" @toggle="toggleCalendar" />

        <div
          v-if="calendarOpen"
          class="rounded-[28px] border border-neutral-200 bg-white px-4 pb-4 pt-3 shadow-[0_18px_45px_rgba(15,23,42,0.12)]"
          @click.stop
        >
          <CalendarRoot
            v-model="calendarValue"
            locale="zh-CN"
            :week-starts-on="1"
            :fixed-weeks="true"
            :prevent-deselect="true"
            calendar-label="选择日期"
            class="flex w-full flex-col gap-3"
          >
            <template #default="{ grid, weekDays }">
              <CalendarHeader class="flex items-center justify-between gap-2">
                <CalendarPrev
                  aria-label="上一月"
                  class="flex size-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 shadow-sm transition active:scale-95"
                >
                  <ChevronLeft class="h-4 w-4" />
                </CalendarPrev>
                <CalendarHeading class="text-[15px] font-semibold text-neutral-900" />
                <CalendarNext
                  aria-label="下一月"
                  class="flex size-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 shadow-sm transition active:scale-95"
                >
                  <ChevronRight class="h-4 w-4" />
                </CalendarNext>
              </CalendarHeader>

              <div class="flex flex-col gap-2">
                <CalendarGrid
                  v-for="month in grid"
                  :key="month.value.toString()"
                  class="w-full border-collapse text-sm"
                >
                  <CalendarGridHead>
                    <CalendarHeadCell
                      v-for="weekDay in weekDays"
                      :key="weekDay"
                      class="h-8 text-center text-[12px] font-medium text-neutral-400"
                    >
                      {{ weekDay }}
                    </CalendarHeadCell>
                  </CalendarGridHead>
                  <CalendarGridBody>
                    <CalendarGridRow
                      v-for="(week, index) in month.rows"
                      :key="`${month.value.toString()}-${index}`"
                      class="h-[44px]"
                    >
                      <CalendarCell v-for="day in week" :key="day.toString()" :date="day" class="py-1">
                        <CalendarCellTrigger
                          :day="day"
                          :month="month.value"
                          class="mx-auto flex size-10 items-center justify-center rounded-full text-[14px] font-medium text-neutral-700 transition-colors duration-150
                            data-[selected]:bg-neutral-900 data-[selected]:text-white data-[selected]:shadow-sm
                            data-[today]:ring-1 data-[today]:ring-neutral-900 data-[today]:text-neutral-900
                            data-[outside-view]:text-neutral-300 data-[disabled]:text-neutral-300 data-[disabled]:opacity-60"
                        >
                          <template #default="{ dayValue }">
                            {{ dayValue }}
                          </template>
                        </CalendarCellTrigger>
                      </CalendarCell>
                    </CalendarGridRow>
                  </CalendarGridBody>
                </CalendarGrid>
              </div>
            </template>
          </CalendarRoot>
        </div>
      </div>

      <div class="flex w-full flex-col items-center gap-2 py-2">
        <template v-if="loading">
          <div class="w-full py-10 text-center text-neutral-500">
            加载中…
          </div>
        </template>

        <template v-else-if="items.length === 0">
          <div class="w-full py-10 text-center text-neutral-500">
            {{ emptyMessage }}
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

      <div class="pointer-events-none fixed right-[31px] bottom-[85px]">
        <div class="pointer-events-auto">
          <FabAdd @click="handleFabClick" />
        </div>
      </div>
    </section>
  </div>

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
    @update:open="editorOpen = $event"
    @submit="handleEditorSubmit"
  />
</template>

<style scoped></style>
