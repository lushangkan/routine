import {
  ref,
  onMounted,
  onUnmounted,
  type Ref,
  isRef,
  watch,
  type WatchStopHandle,
} from 'vue'
import { calendarDb } from '@/db'
import type { CalendarEvent } from '@/models/event'
import { liveQuery } from 'dexie'

export interface UseDayEventsResult {
  events: Ref<CalendarEvent[]>
  loading: Ref<boolean>
  error: Ref<unknown | null>
}

// Compute local day boundaries and query events whose `start` falls into that day.
function getLocalDayRangeISO(d: Date) {
  const startLocal = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
  const endLocal = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
  return { startISO: startLocal.toISOString(), endISO: endLocal.toISOString() }
}

export function useDayEvents(targetDay: Ref<Date> | Date = new Date()): UseDayEventsResult {
  const events = ref<CalendarEvent[]>([])
  const loading = ref(true)
  const error = ref<unknown | null>(null)

  let unsubscribe: (() => void) | undefined
  let stopWatch: WatchStopHandle | null = null

  const targetDayRef: Ref<Date> = isRef(targetDay) ? targetDay : ref(targetDay)

  function cleanupSubscription() {
    if (unsubscribe) {
      unsubscribe()
      unsubscribe = undefined
    }
  }

  function subscribeForDay(day: Date) {
    cleanupSubscription()
    loading.value = true
    events.value = []
    error.value = null

    const { startISO, endISO } = getLocalDayRangeISO(day)
    const observable = liveQuery(async () => {
      return calendarDb
        .table('events')
        .where('start')
        .between(startISO, endISO, true, true)
        .sortBy('start')
    })

    const sub = observable.subscribe({
      next: (rows) => {
        events.value = rows
        loading.value = false
        error.value = null
      },
      error: (err) => {
        error.value = err
        loading.value = false
      },
    })

    unsubscribe = () => sub.unsubscribe()
  }

  onMounted(() => {
    stopWatch = watch(
      targetDayRef,
      (day) => {
        subscribeForDay(day)
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    if (stopWatch) stopWatch()
    cleanupSubscription()
  })

  return { events, loading, error }
}

