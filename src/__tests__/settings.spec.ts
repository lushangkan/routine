import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

import { useSettingStore, DEFAULT_ENERGY_RATES, DEFAULT_MIN_RESERVE_PERCENT } from '@/stores/setting'
import { Difficulty } from '@/models/event'

describe('Settings Store: energy rates and reserve percent', () => {
  beforeEach(() => {
    const pinia = createPinia()
    pinia.use(piniaPluginPersistedstate)
    setActivePinia(pinia)
    // Clean any localStorage persisted state between tests
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear()
    }
  })

  it('provides sensible defaults', () => {
    const store = useSettingStore()

    // default reserve percent
    expect(store.minReservePercent).toBe(DEFAULT_MIN_RESERVE_PERCENT)

    // default energy rates
    expect(store.energyRates[Difficulty.Easy]).toBe(DEFAULT_ENERGY_RATES[Difficulty.Easy])
    expect(store.energyRates[Difficulty.Normal]).toBe(DEFAULT_ENERGY_RATES[Difficulty.Normal])
    expect(store.energyRates[Difficulty.Hard]).toBe(DEFAULT_ENERGY_RATES[Difficulty.Hard])
    expect(store.energyRates[Difficulty.Extreme]).toBe(DEFAULT_ENERGY_RATES[Difficulty.Extreme])

    // getter fallback equals defaults
    expect(store.getEnergyRate(Difficulty.Easy)).toBe(DEFAULT_ENERGY_RATES[Difficulty.Easy])
    expect(store.getEnergyRate(Difficulty.Normal)).toBe(DEFAULT_ENERGY_RATES[Difficulty.Normal])
    expect(store.getEnergyRate(Difficulty.Hard)).toBe(DEFAULT_ENERGY_RATES[Difficulty.Hard])
    expect(store.getEnergyRate(Difficulty.Extreme)).toBe(DEFAULT_ENERGY_RATES[Difficulty.Extreme])
  })

  it('updates a single difficulty rate and clamps/rounds', () => {
    const store = useSettingStore()

    // set with a long decimal, expect rounded to 3 decimals
    store.setEnergyRate(Difficulty.Hard, 1.23456)
    expect(store.energyRates[Difficulty.Hard]).toBe(1.235)
    expect(store.getEnergyRate(Difficulty.Hard)).toBe(1.235)

    // set out of range values should clamp to [0,100]
    store.setEnergyRate(Difficulty.Easy, -5)
    expect(store.energyRates[Difficulty.Easy]).toBe(0)

    store.setEnergyRate(Difficulty.Extreme, 123.456)
    expect(store.energyRates[Difficulty.Extreme]).toBe(100)
  })

  it('batch updates partial rates', () => {
    const store = useSettingStore()
    store.setEnergyRates({ [Difficulty.Normal]: 0.6789, [Difficulty.Extreme]: -1 })

    // rounded and clamped
    expect(store.energyRates[Difficulty.Normal]).toBe(0.679)
    expect(store.energyRates[Difficulty.Extreme]).toBe(0)

    // untouched retain defaults
    expect(store.energyRates[Difficulty.Easy]).toBe(DEFAULT_ENERGY_RATES[Difficulty.Easy])
    expect(store.energyRates[Difficulty.Hard]).toBe(DEFAULT_ENERGY_RATES[Difficulty.Hard])
  })

  it('setMinReservePercent clamps and rounds to 1 decimal', () => {
    const store = useSettingStore()
    store.setMinReservePercent(19.987)
    expect(store.minReservePercent).toBe(20.0)

    store.setMinReservePercent(-10)
    expect(store.minReservePercent).toBe(0)

    store.setMinReservePercent(150)
    expect(store.minReservePercent).toBe(100)
  })

  it('getEnergyRate falls back when a key is missing', () => {
    const store = useSettingStore()
    // delete one of the keys to simulate partial/migrated persisted state
    // @ts-expect-error: force deleting runtime property for test
    delete store.energyRates[Difficulty.Hard]
    expect(store.energyRates[Difficulty.Hard]).toBeUndefined()
    expect(store.getEnergyRate(Difficulty.Hard)).toBe(DEFAULT_ENERGY_RATES[Difficulty.Hard])
  })

  it('getEnergyRate falls back when a key value is undefined', () => {
    const store = useSettingStore()
    // @ts-expect-error: force undefined runtime value for test
    store.energyRates[Difficulty.Normal] = undefined
    expect(store.energyRates[Difficulty.Normal]).toBeUndefined()
    expect(store.getEnergyRate(Difficulty.Normal)).toBe(DEFAULT_ENERGY_RATES[Difficulty.Normal])
  })
})

