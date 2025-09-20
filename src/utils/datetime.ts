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

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function defaultEventRange(baseDay?: Date): { start: Date; end: Date } {
  const now = new Date()
  const base = baseDay
    ? new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), now.getHours(), now.getMinutes(), 0, 0)
    : new Date(now)

  let start = roundToNextHalfHour(base)
  if (baseDay && !isSameDay(start, baseDay)) {
    start = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), 23, 0, 0, 0)
  }

  const end = addMinutes(start, 30)
  return { start, end }
}

// 本地日期 -> YYYY-MM-DD
export function toDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Option A 格式：45分钟 / 1小时15分钟
export function formatDuration(mins: number): string {
  const m = Math.max(0, Math.round(mins))
  if (m <= 0) return '0分钟'
  const h = Math.floor(m / 60)
  const mm = m % 60
  if (h > 0 && mm === 0) return `${h}小时`
  if (h === 0) return `${m}分钟`
  return `${h}小时${mm}分钟`
}

// 通过 start 与时长得到结束时间
export function endFromStartAndDuration(start: Date, durationMin: number): Date {
  return addMinutes(start, durationMin)
}
