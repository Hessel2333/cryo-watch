export const CHART_COLORS = {
  helium: "#007AFF",
  nitrogen: "#5856D6",
  alert: "#FF3B30",
  warning: "#FF9500",
  neutral: "#8E8E93",
  grid: "#D1D1D6",
  text: "#1C1C1E",
  muted: "#636366",
  surface: "rgba(255, 255, 255, 0.98)",
} as const

export const CYCLE_COLORS = ["#007AFF", "#5856D6", "#AF52DE", "#FF9500", "#FF3B30", "#5AC8FA"]

export const chartGrid = {
  top: 48,
  right: 20,
  bottom: 34,
  left: 48,
  containLabel: false,
}

export const chartAxisLabel = {
  color: CHART_COLORS.muted,
  fontFamily: "Geist Variable, -apple-system, BlinkMacSystemFont, sans-serif",
  fontSize: 12,
  fontWeight: 500,
  hideOverlap: true,
}

export const chartTooltip = {
  backgroundColor: CHART_COLORS.surface,
  borderColor: "#D1D1D6",
  borderWidth: 1,
  padding: [10, 12],
  textStyle: {
    color: CHART_COLORS.text,
    fontFamily: "Geist Variable, -apple-system, BlinkMacSystemFont, sans-serif",
    fontSize: 13,
    fontWeight: 500,
  },
  extraCssText: "border-radius: 12px; box-shadow: 0 12px 34px rgba(35,45,65,.10);",
} as const

export interface TooltipDatum {
  axisValue?: unknown
  color?: string
  data?: unknown
  marker?: string
  seriesName?: string
  value?: unknown
}

export function tooltipParams(value: unknown): TooltipDatum[] {
  return Array.isArray(value) ? (value as TooltipDatum[]) : value ? [value as TooltipDatum] : []
}

export function numericTooltipValue(value: unknown, tupleIndex = 1): number | null {
  const candidate = Array.isArray(value) ? value[tupleIndex] : value
  const parsed = typeof candidate === "number" ? candidate : Number(candidate)
  return Number.isFinite(parsed) ? parsed : null
}

export function tooltipMarker(param: TooltipDatum): string {
  return typeof param.marker === "string" ? param.marker : ""
}
