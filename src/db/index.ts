import type { CalendarEvent } from '@/models/event'
import type { DayRecord } from '@/models/day'
import Dexie, { type EntityTable } from 'dexie'

// 使用 Dexie 定义本地 IndexedDB 数据库
// 表：events（主键 id，建立 start/end 等字段索引便于查询）
const calendarDb = new Dexie('CalendarEventDatabase') as Dexie & {
  events: EntityTable<CalendarEvent, 'id'>
  days: EntityTable<DayRecord, 'id'>
}

calendarDb.version(1).stores({
  // 索引说明：
  // id 为主键；start/end/createdAt/updatedAt/isDone/importance 建立索引，方便范围/条件查询
  events: 'id, start, end, createdAt, updatedAt, isDone, importance',
})

// v2: 新增 days 表（保留 events 架构不变）
calendarDb.version(2).stores({
  events: 'id, start, end, createdAt, updatedAt, isDone, importance',
  days: 'id, updatedAt',
})

// 新增事件
// 传入完整的 CalendarEvent 对象（包含 id、start/end 等）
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

// 按天列出事件（基于 UTC 的自然日）
// day 可以是 Date 或 ISO 字符串，将会计算该天的 UTC 起止时间，
// 返回 start 时间落在该区间内的事件列表，按 start 升序排列。
export async function listEventsByDay(day: Date | string): Promise<CalendarEvent[]> {
  const d = typeof day === 'string' ? new Date(day) : day
  const startOfDay = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0),
  )
  const endOfDay = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999),
  )

  const startISO = startOfDay.toISOString()
  const endISO = endOfDay.toISOString()

  // 使用字符串范围查询（ISO 时间可进行字典序比较）
  const rows = await calendarDb
    .table('events')
    .where('start')
    .between(startISO, endISO, true, true)
    .sortBy('start')

  return rows
}

// —— Days helpers ——

// 将任意日期/ISO 字符串转换为 UTC 自然日主键（YYYY-MM-DD）
export function dayIdUTC(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// 新增一天记录（严格新增，不存在则添加）
export async function addDay(record: DayRecord): Promise<void> {
  await calendarDb.table('days').add(record)
}

// 获取某天（根据传入日期或字符串计算 UTC 自然日）
export async function getDay(input: Date | string): Promise<DayRecord | undefined> {
  const id = dayIdUTC(input)
  return calendarDb.table('days').get(id)
}

// 更新某天（根据 id 更新部分字段，并自动刷新 updatedAt）
export async function updateDay(id: string, changes: Partial<DayRecord>): Promise<number> {
  return calendarDb.table('days').update(id, { ...changes, updatedAt: new Date().toISOString() })
}

// 删除某天
export async function deleteDay(id: string): Promise<void> {
  await calendarDb.table('days').delete(id)
}

// 便捷：按日期 UPSERT day_energy（不存在则创建，存在则更新）
export async function upsertDayByDate(input: Date | string, day_energy: number): Promise<void> {
  const id = dayIdUTC(input)
  const now = new Date().toISOString()
  const existing = await calendarDb.table('days').get(id)
  if (existing) {
    await calendarDb.table('days').update(id, { day_energy, updatedAt: now })
  } else {
    const rec: DayRecord = { id, day_energy, createdAt: now, updatedAt: now }
    await calendarDb.table('days').add(rec)
  }
}

export { calendarDb }
