import { ref, onUnmounted, watch, isRef, type MaybeRef, type Ref } from 'vue'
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

export function useDayEvents(targetDay: MaybeRef<Date> = new Date()): UseDayEventsResult {
  const events = ref<CalendarEvent[]>([])
  const loading = ref(true)
  const error = ref<unknown | null>(null)

  let unsubscribe: (() => void) | undefined

  function cleanup() {
    if (unsubscribe) {
      unsubscribe()
      unsubscribe = undefined
    }
  }

  watch(
    () => (isRef(targetDay) ? targetDay.value : targetDay),
    (day) => {
      cleanup()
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
    },
    { immediate: true },
  )

  onUnmounted(() => {
    cleanup()
  })

  return { events, loading, error }
}

