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
import { toDayKey } from '@/utils/datetime'

export interface UseDayEventsResult {
  events: Ref<CalendarEvent[]>
  loading: Ref<boolean>
  error: Ref<unknown | null>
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

    const dayKey = toDayKey(day)
    const observable = liveQuery(async () => {
      return calendarDb.table('events').where('dayKey').equals(dayKey).sortBy('order')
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
