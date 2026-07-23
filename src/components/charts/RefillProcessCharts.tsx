import { useMemo } from "react"
import { ChartEmpty } from "@/components/charts/ChartEmpty"
import { EChart, type CryoChartOption } from "@/components/charts/EChart"
import {
  CHART_COLORS,
  chartAxisLabel,
  chartGrid,
  chartTooltip,
  numericTooltipValue,
  tooltipMarker,
  tooltipParams,
} from "@/components/charts/chartTheme"
import { formatDate } from "@/lib/dateUtils"
import type { HistogramBin, RefillProcessPoint } from "@/types/cryogen"

export function RefillRateTrendChart({ data }: { data: RefillProcessPoint[] }) {
  const valid = data.filter((point) => point.refillRate !== null)
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "有效补充速度随日期变化趋势，区分液氦和液氮。" },
        color: [CHART_COLORS.helium, CHART_COLORS.nitrogen],
        grid: { ...chartGrid, top: 48 },
        legend: { top: 0, left: 4, itemWidth: 18, itemHeight: 3, textStyle: chartAxisLabel },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "line", lineStyle: { color: "#AEAEB2" } },
          formatter: (value: unknown) => {
            const params = tooltipParams(value)
            const timestamp = numericTooltipValue(params[0]?.value, 0)
            const rows = params.map((param) => {
              const rate = numericTooltipValue(param.value)
              return rate === null ? "" : `${tooltipMarker(param)}${param.seriesName}<span style="float:right;margin-left:20px;font-weight:600">${rate.toFixed(2)} %/min</span>`
            })
            return `<div style="margin-bottom:6px;color:#636366">${timestamp === null ? "" : formatDate(new Date(timestamp))}</div>${rows.join("<br/>")}`
          },
        },
        xAxis: {
          type: "time",
          boundaryGap: false,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { ...chartAxisLabel, formatter: (value: number) => formatDate(new Date(value)).slice(5) },
          splitLine: { show: false },
        },
        yAxis: {
          type: "value",
          min: 0,
          name: "%/min",
          nameTextStyle: chartAxisLabel,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        series: [
          {
            name: "液氦",
            type: "line",
            data: valid.flatMap((point) => (point.cryogen === "helium" ? [[point.timestamp, point.refillRate]] : [])),
            lineStyle: { color: CHART_COLORS.helium, width: 1.8 },
            itemStyle: { color: CHART_COLORS.helium },
            symbolSize: 6,
            showSymbol: true,
          },
          {
            name: "液氮",
            type: "line",
            data: valid.flatMap((point) => (point.cryogen === "nitrogen" ? [[point.timestamp, point.refillRate]] : [])),
            lineStyle: { color: CHART_COLORS.nitrogen, width: 1.8 },
            itemStyle: { color: CHART_COLORS.nitrogen },
            symbolSize: 5,
            showSymbol: false,
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 40, right: 10, top: 48, bottom: 30 } } }],
      }) as CryoChartOption,
    [valid],
  )
  if (!valid.length) return <ChartEmpty message="缺少有效的补充速度记录。" />
  return <EChart option={option} ariaLabel="补充速度变化趋势" className="h-[310px]" />
}

export function BeforeAfterDistributionChart({ before, after }: { before: HistogramBin[]; after: HistogramBin[] }) {
  const labels = before.length ? before.map((item) => item.label) : after.map((item) => item.label)
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "比较补充前与补充后液位所处百分比区间的记录数。" },
        color: [CHART_COLORS.warning, CHART_COLORS.nitrogen],
        grid: { ...chartGrid, top: 48, bottom: 38 },
        legend: { top: 0, left: 4, itemWidth: 14, itemHeight: 8, textStyle: chartAxisLabel },
        tooltip: { ...chartTooltip, trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: {
          type: "category",
          data: labels,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
        },
        yAxis: {
          type: "value",
          min: 0,
          minInterval: 1,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        series: [
          {
            name: "补充前",
            type: "bar",
            barMaxWidth: 30,
            data: before.map((item) => item.count),
            itemStyle: { color: CHART_COLORS.warning, borderRadius: [6, 6, 1, 1] },
            label: { show: true, position: "top", color: CHART_COLORS.muted, fontSize: 11, fontWeight: 500 },
          },
          {
            name: "补充后",
            type: "bar",
            barMaxWidth: 30,
            data: after.map((item) => item.count),
            itemStyle: { color: CHART_COLORS.nitrogen, borderRadius: [6, 6, 1, 1] },
            label: { show: true, position: "top", color: CHART_COLORS.muted, fontSize: 11, fontWeight: 500 },
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 34, right: 8, top: 48, bottom: 34 } } }],
      }) as CryoChartOption,
    [after, before, labels],
  )
  if (!before.some((item) => item.count) && !after.some((item) => item.count)) return <ChartEmpty />
  return <EChart option={option} ariaLabel="补充前后液位分布对比" className="h-[300px]" />
}

export function DurationAmountScatterChart({ data }: { data: RefillProcessPoint[] }) {
  const valid = data.filter((point) => point.durationMinutes !== null && point.refillAmount !== null)
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "补充耗时与补充量散点图，颜色区分液氦和液氮。" },
        color: [CHART_COLORS.helium, CHART_COLORS.nitrogen],
        grid: { ...chartGrid, top: 48, bottom: 44 },
        legend: { top: 0, left: 4, itemWidth: 8, itemHeight: 8, textStyle: chartAxisLabel },
        tooltip: {
          ...chartTooltip,
          formatter: (value: unknown) => {
            const param = tooltipParams(value)[0]
            const tuple = param?.value as [number, number, number, number, string, number | null] | undefined
            return tuple
              ? `${formatDate(new Date(tuple[2]))} · 行 ${tuple[3]}<br/>${tuple[4] || "未记录人员"}<br/>耗时 <b>${tuple[0].toFixed(1)} min</b><br/>补充量 <b>${tuple[1].toFixed(1)}%</b>${tuple[5] === null ? "" : `<br/>速度 <b>${tuple[5].toFixed(2)} %/min</b>`}`
              : ""
          },
        },
        xAxis: {
          type: "value",
          min: 0,
          name: "耗时 min",
          nameTextStyle: chartAxisLabel,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        yAxis: {
          type: "value",
          min: 0,
          name: "补充量 %",
          nameTextStyle: chartAxisLabel,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        series: [
          {
            name: "液氦",
            type: "scatter",
            symbolSize: 10,
            data: valid.flatMap((point) =>
              point.cryogen === "helium"
                ? [[point.durationMinutes, point.refillAmount, point.timestamp, point.rowIndex, point.operator, point.refillRate]]
                : [],
            ),
            itemStyle: { color: CHART_COLORS.helium, opacity: 0.78 },
          },
          {
            name: "液氮",
            type: "scatter",
            symbolSize: 8,
            data: valid.flatMap((point) =>
              point.cryogen === "nitrogen"
                ? [[point.durationMinutes, point.refillAmount, point.timestamp, point.rowIndex, point.operator, point.refillRate]]
                : [],
            ),
            itemStyle: { color: CHART_COLORS.nitrogen, opacity: 0.68 },
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 42, right: 10, top: 48, bottom: 44 } } }],
      }) as CryoChartOption,
    [valid],
  )
  if (!valid.length) return <ChartEmpty message="补充量与耗时的有效配对不足。" />
  return <EChart option={option} ariaLabel="补充耗时与补充量关系图" className="h-[300px]" />
}
