<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeader,
  CalendarHeading,
  CalendarHeadCell,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
} from 'reka-ui'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import {
  CalendarDate,
  CalendarDateTime,
  ZonedDateTime,
  fromDate,
  getLocalTimeZone,
  isSameDay,
  toCalendarDate,
  type DateValue,
} from '@internationalized/date'

const props = withDefaults(
  defineProps<{
    modelValue: Date
    label?: string
  }>(),
  {
    label: undefined,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: Date): void
}>()

const localTimeZone = getLocalTimeZone()

function toDateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function toCalendarDateValue(date: Date): DateValue {
  return toCalendarDate(fromDate(toDateOnly(date), localTimeZone))
}

function toNativeDate(value: DateValue): Date {
  if (value instanceof ZonedDateTime) {
    return toDateOnly(value.toDate())
  }
  if (value instanceof CalendarDateTime) {
    return toDateOnly(value.toDate(localTimeZone))
  }
  return toDateOnly((value as CalendarDate).toDate(localTimeZone))
}

function formatDateLabel(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][date.getDay()]
  return `${month}/${day} ${weekday}`
}

function isSameDayDate(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

const todayDate = toDateOnly(new Date())

const calendarValue = ref<DateValue>(toCalendarDateValue(props.modelValue))
const isOpen = ref(false)

const displayLabel = computed(() => props.label ?? formatDateLabel(props.modelValue))
const subLabel = computed(() => (isSameDayDate(props.modelValue, todayDate) ? '今天' : '点击切换日期'))

watch(
  () => props.modelValue,
  (date) => {
    const next = toCalendarDateValue(date)
    if (!calendarValue.value || !isSameDay(next, calendarValue.value)) {
      calendarValue.value = next
    }
  },
)

watch(
  calendarValue,
  (value, prev) => {
    if (!value) return
    if (prev && isSameDay(value, prev)) return

    const propValue = toCalendarDateValue(props.modelValue)
    if (isSameDay(value, propValue)) {
      return
    }

    emit('update:modelValue', toNativeDate(value))
    isOpen.value = false
  },
)

function closeCalendar() {
  isOpen.value = false
}

function toggleCalendar() {
  isOpen.value = !isOpen.value
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeCalendar()
  }
}

watch(isOpen, (value) => {
  if (value) {
    document.addEventListener('keydown', handleKeydown)
  } else {
    document.removeEventListener('keydown', handleKeydown)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <header class="fixed top-0 z-30 flex w-full justify-center backdrop-blur-sm">
    <div class="flex w-full max-w-[402px] items-center px-[31px] py-4">
      <button
        type="button"
        class="flex w-full items-center justify-between rounded-full border bg-white/70 px-5 py-3 text-left shadow-sm backdrop-blur transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
        :class="isOpen ? 'border-neutral-300 shadow-md' : 'border-neutral-200'"
        @click="toggleCalendar"
        aria-haspopup="dialog"
        :aria-expanded="isOpen"
      >
        <div class="flex min-w-0 flex-col">
          <span class="truncate text-[16px] font-medium leading-[1.326] text-neutral-900">{{ displayLabel }}</span>
          <span class="text-[12px] font-normal leading-[1.2] text-neutral-500">{{ subLabel }}</span>
        </div>
        <ChevronDown
          class="size-4 shrink-0 text-neutral-500 transition-transform duration-200"
          :class="isOpen ? 'rotate-180' : ''"
        />
      </button>
    </div>
  </header>

  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-40 flex flex-col items-center">
      <div class="absolute inset-0 bg-neutral-950/20" @click="closeCalendar" />
      <div class="relative z-10 mt-[88px] w-full max-w-[402px] px-[31px] pb-6">
        <div class="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xl">
          <CalendarRoot
            v-model="calendarValue"
            :week-starts-on="1"
            :weekday-format="'short'"
            :initial-focus="true"
            class="w-full"
          >
            <template #default="{ grid, weekDays }">
              <div class="space-y-3">
                <CalendarHeader class="flex items-center justify-between px-1">
                  <CalendarPrev
                    class="flex h-9 w-9 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-100 active:bg-neutral-200"
                  >
                    <ChevronLeft class="size-4" />
                  </CalendarPrev>
                  <CalendarHeading class="text-[15px] font-medium text-neutral-900" />
                  <CalendarNext
                    class="flex h-9 w-9 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-100 active:bg-neutral-200"
                  >
                    <ChevronRight class="size-4" />
                  </CalendarNext>
                </CalendarHeader>

                <div class="space-y-2">
                  <CalendarGrid v-for="month in grid" :key="month.value.toString()" class="w-full border-collapse">
                    <CalendarGridHead>
                      <CalendarGridRow>
                        <CalendarHeadCell v-for="weekday in weekDays" :key="weekday" class="pb-2">
                          <div class="flex h-8 items-center justify-center text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-400">
                            {{ weekday }}
                          </div>
                        </CalendarHeadCell>
                      </CalendarGridRow>
                    </CalendarGridHead>
                    <CalendarGridBody>
                      <CalendarGridRow v-for="(week, weekIndex) in month.rows" :key="weekIndex">
                        <CalendarCell v-for="day in week" :key="day.toString()" :date="day" class="px-1 pb-1 text-center align-middle">
                          <CalendarCellTrigger
                            :day="day"
                            :month="month.value"
                            class="mx-auto flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-medium text-neutral-900 transition-all duration-150 hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 data-[disabled]:pointer-events-none data-[disabled]:text-neutral-300 data-[outside-view]:text-neutral-300 data-[selected]:bg-neutral-900 data-[selected]:text-white data-[selected]:shadow-lg data-[selected]:hover:bg-neutral-900 data-[today]:border data-[today]:border-neutral-900 data-[today]:bg-neutral-50 data-[today]:text-neutral-900 data-[selected]:border-transparent"
                          />
                        </CalendarCell>
                      </CalendarGridRow>
                    </CalendarGridBody>
                  </CalendarGrid>
                </div>
              </div>
            </template>
          </CalendarRoot>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
</style>
