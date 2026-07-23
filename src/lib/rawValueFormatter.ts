import { formatDate } from "@/lib/dateUtils"

type RawValueContext = {
  date: Date | null
  startTimeMinutes: number | null
  endTimeMinutes: number | null
}

const compactNumber = new Intl.NumberFormat("zh-CN", {
  maximumFractionDigits: 3,
  useGrouping: false,
})

function formatMinutes(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return "-"
  const rounded = Math.round(minutes)
  const normalized = ((rounded % 1440) + 1440) % 1440
  const hours = String(Math.floor(normalized / 60)).padStart(2, "0")
  const minute = String(normalized % 60).padStart(2, "0")
  return `${hours}:${minute}`
}

function formatDateTimeCell(value: Date): string {
  const hours = String(value.getHours()).padStart(2, "0")
  const minutes = String(value.getMinutes()).padStart(2, "0")
  return `${hours}:${minutes}`
}

export function formatRawCellValue(key: string, value: unknown, context: RawValueContext): string {
  const normalizedKey = key.replace(/\s/g, "")
  if (normalizedKey.includes("开始时间") || normalizedKey.includes("起始时间")) {
    return context.startTimeMinutes !== null
      ? formatMinutes(context.startTimeMinutes)
      : value instanceof Date
        ? formatDateTimeCell(value)
        : String(value ?? "-")
  }
  if (normalizedKey.includes("结束时间") || normalizedKey.includes("完成时间")) {
    return context.endTimeMinutes !== null
      ? formatMinutes(context.endTimeMinutes)
      : value instanceof Date
        ? formatDateTimeCell(value)
        : String(value ?? "-")
  }
  if (normalizedKey.includes("日期")) {
    return context.date ? formatDate(context.date) : value instanceof Date ? formatDate(value) : String(value ?? "-")
  }
  if (value instanceof Date) return formatDate(value)
  if (typeof value === "number") return Number.isFinite(value) ? compactNumber.format(value) : "-"
  return String(value ?? "-")
}
