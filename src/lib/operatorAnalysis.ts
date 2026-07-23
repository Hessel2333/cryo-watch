import { operatorNames } from "@/lib/dimensionAnalysis"
import { mean } from "@/lib/statistics"
import type { CryogenRecord } from "@/types/cryogen"

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]

function validNonNegative(value: number | null): number | null {
  return value !== null && Number.isFinite(value) && value >= 0 ? value : null
}

function timestamp(record: CryogenRecord): number | null {
  if (!record.date) return null
  return new Date(record.date.getFullYear(), record.date.getMonth(), record.date.getDate()).getTime()
    + (record.startTimeMinutes ?? 0) * 60_000
}

export type OperatorDetailAnalysis = ReturnType<typeof buildOperatorDetailAnalysis>

export function buildOperatorDetailAnalysis(records: CryogenRecord[], name: string) {
  const matched = records.filter((record) => operatorNames(record.operator).includes(name))
  const dailyCounts = new Map<string, number>()
  const weekdayCounts = WEEKDAYS.map((label, weekday) => ({ weekday, label, count: 0 }))
  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({ hour, label: `${String(hour).padStart(2, "0")}:00`, count: 0 }))
  const durations: number[] = []
  const rates: number[] = []
  const amounts: number[] = []
  const trend: Array<{ timestamp: number; duration: number | null; rate: number | null; amount: number | null; rowIndex: number }> = []
  let heliumCount = 0
  let nitrogenCount = 0

  matched.forEach((record) => {
    if (record.cryogenType === "helium") heliumCount += 1
    if (record.cryogenType === "nitrogen") nitrogenCount += 1
    const duration = validNonNegative(record.durationMinutes)
    const rate = validNonNegative(record.refillRate)
    const amount = validNonNegative(record.refillAmountPercent)
    if (duration !== null) durations.push(duration)
    if (rate !== null) rates.push(rate)
    if (amount !== null) amounts.push(amount)
    const recordTimestamp = timestamp(record)
    if (recordTimestamp === null || !record.date) return
    const dateKey = `${record.date.getFullYear()}-${String(record.date.getMonth() + 1).padStart(2, "0")}-${String(record.date.getDate()).padStart(2, "0")}`
    dailyCounts.set(dateKey, (dailyCounts.get(dateKey) ?? 0) + 1)
    weekdayCounts[(record.date.getDay() + 6) % 7].count += 1
    if (record.startTimeMinutes !== null) {
      hourlyCounts[Math.min(Math.floor(record.startTimeMinutes / 60), 23)].count += 1
    }
    trend.push({ timestamp: recordTimestamp, duration, rate, amount, rowIndex: record.rowIndex })
  })

  trend.sort((a, b) => a.timestamp - b.timestamp || a.rowIndex - b.rowIndex)
  const frequency = [...dailyCounts.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    name,
    records: matched,
    participationCount: matched.length,
    activeDays: dailyCounts.size,
    heliumCount,
    nitrogenCount,
    averageDuration: mean(durations),
    averageRate: mean(rates),
    averageAmount: mean(amounts),
    latestTimestamp: trend.at(-1)?.timestamp ?? null,
    frequency,
    weekdayCounts,
    hourlyCounts,
    trend,
  }
}
