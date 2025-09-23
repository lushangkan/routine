import { Difficulty, Importance, type CalendarEvent, type Subtask } from '@/models/event'
import { addEvent, calendarDb } from '@/db'
import { faker } from '@faker-js/faker'

function atToday(h: number, m: number) {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0)
}

export async function seedDemoEvents(count = 5) {
  const createdISO = new Date().toISOString()
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone

  // start from 7:00, generate contiguous blocks with random lengths and gaps
  let cursor = atToday(7, 0)

  const makeSubtasks = (): Subtask[] | undefined => {
    if (Math.random() < 0.5) return undefined
    const n = faker.number.int({ min: 1, max: 3 })
    const arr: Subtask[] = []
    for (let i = 0; i < n; i++) {
      arr.push({
        id: faker.string.uuid(),
        title: faker.lorem.words({ min: 1, max: 3 }),
        done: Math.random() < 0.4,
      })
    }
    return arr
  }

  const toAdd: CalendarEvent[] = []
  for (let i = 0; i < count; i++) {
    const durationMin = faker.number.int({ min: 30, max: 90 })
    const end = new Date(cursor.getTime() + durationMin * 60000)

    const ev: CalendarEvent = {
      id: faker.string.uuid(),
      title: faker.lorem.words({ min: 1, max: 3 }),
      description: Math.random() < 0.5 ? faker.lorem.sentence() : undefined,
      start: cursor.toISOString(),
      end: end.toISOString(),
      importance: faker.helpers.arrayElement([
        Importance.Low,
        Importance.Normal,
        Importance.Medium,
        Importance.High,
      ]),
      difficulty: faker.helpers.arrayElement([
        Difficulty.Easy,
        Difficulty.Normal,
        Difficulty.Hard,
        Difficulty.Extreme,
      ]),
      isDone: Math.random() < 0.3,
      subtasks: makeSubtasks(),
      createdAt: createdISO,
      updatedAt: createdISO,
      timezone,
    }

    toAdd.push(ev)

    // move cursor forward with a small random gap
    const gapMin = faker.number.int({ min: 5, max: 30 })
    cursor = new Date(end.getTime() + gapMin * 60000)
  }

  for (const ev of toAdd) await addEvent(ev)

  return toAdd.length
}

function getLocalDayRangeISO(d: Date) {
  const startLocal = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
  const endLocal = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
  return { startISO: startLocal.toISOString(), endISO: endLocal.toISOString() }
}

export async function clearTodayEvents() {
  const today = new Date()
  const { startISO, endISO } = getLocalDayRangeISO(today)
  const rows = await calendarDb
    .table('events')
    .where('start')
    .between(startISO, endISO, true, true)
    .toArray()
  if (rows.length === 0) return 0
  const ids = rows.map(r => r.id)
  await calendarDb.table('events').bulkDelete(ids)
  return ids.length
}
