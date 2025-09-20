import { isRef, onUnmounted, ref, watch, type Ref } from 'vue'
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
  const dayRef = (isRef(targetDay) ? targetDay : ref(targetDay)) as Ref<Date>
  const events = ref<CalendarEvent[]>([])
  const loading = ref(true)
  const error = ref<unknown | null>(null)

  let unsubscribe: (() => void) | undefined

  function subscribeForDay(day: Date) {
    if (unsubscribe) {
      unsubscribe()
      unsubscribe = undefined
    }

    events.value = []
    loading.value = true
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

  watch(
    dayRef,
    (day) => {
      subscribeForDay(day)
    },
    { immediate: true },
  )

  onUnmounted(() => {
    if (unsubscribe) unsubscribe()
  })

  return { events, loading, error }
}

