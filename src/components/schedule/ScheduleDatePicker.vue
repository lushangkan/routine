<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
} from 'reka-ui'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { isSameDay, startOfDay } from '@/utils/datetime'

interface CalendarDay {
  date: Date
  label: number
  key: string
  inCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
}

const props = withDefaults(
  defineProps<{
    open: boolean
    selectedDate?: Date
  }>(),
  {
    selectedDate: () => new Date(),
  },
)

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'select', value: Date): void
}>()

const weekdayLabels = ['一', '二', '三', '四', '五', '六', '日']
const today = startOfDay(new Date())
const displayMonth = ref(startOfMonth(props.selectedDate))

watch(
  () => props.selectedDate.getTime(),
  () => {
    displayMonth.value = startOfMonth(props.selectedDate)
  },
)

watch(
  () => props.open,
  (value) => {
    if (value) {
      displayMonth.value = startOfMonth(props.selectedDate)
    }
  },
)

const monthLabel = computed(() => {
  const year = displayMonth.value.getFullYear()
  const month = `${displayMonth.value.getMonth() + 1}`.padStart(2, '0')
  return `${year}年${month}月`
})

const calendarDays = computed<CalendarDay[]>(() => {
  const start = startOfCalendar(displayMonth.value)
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const normalized = startOfDay(date)
    return {
      date: normalized,
      label: normalized.getDate(),
      key: formatDateKey(normalized),
      inCurrentMonth: normalized.getMonth() === displayMonth.value.getMonth(),
      isToday: isSameDay(normalized, today),
      isSelected: isSameDay(normalized, props.selectedDate),
    }
  })
})

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

function startOfCalendar(date: Date): Date {
  const firstDay = startOfMonth(date)
  const weekday = (firstDay.getDay() + 6) % 7
  const result = new Date(firstDay)
  result.setDate(firstDay.getDate() - weekday)
  return result
}

function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}-${`${date.getDate()}`.padStart(2, '0')}`
}

function formatAriaLabel(date: Date): string {
  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][date.getDay()]
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${weekday}`
}

function handleSelect(date: Date) {
  emit('select', date)
  emit('update:open', false)
}

function goToToday() {
  emit('select', today)
  emit('update:open', false)
}

function goPrevMonth() {
  displayMonth.value = addMonths(displayMonth.value, -1)
}

function goNextMonth() {
  displayMonth.value = addMonths(displayMonth.value, 1)
}

function handleClose() {
  emit('update:open', false)
}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px]" @click="handleClose" />
      <DialogContent
        class="fixed left-0 right-0 top-[calc(env(safe-area-inset-top,0px)+76px)] z-40 mx-auto w-full max-w-[420px] rounded-3xl border border-neutral-200 bg-white px-4 pb-4 pt-3 shadow-[0_20px_40px_rgba(0,0,0,0.18)]"
      >
        <header class="flex items-center justify-between px-1 py-2">
          <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600"
            aria-label="上一月"
            @click="goPrevMonth"
          >
            <ChevronLeft class="h-5 w-5" />
          </button>
          <div class="text-[16px] font-semibold text-neutral-900">{{ monthLabel }}</div>
          <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600"
            aria-label="下一月"
            @click="goNextMonth"
          >
            <ChevronRight class="h-5 w-5" />
          </button>
        </header>

        <div class="mt-2 grid grid-cols-7 gap-1 px-1 text-center text-[12px] text-neutral-500">
          <span v-for="weekday in weekdayLabels" :key="weekday" class="py-1">{{ weekday }}</span>
        </div>

        <div class="mt-1 grid grid-cols-7 gap-1 px-1">
          <button
            v-for="day in calendarDays"
            :key="day.key"
            type="button"
            class="relative flex h-12 items-center justify-center rounded-xl text-[15px] transition"
            :class="[
              day.inCurrentMonth ? 'text-neutral-900' : 'text-neutral-400',
              day.isSelected ? 'bg-neutral-900 font-semibold text-white shadow-sm' : '',
              !day.isSelected && day.isToday ? 'border border-neutral-900 font-medium text-neutral-900' : '',
            ]"
            :aria-pressed="day.isSelected"
            :aria-label="formatAriaLabel(day.date)"
            @click="handleSelect(day.date)"
          >
            <span>{{ day.label }}</span>
            <span
              v-if="day.isToday"
              class="pointer-events-none absolute bottom-1 h-1.5 w-1.5 rounded-full"
              :class="day.isSelected ? 'bg-white/80' : 'bg-neutral-900'"
            ></span>
          </button>
        </div>

        <div class="mt-4 flex items-center justify-between gap-3 px-1">
          <button
            type="button"
            class="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-[13px] text-neutral-700"
            @click="goToToday"
          >
            回到今天
          </button>
          <DialogClose as-child>
            <button type="button" class="flex-1 rounded-xl bg-neutral-900 px-3 py-2 text-[13px] font-medium text-white">
              关闭
            </button>
          </DialogClose>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped></style>
