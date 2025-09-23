import { describe, it, beforeEach, expect } from 'vitest'
import { faker } from '@faker-js/faker'

import { calendarDb, addEvent, updateEvent, deleteEvent, listEventsByDay } from '@/db'
import type { CalendarEvent } from '@/models/event'

// 工具：快速创建一个事件（UTC 时间）
function makeEvent(partial?: Partial<CalendarEvent>): CalendarEvent {
  const id = faker.string.uuid()
  const base = faker.date.between({
    from: '2025-01-01T00:00:00.000Z',
    to: '2025-01-05T23:59:59.999Z',
  })
  const start = new Date(base)
  const end = new Date(base.getTime() + 60 * 60 * 1000) // +1 小时
  const now = new Date()
  const e: CalendarEvent = {
    id,
    title: faker.lorem.words({ min: 2, max: 5 }),
    description: faker.lorem.sentence(),
    start: start.toISOString(),
    end: end.toISOString(),
    importance: 1,
    difficulty: 1,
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
    const affected = await updateEvent(e.id, {
      title: newTitle,
      isDone: true,
      updatedAt: new Date().toISOString(),
    })
    expect(affected).toBe(1)

    const loaded = await calendarDb.table('events').get(e.id)
    expect(loaded?.title).toBe(newTitle)
    expect(loaded?.isDone).toBe(true)

    // 删除
    await deleteEvent(e.id)
    const count2 = await calendarDb.table('events').count()
    expect(count2).toBe(0)
  })

  it('listEventsByDay：按 UTC 自然日查询与排序', async () => {
    // 选取一天：2025-01-02（UTC）
    const inside1: CalendarEvent = makeEvent({
      start: '2025-01-02T08:00:00.000Z',
      end: '2025-01-02T09:00:00.000Z',
      title: 'inside-08',
    })
    const inside2: CalendarEvent = makeEvent({
      start: '2025-01-02T20:00:00.000Z',
      end: '2025-01-02T21:00:00.000Z',
      title: 'inside-20',
    })
    const before: CalendarEvent = makeEvent({
      start: '2025-01-01T23:59:59.000Z',
      end: '2025-01-02T00:30:00.000Z',
      title: 'before',
    })
    const after: CalendarEvent = makeEvent({
      start: '2025-01-03T00:00:00.000Z',
      end: '2025-01-03T01:00:00.000Z',
      title: 'after',
    })

    await addEvent(inside1)
    await addEvent(inside2)
    await addEvent(before)
    await addEvent(after)

    const dayInput1 = '2025-01-02' // 字面量日期，按 UTC 解析
    const list1 = await listEventsByDay(dayInput1)
    expect(list1.map((e) => e.title)).toEqual(['inside-08', 'inside-20'])

    // 支持 Date 传入
    const list2 = await listEventsByDay(new Date('2025-01-02T12:34:56.000Z'))
    expect(list2.map((e) => e.title)).toEqual(['inside-08', 'inside-20'])
  })

  it('listEventsByDay：不同输入时区应稳定落在同一 UTC 日期范围', async () => {
    const targetDayUTC = '2025-01-01'

    const inside: CalendarEvent = makeEvent({
      start: '2025-01-01T10:00:00.000Z',
      end: '2025-01-01T11:00:00.000Z',
      title: 'inside',
    })
    const out1: CalendarEvent = makeEvent({
      start: '2024-12-31T23:59:59.999Z',
      end: '2025-01-01T00:10:00.000Z',
      title: 'out-before',
    })
    const out2: CalendarEvent = makeEvent({
      start: '2025-01-02T00:00:00.000Z',
      end: '2025-01-02T01:00:00.000Z',
      title: 'out-after',
    })

    await addEvent(inside)
    await addEvent(out1)
    await addEvent(out2)

    // 不同的时区表示同一天的“某个时间点”，应都以其 UTC 日期为准
    const tzInputs = [
      // 东京 +09:00（同一日）
      '2025-01-01T12:00:00+09:00',
      // 纽约 -05:00（同一日）
      '2025-01-01T01:00:00-05:00',
      // UTC 自身
      '2025-01-01T00:01:00Z',
      // 仅日期（按 UTC）
      targetDayUTC,
    ]

    for (const input of tzInputs) {
      const list = await listEventsByDay(input)
      expect(list.length).toBe(1)
      expect(list[0].title).toBe('inside')
    }
  })
})
