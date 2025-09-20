<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
  selectedDate: Date
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'select', value: Date): void
}>()

const weekdays = ['日', '一', '二', '三', '四', '五', '六']

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

const panelMonth = ref(startOfMonth(props.selectedDate))

const todayStart = computed(() => startOfDay(new Date()))
const selectedDayStart = computed(() => startOfDay(props.selectedDate))

watch(
  () => props.open,
  (value) => {
    if (value) {
      panelMonth.value = startOfMonth(props.selectedDate)
    }
  },
)

watch(
  () => props.selectedDate.getTime(),
  (value) => {
    if (!props.open) {
      panelMonth.value = startOfMonth(new Date(value))
    }
  },
)

function changeMonth(offset: number) {
  const base = panelMonth.value
  panelMonth.value = new Date(base.getFullYear(), base.getMonth() + offset, 1)
}

const monthLabel = computed(() => {
  const date = panelMonth.value
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
})

type CalendarCell = {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  key: string
}

const weeks = computed<CalendarCell[][]>(() => {
  const monthStart = panelMonth.value
  const year = monthStart.getFullYear()
  const month = monthStart.getMonth()
  const firstDay = monthStart.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7
  const cells: CalendarCell[] = []

  for (let index = 0; index < totalCells; index++) {
    const cellDate = new Date(year, month, index - firstDay + 1)
    const dayStart = startOfDay(cellDate)
    cells.push({
      date: cellDate,
      isCurrentMonth: cellDate.getMonth() === month,
      isToday: dayStart.getTime() === todayStart.value.getTime(),
      isSelected: dayStart.getTime() === selectedDayStart.value.getTime(),
      key: `${dayStart.getFullYear()}-${dayStart.getMonth()}-${dayStart.getDate()}`,
    })
  }

  const chunks: CalendarCell[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    chunks.push(cells.slice(i, i + 7))
  }

  return chunks
})

function closePicker() {
  emit('update:open', false)
}

function handleSelect(date: Date) {
  emit('select', startOfDay(date))
  closePicker()
}

function handleToday() {
  const today = startOfDay(new Date())
  emit('select', today)
  closePicker()
}
</script>

<template>
  <transition name="fade">
    <div v-if="open" class="fixed inset-0 z-40 flex justify-center px-4">
      <div class="absolute inset-0 bg-black/20" @click="closePicker" />
      <div
        class="h-fit relative mt-[76px] w-full max-w-[402px] rounded-3xl border border-neutral-200 bg-white px-4 pb-4 pt-3 shadow-[0_16px_40px_rgba(15,23,42,0.16)]"
      >
        <header class="flex items-center justify-between pb-3">
          <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 text-neutral-700"
            @click="changeMonth(-1)"
          >
            <ChevronLeft :size="18" />
          </button>
          <div class="text-[16px] font-medium text-neutral-900">{{ monthLabel }}</div>
          <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 text-neutral-700"
            @click="changeMonth(1)"
          >
            <ChevronRight :size="18" />
          </button>
        </header>

        <div class="grid grid-cols-7 gap-y-2 pb-2 text-center text-[12px] text-neutral-500">
          <span v-for="weekday in weekdays" :key="weekday">{{ weekday }}</span>
        </div>

        <div class="flex flex-col gap-1">
          <div v-for="(week, index) in weeks" :key="index" class="grid grid-cols-7">
            <button
              v-for="cell in week"
              :key="cell.key"
              type="button"
              class="mx-auto flex h-10 w-10 items-center justify-center rounded-full text-[14px]"
              :class="[
                cell.isCurrentMonth ? 'text-neutral-900' : 'text-neutral-400',
                cell.isSelected ? 'bg-neutral-900 text-white' : '',
                !cell.isSelected && cell.isToday ? 'border border-neutral-900 text-neutral-900' : '',
              ]"
              @click="handleSelect(cell.date)"
            >
              {{ cell.date.getDate() }}
            </button>
          </div>
        </div>

        <div class="mt-4 flex items-center justify-between">
          <button
            type="button"
            class="rounded-full border border-neutral-300 px-3 py-1 text-[13px] text-neutral-600"
            @click="handleToday"
          >
            今天
          </button>
          <button
            type="button"
            class="rounded-full border border-neutral-300 px-3 py-1 text-[13px] text-neutral-600"
            @click="closePicker"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
