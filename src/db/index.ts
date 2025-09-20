import type { CalendarEvent } from '@/models/event'
import Dexie, { type EntityTable } from 'dexie'
import { toDayKey } from '@/utils/datetime'

// 使用 Dexie 定义本地 IndexedDB 数据库
// 表：events（主键 id，按 dayKey 查询并以 order 排序）
const calendarDb = new Dexie('CalendarEventDatabase') as Dexie & {
  events: EntityTable<CalendarEvent, 'id'>
}

// v2：改用 dayKey + order + durationMin；开发阶段直接清空
calendarDb
  .version(2)
  .stores({
    // 索引：按天查询用 dayKey；按顺序排序用 order；保留 start/createdAt/updatedAt 等索引便于调试
    events: 'id, dayKey, order, start, createdAt, updatedAt, isDone, importance',
  })
  .upgrade(async (tx) => {
    // 开发阶段：直接清空原有数据
    await tx.table('events').clear()
  })

// 新增事件（传入完整的 CalendarEvent 对象）
export async function addEvent(event: CalendarEvent): Promise<void> {
  await calendarDb.table('events').add(event)
}

// 更新事件
// 根据 id 更新部分字段，返回受影响条数（0/1）
export async function updateEvent(id: string, changes: Partial<CalendarEvent>): Promise<number> {
  return calendarDb.table('events').update(id, changes)
}

// 删除事件
export async function deleteEvent(id: string): Promise<void> {
  await calendarDb.table('events').delete(id)
}

// 解析 DayKey
function toDayKeyFromInput(day: Date | string): string {
  if (typeof day === 'string') {
    // 允许直接传 YYYY-MM-DD
    const m = day.match(/^\d{4}-\d{2}-\d{2}$/)
    if (m) return day
    return toDayKey(new Date(day))
  }
  return toDayKey(day)
}

// 按天列出事件（基于本地 dayKey），按 order 排序
export async function listEventsByDay(day: Date | string): Promise<CalendarEvent[]> {
  const dayKey = toDayKeyFromInput(day)
  const rows = await calendarDb.table('events').where('dayKey').equals(dayKey).sortBy('order')
  return rows
}

// 获取某天的最大 order（没有则返回 0）
export async function getMaxOrderForDay(dayKey: string): Promise<number> {
  const rows = await calendarDb.table('events').where('dayKey').equals(dayKey).sortBy('order')
  if (rows.length === 0) return 0
  return rows[rows.length - 1].order
}

// 将某天的所有任务以 1000 递增重排，返回受影响数量
export async function resequenceOrders(dayKey: string, step = 1000): Promise<number> {
  const rows = await calendarDb.table('events').where('dayKey').equals(dayKey).sortBy('order')
  let order = step
  let affected = 0
  await calendarDb.transaction('rw', calendarDb.table('events'), async () => {
    for (const e of rows) {
      if (e.order !== order) {
        await calendarDb
          .table('events')
          .update(e.id, { order, updatedAt: new Date().toISOString() })
        affected++
      }
      order += step
    }
  })
  return affected
}

// 原子交换同一天中两个事件的 order
export async function swapOrders(dayKey: string, aId: string, bId: string): Promise<void> {
  await calendarDb.transaction('rw', calendarDb.table('events'), async () => {
    const a = await calendarDb.table('events').get(aId)
    const b = await calendarDb.table('events').get(bId)
    if (!a || !b) throw new Error('事件不存在')
    if (a.dayKey !== dayKey || b.dayKey !== dayKey) throw new Error('不在同一天，无法交换顺序')
    await calendarDb
      .table('events')
      .update(a.id, { order: b.order, updatedAt: new Date().toISOString() })
    await calendarDb
      .table('events')
      .update(b.id, { order: a.order, updatedAt: new Date().toISOString() })
  })
}

// 计算固定任务插入到某天时应使用的 order（保持固定任务按开始时间的相对顺序）
export async function computeInsertOrderForFixed(dayKey: string, start: Date): Promise<number> {
  const list = await calendarDb.table('events').where('dayKey').equals(dayKey).sortBy('order')

  // 找到第一个 start 大于新任务 start 的固定任务在“全列表”中的索引
  let insertBeforeIndex: number | null = null
  for (let i = 0; i < list.length; i++) {
    const e = list[i]
    if (!e.start) continue
    const s = new Date(e.start)
    if (s.getTime() > start.getTime()) {
      insertBeforeIndex = i
      break
    }
  }

  if (insertBeforeIndex !== null) {
    const prevOrder = insertBeforeIndex > 0 ? list[insertBeforeIndex - 1].order : 0
    const nextOrder = list[insertBeforeIndex].order
    if (nextOrder - prevOrder > 1) return Math.floor((prevOrder + nextOrder) / 2)
    await resequenceOrders(dayKey)
    const refreshed = await calendarDb
      .table('events')
      .where('dayKey')
      .equals(dayKey)
      .sortBy('order')
    const prevOrder2 = insertBeforeIndex > 0 ? refreshed[insertBeforeIndex - 1].order : 0
    const nextOrder2 = refreshed[insertBeforeIndex].order
    return Math.floor((prevOrder2 + nextOrder2) / 2)
  }

  // 没有更晚的固定任务，插在最后一个固定任务之后
  let lastFixedIndex = -1
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].start) {
      lastFixedIndex = i
      break
    }
  }

  const max = list.length > 0 ? list[list.length - 1].order : 0
  if (lastFixedIndex === -1) {
    // 当天没有固定任务，直接追加到末尾
    return max + 1000
  }

  // 尝试插到最后一个固定任务之后、下一个任务之前
  const prevOrder = list[lastFixedIndex].order
  const nextOrder = lastFixedIndex + 1 < list.length ? list[lastFixedIndex + 1].order : max + 2000
  if (nextOrder - prevOrder > 1) return Math.floor((prevOrder + nextOrder) / 2)
  await resequenceOrders(dayKey)
  const refreshed2 = await calendarDb.table('events').where('dayKey').equals(dayKey).sortBy('order')
  const prevOrder2 = refreshed2[lastFixedIndex].order
  const nextOrder2 =
    lastFixedIndex + 1 < refreshed2.length
      ? refreshed2[lastFixedIndex + 1].order
      : prevOrder2 + 2000
  return Math.floor((prevOrder2 + nextOrder2) / 2)
}

// 固定任务冲突检测：[start, end) 是否与同日任何固定任务相交（excludeId 排除自身）
export async function ensureNoOverlapForFixed(
  dayKey: string,
  start: Date,
  durationMin: number,
  excludeId?: string,
): Promise<void> {
  const rows = await calendarDb.table('events').where('dayKey').equals(dayKey).toArray()
  const newStart = start.getTime()
  const newEnd = start.getTime() + Math.max(0, Math.round(durationMin)) * 60000
  for (const e of rows) {
    if (!e.start) continue
    if (excludeId && e.id === excludeId) continue
    const s = new Date(e.start).getTime()
    const end = s + (e.durationMin ?? 0) * 60000
    if (newStart < end && newEnd > s) {
      throw new Error(`与「${e.title}」时间重叠`)
    }
  }
}

// 统一新增：按规则处理 dayKey/order 和冲突
export async function addEventWithRules(event: CalendarEvent): Promise<void> {
  const nowISO = new Date().toISOString()
  const isFixed = !!event.start
  let dayKey = event.dayKey
  if (isFixed && event.start) dayKey = toDayKey(new Date(event.start))
  if (!dayKey) dayKey = toDayKey(new Date())

  let order = event.order ?? 0
  if (isFixed && event.start) {
    await ensureNoOverlapForFixed(dayKey, new Date(event.start), event.durationMin)
    order = await computeInsertOrderForFixed(dayKey, new Date(event.start))
  } else {
    order = (await getMaxOrderForDay(dayKey)) + 1000
  }

  const toInsert: CalendarEvent = {
    id: event.id,
    title: event.title,
    description: event.description,
    start: event.start,
    durationMin: event.durationMin,
    dayKey,
    order,
    importance: event.importance,
    isDone: event.isDone,
    subtasks: event.subtasks,
    createdAt: event.createdAt ?? nowISO,
    updatedAt: event.updatedAt ?? nowISO,
    timezone: event.timezone,
  }
  await addEvent(toInsert)
}

// 统一更新：变更固定/灵活、时间或 dayKey 时，处理冲突与顺序
export async function updateEventWithRules(
  id: string,
  changes: Partial<CalendarEvent>,
): Promise<number> {
  const prev = await calendarDb.table('events').get(id)
  if (!prev) throw new Error('要更新的事件不存在')

  const next: CalendarEvent = { ...prev, ...changes }
  const wasFixed = !!prev.start
  const isFixed = !!next.start

  // 目标 dayKey
  let dayKey = next.dayKey
  if (isFixed && next.start) dayKey = toDayKey(new Date(next.start))
  if (!dayKey) dayKey = prev.dayKey

  // 计算新 order
  let order = prev.order
  const updatedAt = new Date().toISOString()

  if (isFixed) {
    // 固定任务：校验冲突并计算插入位置（若 start/dayKey 变化）
    await ensureNoOverlapForFixed(dayKey, new Date(next.start!), next.durationMin, id)
    if (!wasFixed || prev.start !== next.start || prev.dayKey !== dayKey) {
      order = await computeInsertOrderForFixed(dayKey, new Date(next.start!))
    }
  } else {
    // 变为灵活或保持灵活：若 dayKey 变化，则放尾部
    if (prev.dayKey !== dayKey || wasFixed) {
      order = (await getMaxOrderForDay(dayKey)) + 1000
    }
    next.start = undefined
  }

  return updateEvent(id, { ...changes, dayKey, order, updatedAt, start: next.start })
}

export { calendarDb }
