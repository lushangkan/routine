<script setup lang="ts">
defineOptions({ name: 'ScheduleView' })
import { computed } from 'vue'
import ScheduleHeader from '../components/schedule/ScheduleHeader.vue'
import TaskCard from '../components/schedule/TaskCard.vue'
import TimeMarker from '../components/schedule/TimeMarker.vue'
import FabAdd from '../components/common/FabAdd.vue'
import { Importance, type CalendarEvent } from '../models/event'
import { useDayEvents } from '@/composables/useDayEvents'
import { updateEvent } from '@/db'

const today = new Date()
const { events: eventsRaw, loading } = useDayEvents(today)

type UiEvent = {
  id: string
  title: string
  start: Date
  end: Date
  importance: Importance
  isDone: boolean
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

type Item =
  | { type: 'event'; event: UiEvent; isCurrent: boolean }
  | { type: 'gap'; minutes: number; isCurrent: boolean; key: string }

const items = computed<Item[]>(() => {
  const out: Item[] = []
  const evts: UiEvent[] = eventsRaw.value.map((e: CalendarEvent) => ({
    id: e.id,
    title: e.title,
    start: new Date(e.start),
    end: new Date(e.end),
    importance: e.importance,
    isDone: e.isDone,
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
  const d = today
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
  return `${month}/${day} ${weekday}`
})

async function onToggleDone(id: string, value: boolean) {
  await updateEvent(id, { isDone: value, updatedAt: new Date().toISOString() })
}
</script>

<template>
  <section class="relative mx-auto flex h-full max-w-[402px] flex-col items-center gap-6 px-[31px] py-10 overflow-y-auto">
  <ScheduleHeader :date-label="dateLabel" />

    <div class="flex w-full flex-col items-center gap-2 py-2">
      <!-- Optional current window background stripe (per-item highlight is already applied) -->

      <!-- First block sample: time indicator + card -->
      <template v-if="loading">
        <div class="w-full py-10 text-center text-neutral-500">
          加载中…
        </div>
      </template>

      <template v-else-if="items.length === 0">
        <div class="w-full py-10 text-center text-neutral-500">
          今天还没有日程
        </div>
      </template>

      <template v-else>
        <template v-for="it in items" :key="it.type === 'event' ? it.event.id : it.key">
          <!-- Event row (time label + card) wrapped with row-level highlight -->
          <div v-if="it.type === 'event'" class="w-full">
            <div :class="['rounded-md', it.isCurrent ? 'bg-neutral-100' : '']">
              <div class="flex items-center gap-2 px-[2px] pt-2">
                <div class="text-[14px] leading-[1.326] text-neutral-500">
                  {{ formatLabel(it.event.start) }}
                </div>
              </div>
              <div class="px-0 py-2">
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

          <!-- Gap row wrapped with row-level highlight -->
          <div v-else class="w-full">
            <div :class="['rounded-md', it.isCurrent ? 'bg-neutral-100' : '']">
              <TimeMarker :minutes="it.minutes" />
            </div>
          </div>
        </template>
      </template>
    </div>

    <!-- FAB -->
    <div class="pointer-events-none fixed right-[31px] bottom-[32px]">
      <div class="pointer-events-auto">
        <FabAdd />
      </div>
    </div>
  </section>
</template>

<style scoped></style>
