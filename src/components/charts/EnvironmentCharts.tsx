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
import type { EnvironmentPoint } from "@/types/cryogen"

const TEMPERATURE_COLOR = "#FF9500"

export function EnvironmentTrendChart({ data }: { data: EnvironmentPoint[] }) {
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "补充记录中的温度与相对湿度随日期变化趋势。" },
        color: [TEMPERATURE_COLOR, CHART_COLORS.nitrogen],
        grid: { ...chartGrid, top: 48, right: 52 },
        legend: { top: 0, left: 4, itemWidth: 18, itemHeight: 3, textStyle: chartAxisLabel },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "line", lineStyle: { color: "#AEAEB2" } },
          formatter: (value: unknown) => {
            const params = tooltipParams(value)
            const timestamp = numericTooltipValue(params[0]?.value, 0)
            const rows = params
              .map((param) => {
                const number = numericTooltipValue(param.value)
                const unit = param.seriesName === "温度" ? "℃" : "%"
                return number === null ? "" : `${tooltipMarker(param)}${param.seriesName}<span style="float:right;margin-left:20px;font-weight:600">${number.toFixed(1)}${unit}</span>`
              })
              .filter(Boolean)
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
        yAxis: [
          {
            type: "value",
            name: "温度 ℃",
            scale: true,
            nameTextStyle: chartAxisLabel,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: chartAxisLabel,
            splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
          },
          {
            type: "value",
            name: "湿度 %",
            min: 0,
            max: 100,
            nameTextStyle: chartAxisLabel,
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: chartAxisLabel,
            splitLine: { show: false },
          },
        ],
        series: [
          {
            name: "温度",
            type: "line",
            yAxisIndex: 0,
            data: data.flatMap((point) => (point.temperature === null ? [] : [[point.timestamp, point.temperature]])),
            lineStyle: { color: TEMPERATURE_COLOR, width: 1.8 },
            itemStyle: { color: TEMPERATURE_COLOR },
            showSymbol: false,
            connectNulls: true,
          },
          {
            name: "湿度",
            type: "line",
            yAxisIndex: 1,
            data: data.flatMap((point) => (point.humidity === null ? [] : [[point.timestamp, point.humidity]])),
            lineStyle: { color: CHART_COLORS.nitrogen, width: 1.8 },
            itemStyle: { color: CHART_COLORS.nitrogen },
            showSymbol: false,
            connectNulls: true,
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 38, right: 38, top: 48, bottom: 30 } } }],
      }) as CryoChartOption,
    [data],
  )
  if (!data.length) return <ChartEmpty message="缺少温度或湿度记录。" />
  return <EChart option={option} ariaLabel="温湿度变化趋势" className="h-[320px]" />
}

export function EnvironmentRateScatterChart({ data }: { data: EnvironmentPoint[] }) {
  const points = data.filter((point) => point.temperature !== null && point.refillRate !== null)
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "温度与补充速度散点图，用于观察两者是否存在关联。" },
        grid: { ...chartGrid, top: 20, right: 20, bottom: 42 },
        tooltip: {
          ...chartTooltip,
          formatter: (value: unknown) => {
            const param = tooltipParams(value)[0]
            const tuple = param?.value as [number, number, number, number | null] | undefined
            return tuple
              ? `${formatDate(new Date(tuple[2]))} · 行 ${tuple[3] ?? "-"}<br/>温度 <b>${tuple[0].toFixed(1)}℃</b><br/>补充速度 <b>${tuple[1].toFixed(2)} %/min</b>`
              : ""
          },
        },
        xAxis: {
          type: "value",
          name: "温度 ℃",
          scale: true,
          nameTextStyle: chartAxisLabel,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        yAxis: {
          type: "value",
          name: "补充速度 %/min",
          scale: true,
          nameTextStyle: chartAxisLabel,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        series: [
          {
            name: "补充记录",
            type: "scatter",
            symbolSize: 8,
            data: points.map((point) => [point.temperature, point.refillRate, point.timestamp, point.rowIndex]),
            itemStyle: { color: CHART_COLORS.nitrogen, opacity: 0.72 },
            emphasis: { scale: 1.5, itemStyle: { opacity: 1 } },
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 42, right: 12, top: 20, bottom: 42 } } }],
      }) as CryoChartOption,
    [points],
  )
  if (!points.length) return <ChartEmpty message="温度与补充速度的有效配对不足。" />
  return <EChart option={option} ariaLabel="温度与补充速度相关性散点图" className="h-[300px]" />
}
