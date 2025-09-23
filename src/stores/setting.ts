import { ref } from 'vue'
import { defineStore } from 'pinia'
import { Difficulty } from '@/models/event'

export type EnergyRates = Record<Difficulty, number>

export const DEFAULT_ENERGY_RATES: EnergyRates = {
  [Difficulty.Easy]: 0.25,
  [Difficulty.Normal]: 0.5,
  [Difficulty.Hard]: 1,
  [Difficulty.Extreme]: 1.5,
}

export const DEFAULT_MIN_RESERVE_PERCENT = 20

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const round = (v: number, decimals = 3) => {
  const m = 10 ** decimals
  return Math.round(v * m) / m
}

export const useSettingStore = defineStore(
  'setting',
  () => {
    const energyRates = ref<EnergyRates>({ ...DEFAULT_ENERGY_RATES })
    const minReservePercent = ref<number>(DEFAULT_MIN_RESERVE_PERCENT)

    function getEnergyRate(difficulty: Difficulty): number {
      const v = energyRates.value[difficulty]
      if (typeof v === 'number' && !Number.isNaN(v)) return v
      return DEFAULT_ENERGY_RATES[difficulty]
    }

    function setEnergyRate(difficulty: Difficulty, percentPer10Min: number) {
      const norm = round(clamp(percentPer10Min, 0, 100), 3)
      energyRates.value = { ...energyRates.value, [difficulty]: norm }
    }

    function setEnergyRates(partial: Partial<Record<Difficulty, number>>) {
      const next: EnergyRates = { ...energyRates.value }
      for (const key in partial) {
        const d = Number(key) as Difficulty
        const raw = (partial as Record<string, number>)[key]
        if (typeof raw !== 'number' || Number.isNaN(raw)) continue
        next[d] = round(clamp(raw, 0, 100), 3)
      }
      energyRates.value = next
    }

    function resetEnergyRatesToDefault() {
      energyRates.value = { ...DEFAULT_ENERGY_RATES }
    }

    function setMinReservePercent(value: number) {
      // allow decimals, clamp to [0,100], keep 1 decimal place
      minReservePercent.value = round(clamp(value, 0, 100), 1)
    }

    function resetAll() {
      resetEnergyRatesToDefault()
      minReservePercent.value = DEFAULT_MIN_RESERVE_PERCENT
    }

    return {
      // state
      energyRates,
      minReservePercent,
      // getters/helpers
      getEnergyRate,
      // actions
      setEnergyRate,
      setEnergyRates,
      resetEnergyRatesToDefault,
      setMinReservePercent,
      resetAll,
    }
  },
  {
    persist: true,
  },
)
