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
import type { NitrogenCycle } from "@/types/cryogen"

export function NitrogenDistributionChart({ cycles }: { cycles: NitrogenCycle[] }) {
  const data = useMemo(() => {
    const bins = [
      { range: "<30", min: -Infinity, max: 30, count: 0 },
      { range: "30-49", min: 30, max: 50, count: 0 },
      { range: "50-69", min: 50, max: 70, count: 0 },
      { range: "70-89", min: 70, max: 90, count: 0 },
      { range: "≥90", min: 90, max: Infinity, count: 0 },
    ]
    cycles.forEach((cycle) => {
      const bin = bins.find((item) => cycle.beforeRefillLevel >= item.min && cycle.beforeRefillLevel < item.max)
      if (bin) bin.count += 1
    })
    return bins
  }, [cycles])
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: {
          enabled: true,
          description: "液氮补充前液位分布，低于百分之三十的记录使用红色强调。",
        },
        grid: { ...chartGrid, top: 28 },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(20, 155, 153, .06)" } },
          formatter: (value: unknown) => {
            const param = tooltipParams(value)[0]
            const count = numericTooltipValue(param?.value)
            const label = Array.isArray(param?.value) ? param.value[0] : ""
            return `${tooltipMarker(param)}补充前 ${label}%<span style="float:right;margin-left:20px;font-weight:600">${count ?? 0} 次</span>`
          },
        },
        xAxis: {
          type: "category",
          data: data.map((item) => item.range),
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
            name: "记录数",
            type: "bar",
            barMaxWidth: 52,
            data: data.map((item, index) => ({
              value: [item.range, item.count],
              itemStyle: {
                color: index === 0 ? CHART_COLORS.alert : index === 1 ? CHART_COLORS.warning : CHART_COLORS.nitrogen,
                borderRadius: [8, 8, 2, 2],
              },
            })),
            label: {
              show: true,
              position: "top",
              color: CHART_COLORS.muted,
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: { value?: unknown }) => `${numericTooltipValue(params.value) ?? 0}`,
            },
          },
        ],
        media: [
          {
            query: { maxWidth: 560 },
            option: { grid: { left: 38, right: 10, top: 28, bottom: 28 } },
          },
        ],
      }) as CryoChartOption,
    [data],
  )
  if (!cycles.length) return <ChartEmpty />
  return <EChart option={option} ariaLabel="液氮补充前液位分布图" className="h-[260px]" />
}
