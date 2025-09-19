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

export function defaultEventRange(): { start: Date; end: Date } {
  const start = roundToNextHalfHour(new Date())
  const end = addMinutes(start, 30)
  return { start, end }
}
