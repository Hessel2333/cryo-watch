import { formatDate } from "@/lib/dateUtils"
import type { CalendarDayType } from "@/types/cryogen"

interface HolidayRange {
  start: string
  end: string
}

const HOLIDAY_RANGES: HolidayRange[] = [
  { start: "2024-01-01", end: "2024-01-01" },
  { start: "2024-02-10", end: "2024-02-17" },
  { start: "2024-04-04", end: "2024-04-06" },
  { start: "2024-05-01", end: "2024-05-05" },
  { start: "2024-06-08", end: "2024-06-10" },
  { start: "2024-09-15", end: "2024-09-17" },
  { start: "2024-10-01", end: "2024-10-07" },
  { start: "2025-01-01", end: "2025-01-01" },
  { start: "2025-01-28", end: "2025-02-04" },
  { start: "2025-04-04", end: "2025-04-06" },
  { start: "2025-05-01", end: "2025-05-05" },
  { start: "2025-05-31", end: "2025-06-02" },
  { start: "2025-10-01", end: "2025-10-08" },
  { start: "2026-01-01", end: "2026-01-03" },
  { start: "2026-02-15", end: "2026-02-23" },
  { start: "2026-04-04", end: "2026-04-06" },
  { start: "2026-05-01", end: "2026-05-05" },
  { start: "2026-06-19", end: "2026-06-21" },
  { start: "2026-09-25", end: "2026-09-27" },
  { start: "2026-10-01", end: "2026-10-07" },
]

const ADJUSTED_WORKDAYS = new Set([
  "2024-02-04",
  "2024-02-18",
  "2024-04-07",
  "2024-04-28",
  "2024-05-11",
  "2024-09-14",
  "2024-09-29",
  "2024-10-12",
  "2025-01-26",
  "2025-02-08",
  "2025-04-27",
  "2025-09-28",
  "2025-10-11",
  "2026-01-04",
  "2026-02-14",
  "2026-02-28",
  "2026-05-09",
  "2026-09-20",
  "2026-10-10",
])

function dateRange(start: string, end: string): string[] {
  const values: string[] = []
  const cursor = new Date(`${start}T00:00:00`)
  const limit = new Date(`${end}T00:00:00`)
  while (cursor <= limit) {
    values.push(formatDate(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return values
}

const HOLIDAYS = new Set(HOLIDAY_RANGES.flatMap((range) => dateRange(range.start, range.end)))

export const CHINA_HOLIDAY_COVERAGE_YEARS = [2024, 2025, 2026]

export function classifyChinaCalendarDay(date: Date): CalendarDayType {
  const key = formatDate(date)
  if (ADJUSTED_WORKDAYS.has(key)) return "工作日"
  if (HOLIDAYS.has(key)) return "法定节假日"
  const day = date.getDay()
  return day === 0 || day === 6 ? "周末" : "工作日"
}
