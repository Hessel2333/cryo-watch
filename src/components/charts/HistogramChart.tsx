import { useMemo } from "react"
import { ChartEmpty } from "@/components/charts/ChartEmpty"
import { EChart, type CryoChartOption } from "@/components/charts/EChart"
import { CHART_COLORS, chartAxisLabel, chartGrid, chartTooltip } from "@/components/charts/chartTheme"
import type { HistogramBin } from "@/types/cryogen"

export function HistogramChart({
  data,
  color,
  ariaLabel,
  unit,
}: {
  data: HistogramBin[]
  color: string
  ariaLabel: string
  unit: string
}) {
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: `${ariaLabel}，柱高表示落入该区间的记录数。` },
        grid: { ...chartGrid, top: 20, right: 12, bottom: 40 },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (params: Array<{ axisValue: string; marker: string; value: number }>) => {
            const param = params[0]
            return param ? `${param.marker}${param.axisValue}${unit}<span style="float:right;margin-left:20px;font-weight:600">${param.value} 条</span>` : ""
          },
        },
        xAxis: {
          type: "category",
          data: data.map((item) => item.label),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { ...chartAxisLabel, rotate: data.length > 8 ? 35 : 0 },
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
            name: "记录数",
            type: "bar",
            barMaxWidth: 42,
            data: data.map((item) => item.count),
            itemStyle: { color, borderRadius: [7, 7, 2, 2] },
            label: {
              show: true,
              position: "top",
              color: CHART_COLORS.muted,
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: { value: number }) => (params.value ? String(params.value) : ""),
            },
          },
        ],
        media: [
          {
            query: { maxWidth: 560 },
            option: {
              grid: { left: 34, right: 8, top: 20, bottom: 38 },
              xAxis: { axisLabel: { fontSize: 11, fontWeight: 500, rotate: data.length > 6 ? 40 : 0 } },
            },
          },
        ],
      }) as CryoChartOption,
    [ariaLabel, color, data, unit],
  )
  if (!data.some((item) => item.count)) return <ChartEmpty />
  return <EChart option={option} ariaLabel={ariaLabel} className="h-[270px]" />
}
