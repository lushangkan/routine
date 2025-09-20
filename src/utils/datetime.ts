export function roundToNextHalfHour(base = new Date()): Date {
  const result = new Date(base)
  result.setSeconds(0, 0)
  const minutes = result.getMinutes()
  const remainder = minutes % 30
  const needsBump = remainder === 0 && result.getTime() <= base.getTime()
  const increment = remainder === 0 ? (needsBump ? 30 : 0) : 30 - remainder
  result.setMinutes(minutes + increment)
  return result
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000)
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function toDateTimeLocalValue(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hours = `${date.getHours()}`.padStart(2, '0')
  const minutes = `${date.getMinutes()}`.padStart(2, '0')
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

export function parseDateTimeLocal(value: string | null | undefined): Date | null {
  if (!value) return null
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/)
  if (!match) return null
  const [, year, month, day, hours, minutes] = match
  const parsed = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hours),
    Number(minutes),
    0,
    0,
  )
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function defaultEventRange(): { start: Date; end: Date } {
  return defaultEventRangeForDay(new Date())
}

export function defaultEventRangeForDay(baseDay: Date): { start: Date; end: Date } {
  const today = new Date()
  const candidate = new Date(
    baseDay.getFullYear(),
    baseDay.getMonth(),
    baseDay.getDate(),
    today.getHours(),
    today.getMinutes(),
    0,
    0,
  )
  let start = roundToNextHalfHour(candidate)

  if (!isSameDay(start, baseDay)) {
    start = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 9, 0, 0, 0)
  }

  let end = addMinutes(start, 30)
  if (!isSameDay(end, baseDay)) {
    end = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 23, 59, 0, 0)
  }

  return { start, end }
}
