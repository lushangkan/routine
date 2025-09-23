import {
  isRef,
  onMounted,
  onUnmounted,
  ref,
  type Ref,
  watch,
  type WatchStopHandle,
} from 'vue'
import { calendarDb, dayIdUTC } from '@/db'
import type { DayRecord } from '@/models/day'
import { liveQuery } from 'dexie'

export interface UseDayEnergyResult {
  record: Ref<DayRecord | null>
  loading: Ref<boolean>
  error: Ref<unknown | null>
}

export function useDayEnergy(targetDay: Ref<Date> | Date): UseDayEnergyResult {
  const targetDayRef: Ref<Date> = isRef(targetDay) ? targetDay : ref(targetDay)

  const record = ref<DayRecord | null>(null)
  const loading = ref(true)
  const error = ref<unknown | null>(null)

  let unsubscribe: (() => void) | null = null
  let stopWatch: WatchStopHandle | null = null

  function cleanupSubscription() {
    if (unsubscribe) {
      unsubscribe()
      unsubscribe = null
    }
  }

  function subscribeForDay(day: Date) {
    cleanupSubscription()
    loading.value = true
    error.value = null

    const observable = liveQuery(async () => {
      const id = dayIdUTC(day)
      return calendarDb.table('days').get(id)
    })

    const subscription = observable.subscribe({
      next(value) {
        record.value = value ?? null
        loading.value = false
      },
      error(err) {
        error.value = err
        loading.value = false
      },
    })

    unsubscribe = () => subscription.unsubscribe()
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
    if (stopWatch) {
      stopWatch()
      stopWatch = null
    }
    cleanupSubscription()
  })

  return {
    record,
    loading,
    error,
  }
}

