import { describe, it, beforeEach, expect } from 'vitest'

import {
  calendarDb,
  addDay,
  getDay,
  updateDay,
  deleteDay,
  upsertDayByDate,
  dayIdUTC,
} from '@/db'
import type { DayRecord } from '@/models/day'

describe('DB: days CRUD', () => {
  beforeEach(async () => {
    await calendarDb.delete()
    await calendarDb.open()
  })

  it('dayIdUTC 正确归一不同表示为同一 UTC 日期', async () => {
    const id1 = dayIdUTC('2025-01-02')
    const id2 = dayIdUTC('2025-01-02T12:34:56+09:00')
    const id3 = dayIdUTC(new Date('2025-01-02T00:00:00Z'))
    expect(id1).toBe('2025-01-02')
    expect(id2).toBe('2025-01-02')
    expect(id3).toBe('2025-01-02')
  })

  it('add/get/update/delete 基本流程', async () => {
    const target = '2025-01-03T08:00:00+09:00'
    const id = dayIdUTC(target)
    const now = new Date().toISOString()

    const rec: DayRecord = {
      id,
      day_energy: 80,
      createdAt: now,
      updatedAt: now,
    }
    await addDay(rec)

    // 按 UTC 自然日定位，应使用与写入等价的输入（target 含 +09:00，与 id 对齐为 2025-01-02）
    const loaded1 = await getDay(target)
    expect(loaded1?.id).toBe(id)
    expect(loaded1?.day_energy).toBe(80)

    const affected = await updateDay(id, { day_energy: 60 })
    expect(affected).toBe(1)
    const loaded2 = await getDay(target)
    expect(loaded2?.day_energy).toBe(60)

    await deleteDay(id)
    const count = await calendarDb.table('days').count()
    expect(count).toBe(0)
  })

  it('upsertDayByDate 插入与更新', async () => {
    const d = '2025-01-05'
    const id = dayIdUTC(d)

    await upsertDayByDate(d, 50)
    let got = await getDay(d)
    expect(got?.id).toBe(id)
    expect(got?.day_energy).toBe(50)

    await upsertDayByDate(new Date('2025-01-05T12:00:00Z'), 90)
    got = await getDay('2025-01-05')
    expect(got?.day_energy).toBe(90)
  })
})
