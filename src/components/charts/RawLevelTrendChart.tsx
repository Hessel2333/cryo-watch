import { useMemo } from "react"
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
import type { LevelPoint } from "@/types/cryogen"
import { ChartEmpty } from "@/components/charts/ChartEmpty"

const LOW_ATTENTION_PERCENT = 50

export function RawLevelTrendChart({ helium, nitrogen }: { helium: LevelPoint[]; nitrogen: LevelPoint[] }) {
  const option = useMemo(
    () => {
      const series = [
        ...(helium.length
          ? [
              {
                name: "液氦",
                type: "line",
                data: helium.map((point) => [point.timestamp, point.value]),
                lineStyle: { color: CHART_COLORS.helium, width: 2 },
                itemStyle: { color: CHART_COLORS.helium },
                showSymbol: false,
                symbol: "circle",
                symbolSize: 7,
                connectNulls: true,
              },
            ]
          : []),
        ...(nitrogen.length
          ? [
              {
                name: "液氮",
                type: "line",
                data: nitrogen.map((point) => [point.timestamp, point.value]),
                lineStyle: { color: CHART_COLORS.nitrogen, width: 2 },
                itemStyle: { color: CHART_COLORS.nitrogen },
                showSymbol: false,
                symbol: "circle",
                symbolSize: 7,
                connectNulls: true,
              },
            ]
          : []),
      ] as Array<Record<string, unknown>>

      if (series[0]) {
        series[0].markLine = {
          silent: true,
          symbol: "none",
          label: { formatter: "关注 50%", color: CHART_COLORS.warning, position: "insideEndTop", fontSize: 11, fontWeight: 500 },
          lineStyle: { color: CHART_COLORS.warning, type: "dashed", width: 1 },
          data: [{ yAxis: LOW_ATTENTION_PERCENT }],
        }
      }

      return {
        animation: false,
        aria: {
          enabled: true,
          description: "液氦与液氮液位随日期变化的趋势图，黄色虚线表示百分之五十关注线。",
        },
        color: [CHART_COLORS.helium, CHART_COLORS.nitrogen],
        grid: chartGrid,
        legend: {
          top: 0,
          left: 4,
          itemWidth: 18,
          itemHeight: 3,
          textStyle: chartAxisLabel,
          data: series.map((item) => item.name),
        },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "line", lineStyle: { color: "#AEAEB2", width: 1 } },
          formatter: (value: unknown) => {
            const params = tooltipParams(value)
            const timestamp = numericTooltipValue(params[0]?.value, 0)
            const title = timestamp === null ? "" : formatDate(new Date(timestamp))
            const rows = params
              .map((param) => {
                const level = numericTooltipValue(param.value)
                return level === null
                  ? ""
                  : `${tooltipMarker(param)}${param.seriesName ?? "液位"}<span style="float:right;margin-left:20px;font-weight:600">${level.toFixed(1)}%</span>`
              })
              .filter(Boolean)
            return `<div style="margin-bottom:6px;color:#636366">${title}</div>${rows.join("<br/>")}`
          },
        },
        xAxis: {
          type: "time",
          boundaryGap: false,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            ...chartAxisLabel,
            formatter: (value: number) => formatDate(new Date(value)).slice(5),
          },
          splitLine: { show: false },
        },
        yAxis: {
          type: "value",
          min: 0,
          max: 120,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { ...chartAxisLabel, formatter: "{value}%" },
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        series,
        media: [
          {
            query: { maxWidth: 560 },
            option: {
              grid: { left: 42, right: 10, top: 46, bottom: 30 },
              xAxis: { axisLabel: { fontSize: 11, fontWeight: 500, hideOverlap: true } },
            },
          },
        ],
      } as CryoChartOption
    },
    [helium, nitrogen],
  )
  if (!helium.length && !nitrogen.length) return <ChartEmpty />

  return <EChart option={option} ariaLabel="液氦与液氮原始液位趋势图" className="h-[320px]" />
}
