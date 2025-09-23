<script setup lang="ts">
defineOptions({ name: 'SettingsView' })
import { reactive, ref, computed } from 'vue'
import NumericEditorModal from '@/components/settings/NumericEditorModal.vue'
import { useSettingStore } from '@/stores/setting'
import { Difficulty } from '@/models/event'
import { toast } from '@/composables/useToast'

const store = useSettingStore()

const difficultyLabels: Record<Difficulty, string> = {
  [Difficulty.Easy]: '容易',
  [Difficulty.Normal]: '普通',
  [Difficulty.Hard]: '困难',
  [Difficulty.Extreme]: '极限',
}

function formatRate(value: number) {
  return `${value.toFixed(3)}% / 10 分钟`
}

function formatPercent(value: number) {
  return `${Math.round(value)}%`
}

type EditorMode = 'rate' | 'reserve'

const editorOpen = ref(false)
const editorState = reactive({
  mode: 'rate' as EditorMode,
  title: '',
  description: '',
  value: 0,
  min: 0,
  max: 100,
  step: 0.05,
  decimals: 3,
  unitSuffix: '%',
  presets: [] as number[],
  difficulty: null as Difficulty | null,
})

function openRateEditor(difficulty: Difficulty) {
  editorState.mode = 'rate'
  editorState.title = `编辑「${difficultyLabels[difficulty]}」难度的消耗速率`
  editorState.description = '单位为 % / 每 10 分钟，范围 0–100'
  editorState.value = store.getEnergyRate(difficulty)
  editorState.min = 0
  editorState.max = 100
  editorState.step = 0.05
  editorState.decimals = 3
  editorState.unitSuffix = '%'
  editorState.presets = [0.25, 0.5, 1, 1.5]
  editorState.difficulty = difficulty
  editorOpen.value = true
}

function openReserveEditor() {
  editorState.mode = 'reserve'
  editorState.title = '编辑最低保留能量'
  editorState.description = '范围 0–100%（达到该值后将不再继续扣减）'
  editorState.value = store.minReservePercent
  editorState.min = 0
  editorState.max = 100
  editorState.step = 1
  editorState.decimals = 0
  editorState.unitSuffix = '%'
  editorState.presets = [10, 15, 20, 25, 30]
  editorState.difficulty = null
  editorOpen.value = true
}

function handleEditorSubmit(value: number) {
  if (editorState.mode === 'rate' && editorState.difficulty !== null) {
    store.setEnergyRate(editorState.difficulty, value)
    toast.success('已保存', { description: '能量消耗速率已更新。' })
  } else if (editorState.mode === 'reserve') {
    store.setMinReservePercent(value)
    toast.success('已保存', { description: '最低保留能量已更新。' })
  }
  editorOpen.value = false
}

function handleResetRates() {
  store.resetEnergyRatesToDefault()
  toast.success('已恢复默认', { description: '四个难度消耗速率已恢复默认。' })
}

function handleResetAll() {
  store.resetAll()
  toast.success('已恢复默认', { description: '所有设置已恢复默认。' })
}

const rateRows = computed(() => [
  Difficulty.Easy,
  Difficulty.Normal,
  Difficulty.Hard,
  Difficulty.Extreme,
].map((d) => ({
  difficulty: d,
  label: difficultyLabels[d],
  value: store.getEnergyRate(d),
  formatted: formatRate(store.getEnergyRate(d)),
})))
</script>

<template>
  <section
    class="relative mx-auto flex h-full max-w-[402px] flex-col items-center gap-6 overflow-y-auto px-[31px] pb-24 pt-16"
  >
    <header class="w-full">
      <h1 class="text-[20px] font-semibold leading-tight text-neutral-900">设置</h1>
      <p class="mt-1 text-[13px] leading-snug text-neutral-600">调整能量系统参数</p>
    </header>

    <!-- Rates group -->
    <section class="w-full rounded-[15px] border border-neutral-200 bg-white p-3 shadow-[0_3px_7px_rgba(0,0,0,0.04),0_12px_14px_rgba(0,0,0,0.035),0_24px_16px_rgba(0,0,0,0.03)]">
      <div class="flex items-center justify-between px-1 py-1">
        <h2 class="text-[15px] font-semibold text-neutral-900">能量消耗速度（每 10 分钟）</h2>
        <button
          type="button"
          class="rounded-full border border-neutral-300 px-3 py-1 text-[12px] text-neutral-600"
          @click="handleResetRates"
        >
          恢复默认
        </button>
      </div>
      <ul class="mt-1 divide-y divide-neutral-200">
        <li
          v-for="row in rateRows"
          :key="row.difficulty"
          class="flex items-center justify-between px-1 py-3"
        >
          <button
            type="button"
            class="flex w-full items-center justify-between gap-3 text-left"
            @click="openRateEditor(row.difficulty)"
          >
            <span class="text-[14px] text-neutral-800">{{ row.label }}</span>
            <span class="text-[13px] text-neutral-500">{{ row.formatted }}</span>
          </button>
        </li>
      </ul>
    </section>

    <!-- Reserve group -->
    <section class="w-full rounded-[15px] border border-neutral-200 bg-white p-3 shadow-[0_3px_7px_rgba(0,0,0,0.04),0_12px_14px_rgba(0,0,0,0.035),0_24px_16px_rgba(0,0,0,0.03)]">
      <div class="flex items-center justify-between px-1 py-1">
        <h2 class="text-[15px] font-semibold text-neutral-900">最低保留能量</h2>
      </div>
      <button
        type="button"
        class="flex w-full items-center justify-between gap-3 px-1 py-3 text-left"
        @click="openReserveEditor"
      >
        <span class="text-[14px] text-neutral-800">最低保留</span>
        <span class="text-[13px] text-neutral-500">{{ formatPercent(store.minReservePercent) }}</span>
      </button>
    </section>

    <div class="mt-2 w-full">
      <button
        type="button"
        class="w-full rounded-full border border-neutral-300 px-4 py-2 text-[14px] text-neutral-700"
        @click="handleResetAll"
      >
        重置全部设置
      </button>
    </div>
  </section>

  <!-- Numeric editor modal -->
  <NumericEditorModal
    :open="editorOpen"
    :title="editorState.title"
    :description="editorState.description"
    :value="editorState.value"
    :min="editorState.min"
    :max="editorState.max"
    :step="editorState.step"
    :decimals="editorState.decimals"
    :unit-suffix="editorState.unitSuffix"
    :presets="editorState.presets"
    @update:open="editorOpen = $event"
    @submit="handleEditorSubmit"
  />
</template>

<style scoped></style>
