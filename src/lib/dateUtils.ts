const DAY_MS = 86_400_000

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function withMinutes(date: Date, minutes: number | null): Date {
  const value = startOfLocalDay(date)
  if (minutes !== null) value.setMinutes(minutes)
  return value
}

export function daysBetween(start: Date, end: Date): number {
  return (end.getTime() - start.getTime()) / DAY_MS
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS)
}

export function formatDate(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return "-"
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function formatDateTime(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return "-"
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  return `${formatDate(date)} ${hours}:${minutes}`
}

export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "-"
  return value.toFixed(digits)
}

export function serializeDate(date: Date | null): string | null {
  return date ? formatDate(date) : null
}
