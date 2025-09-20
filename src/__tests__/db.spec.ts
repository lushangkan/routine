import { describe, it, beforeEach, expect } from 'vitest'
import { faker } from '@faker-js/faker'

import { calendarDb, addEvent, updateEvent, deleteEvent, listEventsByDay } from '@/db'
import type { CalendarEvent } from '@/models/event'
import { toDayKey } from '@/utils/datetime'

// 工具：快速创建一个事件
function makeEvent(partial?: Partial<CalendarEvent>): CalendarEvent {
  const id = faker.string.uuid()
  const base = faker.date.between({
    from: '2025-01-01T00:00:00.000Z',
    to: '2025-01-05T23:59:59.999Z',
  })
  const start = new Date(base)
  const durationMin = 60
  const now = new Date()
  const dayKey = toDayKey(start)
  const e: CalendarEvent = {
    id,
    title: faker.lorem.words({ min: 2, max: 5 }),
    description: faker.lorem.sentence(),
    start: start.toISOString(),
    durationMin,
    dayKey,
    order: faker.number.int({ min: 1000, max: 100000 }),
    importance: 1,
    isDone: false,
    subtasks: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    ...partial,
  }
  return e
}

describe('DB: add/update/delete/list', () => {
  beforeEach(async () => {
    // 清库，确保测试相互独立
    await calendarDb.delete()
    await calendarDb.open()
  })

  it('add/update/delete 基本功能', async () => {
    const e = makeEvent()
    await addEvent(e)

    // 验证已写入
    const count1 = await calendarDb.table('events').count()
    expect(count1).toBe(1)

    // 更新标题和完成状态
    const newTitle = 'Updated Title'
    const affected = await updateEvent(e.id, { title: newTitle, isDone: true, updatedAt: new Date().toISOString() })
    expect(affected).toBe(1)

    const loaded = await calendarDb.table('events').get(e.id)
    expect(loaded?.title).toBe(newTitle)
    expect(loaded?.isDone).toBe(true)

    // 删除
    await deleteEvent(e.id)
    const count2 = await calendarDb.table('events').count()
    expect(count2).toBe(0)
  })

  it('listEventsByDay：按 dayKey 查询并按 order 排序', async () => {
    const day = '2025-01-02'
    const otherDay = '2025-01-03'

    const inside1: CalendarEvent = makeEvent({
      title: 'inside-1',
      dayKey: day,
      order: 2000,
    })
    const inside2: CalendarEvent = makeEvent({
      title: 'inside-2',
      dayKey: day,
      order: 500,
    })
    const other: CalendarEvent = makeEvent({
      title: 'other-day',
      dayKey: otherDay,
      order: 1000,
    })

    await addEvent(inside1)
    await addEvent(inside2)
    await addEvent(other)

    const list1 = await listEventsByDay(day)
    expect(list1.map((e) => e.title)).toEqual(['inside-2', 'inside-1'])

    const list2 = await listEventsByDay(otherDay)
    expect(list2.map((e) => e.title)).toEqual(['other-day'])
  })
})
