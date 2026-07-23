import { useMemo } from "react"
import { ChartEmpty } from "@/components/charts/ChartEmpty"
import { EChart, type CryoChartOption } from "@/components/charts/EChart"
import {
  CHART_COLORS,
  CYCLE_COLORS,
  chartAxisLabel,
  chartGrid,
  chartTooltip,
  numericTooltipValue,
  tooltipMarker,
  tooltipParams,
} from "@/components/charts/chartTheme"
import type { HeliumCycle } from "@/types/cryogen"

export function HeliumCycleOverlayChart({ cycles, mode = "level" }: { cycles: HeliumCycle[]; mode?: "level" | "loss" }) {
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: {
          enabled: true,
          description:
            mode === "level"
              ? "各液氦补充周期按补充后的天数对齐，用于比较液位下降趋势。"
              : "各液氦补充周期的累计下降百分比，用于比较损耗速度。",
        },
        color: CYCLE_COLORS,
        grid: { ...chartGrid, top: 58, bottom: 42 },
        legend: {
          type: "scroll",
          top: 0,
          left: 4,
          right: 4,
          itemWidth: 18,
          itemHeight: 3,
          pageIconColor: CHART_COLORS.neutral,
          pageTextStyle: chartAxisLabel,
          textStyle: chartAxisLabel,
        },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "line", lineStyle: { color: "#AEAEB2" } },
          formatter: (value: unknown) => {
            const params = tooltipParams(value)
            const day = numericTooltipValue(params[0]?.value, 0)
            const rows = params
              .map((param) => {
                const level = numericTooltipValue(param.value)
                return level === null
                  ? ""
                  : `${tooltipMarker(param)}${param.seriesName ?? "周期"}<span style="float:right;margin-left:20px;font-weight:600">${level.toFixed(1)}%</span>`
              })
              .filter(Boolean)
            return `<div style="margin-bottom:6px;color:#636366">第 ${day?.toFixed(1) ?? "—"} 天</div>${rows.join("<br/>")}`
          },
        },
        xAxis: {
          type: "value",
          min: 0,
          name: "距补氦后天数",
          nameLocation: "end",
          nameGap: 8,
          nameTextStyle: chartAxisLabel,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { show: false },
        },
        yAxis: {
          type: "value",
          min: 0,
          max: mode === "level" ? 105 : undefined,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { ...chartAxisLabel, formatter: "{value}%" },
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        series: cycles.map((cycle, index) => ({
          name: cycle.cycleId,
          type: "line",
          data: cycle.points.map((point) => [Math.round(point.day * 10) / 10, mode === "level" ? point.level : point.loss]),
          lineStyle: {
            color: CYCLE_COLORS[index % CYCLE_COLORS.length],
            width: cycle.status === "进行中" ? 2.6 : 1.8,
            type: cycle.status === "进行中" ? "dashed" : "solid",
          },
          itemStyle: { color: CYCLE_COLORS[index % CYCLE_COLORS.length] },
          symbol: "circle",
          symbolSize: cycle.status === "进行中" ? 6 : 4,
          showSymbol: true,
          connectNulls: true,
        })),
        media: [
          {
            query: { maxWidth: 560 },
            option: {
              grid: { left: 42, right: 10, top: 70, bottom: 42 },
              legend: { itemGap: 10, textStyle: { fontSize: 11, fontWeight: 500 } },
              xAxis: { axisLabel: { fontSize: 11, fontWeight: 500, hideOverlap: true } },
            },
          },
        ],
      }) as CryoChartOption,
    [cycles, mode],
  )

  if (!cycles.length) return <ChartEmpty message="至少需要一次可识别的液氦补充事件。" />
  return (
    <EChart
      option={option}
      ariaLabel={mode === "level" ? "液氦补充周期对齐图" : "液氦累计损失叠加图"}
      className="h-[310px]"
    />
  )
}
