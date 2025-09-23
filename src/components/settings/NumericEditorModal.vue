<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  Label,
} from 'reka-ui'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    description?: string
    value: number
    min: number
    max: number
    step?: number
    decimals?: number
    unitSuffix?: string
    presets?: number[]
  }>(),
  {
    step: 0.1,
    decimals: 0,
    unitSuffix: '',
    presets: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'submit', value: number): void
}>()

const keyboardOffset = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)

const state = reactive({
  raw: '',
  internalSubmitting: false,
  error: '',
})

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

function round(v: number, decimals: number) {
  const m = 10 ** decimals
  return Math.round(v * m) / m
}

const decimals = computed(() => props.decimals ?? 0)

function toRawString(n: number) {
  return n.toFixed(decimals.value)
}

function parseRaw(raw: string) {
  const n = Number(raw.replace(/\s+/g, ''))
  return Number.isFinite(n) ? n : NaN
}

const numericValue = computed(() => parseRaw(state.raw))

function stepBy(delta: number) {
  const base = Number.isFinite(numericValue.value) ? numericValue.value : props.value
  const stepped = base + delta
  const clamped = clamp(stepped, props.min, props.max)
  state.raw = toRawString(round(clamped, decimals.value))
}

function handlePresetClick(v: number) {
  const clamped = clamp(v, props.min, props.max)
  state.raw = toRawString(round(clamped, decimals.value))
}

function handleOpenChanged(value: boolean) {
  emit('update:open', value)
}

function handleSubmit() {
  if (state.internalSubmitting) return
  state.internalSubmitting = true
  const n = numericValue.value
  if (!Number.isFinite(n)) {
    state.error = '请输入有效数字'
    state.internalSubmitting = false
    return
  }
  const finalVal = round(clamp(n, props.min, props.max), decimals.value)
  emit('submit', finalVal)
  state.internalSubmitting = false
}

const contentStyle = computed(() => {
  const translate = keyboardOffset.value > 0 ? `translateY(-${keyboardOffset.value}px)` : undefined
  return translate ? ({ transform: translate } as const) : undefined
})

function handleViewportChange() {
  const viewport = window.visualViewport
  if (!viewport) {
    keyboardOffset.value = 0
    return
  }
  const offset = window.innerHeight - viewport.height - viewport.offsetTop
  keyboardOffset.value = offset > 0 ? offset : 0
}

onMounted(async () => {
  state.raw = toRawString(props.value)
  await nextTick()
  handleViewportChange()
  inputRef.value?.focus()
  const viewport = window.visualViewport
  if (!viewport) return
  viewport.addEventListener('resize', handleViewportChange)
  viewport.addEventListener('scroll', handleViewportChange)
})

onBeforeUnmount(() => {
  const viewport = window.visualViewport
  if (!viewport) return
  viewport.removeEventListener('resize', handleViewportChange)
  viewport.removeEventListener('scroll', handleViewportChange)
})

watch(
  () => props.open,
  async (value) => {
    if (value) {
      state.error = ''
      state.internalSubmitting = false
      state.raw = toRawString(props.value)
      await nextTick()
      handleViewportChange()
      inputRef.value?.focus()
    } else {
      keyboardOffset.value = 0
    }
  },
)

watch(
  () => [props.value, props.min, props.max, props.decimals],
  () => {
    if (props.open) {
      state.raw = toRawString(props.value)
    }
  },
)

watch(
  () => state.raw,
  () => {
    if (state.error) state.error = ''
  },
)
</script>

<template>
  <DialogRoot :open="open" @update:open="handleOpenChanged">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-20 bg-black/40 backdrop-blur-[2px]" />
      <DialogContent
        :style="contentStyle"
        class="fixed bottom-0 left-0 z-20 flex h-[60%] w-full max-h-[720px] flex-col rounded-t-3xl border border-neutral-200 border-b-0 bg-white px-5 pb-5 pt-4 shadow-[0_-12px_32px_rgba(0,0,0,0.12)]"
      >
        <header class="flex items-center justify-between pb-2">
          <DialogTitle class="text-[18px] font-semibold text-neutral-900">{{ title }}</DialogTitle>
          <DialogClose as-child>
            <button
              type="button"
              class="rounded-full px-3 py-1 text-[13px] text-neutral-500 transition hover:bg-neutral-100"
              aria-label="关闭"
            >
              关闭
            </button>
          </DialogClose>
        </header>

        <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
          <p v-if="description" class="px-1 text-[12px] leading-snug text-neutral-600">{{ description }}</p>

          <div class="flex flex-col gap-2">
            <Label for="numeric-input" class="text-[13px] font-medium text-neutral-700">数值</Label>
            <div class="flex items-stretch gap-2">
              <button
                type="button"
                class="h-[44px] w-[44px] shrink-0 rounded-xl border border-neutral-300 text-[20px] text-neutral-700"
                aria-label="减少"
                @click="stepBy(-step)"
              >
                −
              </button>
              <div class="relative flex min-w-0 flex-1 items-center">
                <input
                  id="numeric-input"
                  ref="inputRef"
                  v-model="state.raw"
                  type="text"
                  inputmode="decimal"
                  class="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-[18px] font-medium text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  placeholder="请输入数值"
                />
                <span class="pointer-events-none absolute right-3 text-[14px] text-neutral-500">{{ unitSuffix }}</span>
              </div>
              <button
                type="button"
                class="h-[44px] w-[44px] shrink-0 rounded-xl border border-neutral-300 text-[20px] text-neutral-700"
                aria-label="增加"
                @click="stepBy(step)"
              >
                +
              </button>
            </div>
            <p v-if="state.error" class="px-1 text-[12px] text-rose-600">{{ state.error }}</p>
            <p class="px-1 text-[12px] text-neutral-500">范围：{{ min }}–{{ max }}，步长 {{ step }}</p>
          </div>

          <div v-if="presets.length > 0" class="flex flex-wrap gap-2">
            <button
              v-for="p in presets"
              :key="p"
              type="button"
              class="rounded-full border border-neutral-300 px-3 py-1 text-[13px] text-neutral-700"
              @click="handlePresetClick(p)"
            >
              {{ p }}{{ unitSuffix }}
            </button>
          </div>

          <div class="mt-auto flex items-center justify-end gap-3 pt-2">
            <DialogClose as-child>
              <button
                type="button"
                class="rounded-full border border-neutral-300 px-4 py-2 text-[14px] text-neutral-600"
                aria-label="取消"
                @click="emit('update:open', false)"
              >
                取消
              </button>
            </DialogClose>
            <button
              type="button"
              class="rounded-full bg-neutral-900 px-5 py-2 text-[14px] font-medium text-white disabled:opacity-40"
              :disabled="!Number.isFinite(numericValue) || state.internalSubmitting"
              @click="handleSubmit"
            >
              保存
            </button>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped></style>

