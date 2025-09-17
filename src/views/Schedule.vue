<script setup lang="ts">
import { computed } from 'vue'
import ScheduleHeader from '../components/schedule/ScheduleHeader.vue'
import TaskCard from '../components/schedule/TaskCard.vue'
import TimeMarker from '../components/schedule/TimeMarker.vue'
import FabAdd from '../components/common/FabAdd.vue'
import { Importance } from '../models/event'

type StaticEvent = {
  id: string
  title: string
  start: Date
  end: Date
  importance: Importance
  isDone: boolean
  energyCost: number // percent
}

const today = new Date()
function at(h: number, m: number) {
  const d = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    h,
    m,
    0,
    0
  )
  return d
}

const events: StaticEvent[] = [
  {
    id: 'e1',
    title: '任务名称',
    start: at(7, 0),
    end: at(7, 45),
    importance: Importance.Low,
    isDone: true,
    energyCost: 10,
  },
  {
    id: 'e2',
    title: '任务名称',
    start: at(8, 0),
    end: at(8, 45),
    importance: Importance.Normal,
    isDone: false,
    energyCost: 10,
  },
  {
    id: 'e3',
    title: '任务名称',
    start: at(8, 45),
    end: at(9, 30),
    importance: Importance.High,
    isDone: false,
    energyCost: 10,
  },
  {
    id: 'e4',
    title: '任务名称',
    start: at(9, 30),
    end: at(11, 0),
    importance: Importance.Normal,
    isDone: false,
    energyCost: 10,
  },
  {
    id: 'e5',
    title: '任务名称',
    start: at(11, 0),
    end: at(14, 0),
    importance: Importance.Medium,
    isDone: false,
    energyCost: 20,
  },
]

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
  | { type: 'event'; event: StaticEvent; isCurrent: boolean }
  | { type: 'gap'; minutes: number; isCurrent: boolean; key: string }

const items = computed<Item[]>(() => {
  const out: Item[] = []
  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    const inEvent = now.value >= e.start && now.value < e.end
    out.push({ type: 'event', event: e, isCurrent: inEvent })
    const next = events[i + 1]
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
</script>

<template>
  <section class="relative mx-auto flex h-full max-w-[402px] flex-col items-center gap-6 px-[31px] py-10">
    <ScheduleHeader :date-label="dateLabel" :energy-percent="70" />

    <div class="flex w-full flex-col items-center gap-2 py-2">
      <!-- Optional current window background stripe (per-item highlight is already applied) -->

      <!-- First block sample: time indicator + card -->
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
                :energy-cost-label="`消耗${it.event.energyCost}%`"
                :importance="it.event.importance"
                :is-done="it.event.isDone"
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
    </div>

    <!-- FAB -->
    <div class="pointer-events-none absolute right-[31px] bottom-[32px]">
      <div class="pointer-events-auto">
        <FabAdd />
      </div>
    </div>
  </section>
</template>

<style scoped></style>
