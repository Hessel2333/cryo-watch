import { CHINA_HOLIDAY_COVERAGE_YEARS, classifyChinaCalendarDay } from "@/lib/chinaHolidays"
import { mean } from "@/lib/statistics"
import type {
  CalendarDayStat,
  CalendarDayType,
  CryogenRecord,
  DimensionAnalysis,
  DimensionFilter,
  DimensionSlice,
  HistogramBin,
  OperatorStat,
  RefillProcessPoint,
  WeekdayStat,
} from "@/types/cryogen"

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
const CALENDAR_TYPES: CalendarDayType[] = ["工作日", "周末", "法定节假日"]

function validNonNegative(value: number | null): number | null {
  return value !== null && Number.isFinite(value) && value >= 0 ? value : null
}

function postLevel(record: CryogenRecord): number | null {
  return record.stableAfterPercent ?? record.afterPercent
}

function recordTimestamp(record: CryogenRecord): number {
  const date = record.date!
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() + (record.startTimeMinutes ?? 0) * 60_000
}

export function operatorNames(value: string | null): string[] {
  if (!value) return []
  return [...new Set(value.split(/[、,，/;；+\s]+/).map((name) => name.trim()).filter((name) => name && name !== "-"))]
}

function createHistogram(values: number[], step: number, fixedMin?: number, fixedMax?: number): HistogramBin[] {
  if (!values.length) return []
  const rawMin = fixedMin ?? Math.floor(Math.min(...values) / step) * step
  const rawMax = fixedMax ?? Math.ceil(Math.max(...values) / step) * step
  const min = Number.isFinite(rawMin) ? rawMin : 0
  const max = Math.max(rawMax, min + step)
  const count = Math.max(Math.ceil((max - min) / step), 1)
  const bins = Array.from({ length: count }, (_, index) => {
    const start = min + index * step
    const end = index === count - 1 ? max : start + step
    return {
      label: `${start.toFixed(step < 1 ? 1 : 0)}–${end.toFixed(step < 1 ? 1 : 0)}`,
      min: start,
      max: end,
      count: 0,
    }
  })
  values.forEach((value) => {
    const index = Math.min(Math.max(Math.floor((value - min) / step), 0), bins.length - 1)
    bins[index].count += 1
  })
  return bins
}

function buildOperatorStats(records: CryogenRecord[]): OperatorStat[] {
  const accumulators = new Map<
    string,
    {
      participationCount: number
      heliumCount: number
      nitrogenCount: number
      durations: number[]
      rates: number[]
      amounts: number[]
      before: number[]
      after: number[]
    }
  >()

  records.forEach((record) => {
    operatorNames(record.operator).forEach((name) => {
      const entry = accumulators.get(name) ?? {
        participationCount: 0,
        heliumCount: 0,
        nitrogenCount: 0,
        durations: [],
        rates: [],
        amounts: [],
        before: [],
        after: [],
      }
      entry.participationCount += 1
      if (record.cryogenType === "helium") entry.heliumCount += 1
      if (record.cryogenType === "nitrogen") entry.nitrogenCount += 1
      const duration = validNonNegative(record.durationMinutes)
      const rate = validNonNegative(record.refillRate)
      const amount = validNonNegative(record.refillAmountPercent)
      const after = postLevel(record)
      if (duration !== null) entry.durations.push(duration)
      if (rate !== null) entry.rates.push(rate)
      if (amount !== null) entry.amounts.push(amount)
      if (record.beforePercent !== null) entry.before.push(record.beforePercent)
      if (after !== null) entry.after.push(after)
      accumulators.set(name, entry)
    })
  })

  return [...accumulators.entries()]
    .map(([name, entry]) => ({
      name,
      participationCount: entry.participationCount,
      heliumCount: entry.heliumCount,
      nitrogenCount: entry.nitrogenCount,
      averageDuration: mean(entry.durations),
      averageRefillRate: mean(entry.rates),
      averageRefillAmount: mean(entry.amounts),
      averageBeforeLevel: mean(entry.before),
      averageAfterLevel: mean(entry.after),
    }))
    .sort((a, b) => b.participationCount - a.participationCount || a.name.localeCompare(b.name, "zh-CN"))
}

function buildWeekdayStats(records: CryogenRecord[]): WeekdayStat[] {
  const beforeValues = Array.from({ length: 7 }, () => [] as number[])
  const stats = WEEKDAYS.map((label, weekday) => ({ weekday, label, count: 0, heliumCount: 0, nitrogenCount: 0 }))
  records.forEach((record) => {
    if (!record.date) return
    const weekday = (record.date.getDay() + 6) % 7
    const stat = stats[weekday]
    stat.count += 1
    if (record.cryogenType === "helium") stat.heliumCount += 1
    if (record.cryogenType === "nitrogen") stat.nitrogenCount += 1
    if (record.beforePercent !== null) beforeValues[weekday].push(record.beforePercent)
  })
  return stats.map((stat) => ({ ...stat, averageBeforeLevel: mean(beforeValues[stat.weekday]) }))
}

function buildCalendarStats(records: CryogenRecord[]): CalendarDayStat[] {
  const stats = new Map(CALENDAR_TYPES.map((type) => [type, { type, count: 0, heliumCount: 0, nitrogenCount: 0 }]))
  records.forEach((record) => {
    if (!record.date) return
    const stat = stats.get(classifyChinaCalendarDay(record.date))!
    stat.count += 1
    if (record.cryogenType === "helium") stat.heliumCount += 1
    if (record.cryogenType === "nitrogen") stat.nitrogenCount += 1
  })
  return CALENDAR_TYPES.map((type) => stats.get(type)!)
}

function buildSlice(records: CryogenRecord[], filter: DimensionFilter): DimensionSlice {
  const filtered = records.filter(
    (record) => record.date && record.cryogenType !== "unknown" && (filter === "all" || record.cryogenType === filter),
  )
  const hourlyStats = Array.from({ length: 24 }, (_, hour) => ({ hour, label: `${String(hour).padStart(2, "0")}:00`, count: 0 }))
  const weekHourCounts = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0))
  filtered.forEach((record) => {
    if (record.startTimeMinutes === null) return
    const hour = Math.min(Math.floor(record.startTimeMinutes / 60), 23)
    const weekday = (record.date!.getDay() + 6) % 7
    hourlyStats[hour].count += 1
    weekHourCounts[weekday][hour] += 1
  })

  const environmentPoints = filtered
    .filter((record) => record.temperature !== null || record.humidity !== null)
    .map((record) => ({
      id: `${record.id}-environment`,
      date: new Date(recordTimestamp(record)),
      timestamp: recordTimestamp(record),
      rowIndex: record.rowIndex,
      temperature: record.temperature,
      humidity: record.humidity,
      refillRate: validNonNegative(record.refillRate),
    }))

  const refillPoints: RefillProcessPoint[] = filtered.map((record) => ({
    id: `${record.id}-process`,
    date: new Date(recordTimestamp(record)),
    timestamp: recordTimestamp(record),
    rowIndex: record.rowIndex,
    cryogen: record.cryogenType as "helium" | "nitrogen",
    operator: record.operator,
    beforeLevel: record.beforePercent,
    afterLevel: postLevel(record),
    durationMinutes: validNonNegative(record.durationMinutes),
    refillAmount: validNonNegative(record.refillAmountPercent),
    refillRate: validNonNegative(record.refillRate),
    temperature: record.temperature,
    humidity: record.humidity,
  }))

  const operatorStats = buildOperatorStats(filtered)
  const weekdayStats = buildWeekdayStats(filtered)
  const validRates = refillPoints.flatMap((point) => (point.refillRate === null ? [] : [point.refillRate]))
  const datedCount = filtered.length
  const environmentCount = environmentPoints.filter(
    (point) => point.temperature !== null && point.humidity !== null,
  ).length

  return {
    recordCount: filtered.length,
    operatorStats,
    weekdayStats,
    calendarStats: buildCalendarStats(filtered),
    hourlyStats,
    weekHourCells: weekHourCounts.flatMap((hours, weekday) =>
      hours.map((count, hour) => ({ weekday, hour, count })),
    ),
    environmentPoints,
    temperatureHistogram: createHistogram(
      environmentPoints.flatMap((point) => (point.temperature === null ? [] : [point.temperature])),
      2,
    ),
    humidityHistogram: createHistogram(
      environmentPoints.flatMap((point) => (point.humidity === null ? [] : [point.humidity])),
      5,
    ),
    refillPoints,
    beforeHistogram: createHistogram(
      refillPoints.flatMap((point) => (point.beforeLevel === null ? [] : [point.beforeLevel])),
      20,
      0,
      120,
    ),
    afterHistogram: createHistogram(
      refillPoints.flatMap((point) => (point.afterLevel === null ? [] : [point.afterLevel])),
      20,
      0,
      120,
    ),
    refillRateHistogram: createHistogram(validRates, 0.1),
    metrics: {
      topOperator: operatorStats[0]?.name ?? null,
      busiestWeekday:
        weekdayStats.reduce<WeekdayStat | null>((best, stat) => (!best || stat.count > best.count ? stat : best), null)
          ?.label ?? null,
      peakHour:
        hourlyStats.reduce<(typeof hourlyStats)[number] | null>(
          (best, stat) => (!best || stat.count > best.count ? stat : best),
          null,
        )?.count
          ? hourlyStats.reduce((best, stat) => (stat.count > best.count ? stat : best)).hour
          : null,
      averageRefillRate: mean(validRates),
      environmentCoverage: datedCount ? environmentCount / datedCount : 0,
    },
  }
}

export function buildDimensionAnalysis(records: CryogenRecord[]): DimensionAnalysis {
  const years = [...new Set(records.flatMap((record) => (record.date ? [record.date.getFullYear()] : [])))].sort()
  const covered = new Set(CHINA_HOLIDAY_COVERAGE_YEARS)
  return {
    all: buildSlice(records, "all"),
    helium: buildSlice(records, "helium"),
    nitrogen: buildSlice(records, "nitrogen"),
    holidayCoverageYears: CHINA_HOLIDAY_COVERAGE_YEARS,
    uncoveredYears: years.filter((year) => !covered.has(year)),
  }
}
