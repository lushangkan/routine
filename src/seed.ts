import { Importance, type CalendarEvent, type Subtask } from '@/models/event'
import { addEventWithRules, calendarDb, getMaxOrderForDay } from '@/db'
import { faker } from '@faker-js/faker'
import { toDayKey } from '@/utils/datetime'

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

  let added = 0
  for (let i = 0; i < count; i++) {
    const durationMin = faker.number.int({ min: 30, max: 90 })
    const dayKey = toDayKey(cursor)
    const order = (await getMaxOrderForDay(dayKey)) + 1000

    const ev: CalendarEvent = {
      id: faker.string.uuid(),
      title: faker.lorem.words({ min: 1, max: 3 }),
      description: Math.random() < 0.5 ? faker.lorem.sentence() : undefined,
      start: cursor.toISOString(),
      durationMin,
      dayKey,
      order,
      importance: faker.helpers.arrayElement([
        Importance.Low,
        Importance.Normal,
        Importance.Medium,
        Importance.High,
      ]),
      isDone: Math.random() < 0.3,
      subtasks: makeSubtasks(),
      createdAt: createdISO,
      updatedAt: createdISO,
      timezone,
    }

    await addEventWithRules(ev)
    added++

    // 可能插入一个灵活任务
    if (Math.random() < 0.5) {
      const flex: CalendarEvent = {
        id: faker.string.uuid(),
        title: faker.lorem.words({ min: 1, max: 3 }),
        description: Math.random() < 0.5 ? faker.lorem.sentence() : undefined,
        durationMin: faker.number.int({ min: 10, max: 50 }),
        dayKey,
        order: (await getMaxOrderForDay(dayKey)) + 1000,
        importance: faker.helpers.arrayElement([
          Importance.Low,
          Importance.Normal,
          Importance.Medium,
          Importance.High,
        ]),
        isDone: Math.random() < 0.2,
        subtasks: makeSubtasks(),
        createdAt: createdISO,
        updatedAt: createdISO,
        timezone,
      }
      await addEventWithRules(flex)
      added++
    }

    // move cursor forward with a small random gap
    const end = new Date(cursor.getTime() + durationMin * 60000)
    const gapMin = faker.number.int({ min: 5, max: 30 })
    cursor = new Date(end.getTime() + gapMin * 60000)
  }

  return added
}

export async function clearTodayEvents() {
  const today = new Date()
  const dayKey = toDayKey(today)
  const rows = await calendarDb.table('events').where('dayKey').equals(dayKey).toArray()
  if (rows.length === 0) return 0
  const ids = rows.map((r) => r.id)
  await calendarDb.table('events').bulkDelete(ids)
  return ids.length
}
