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
import type { ControlChartData } from "@/types/cryogen"

export function ConsumptionRateChart({ data, tone }: { data: ControlChartData; tone: "helium" | "nitrogen" }) {
  const option = useMemo(() => {
    const stroke = tone === "helium" ? CHART_COLORS.helium : CHART_COLORS.nitrogen
    const markLineData = [
      ...(data.mean === null
        ? []
        : [
            {
              name: "历史均值",
              yAxis: data.mean,
              label: { formatter: "均值", color: CHART_COLORS.neutral },
              lineStyle: { color: CHART_COLORS.neutral, type: "dashed", width: 1 },
            },
          ]),
      ...(data.warningLimit === null
        ? []
        : [
            {
              name: "预警线",
              yAxis: data.warningLimit,
              label: { formatter: "预警线", color: CHART_COLORS.alert },
              lineStyle: { color: CHART_COLORS.alert, type: "dashed", width: 1 },
            },
          ]),
    ]

    return {
      animation: false,
      aria: {
        enabled: true,
        description: `${tone === "helium" ? "液氦" : "液氮"}相邻有效记录计算出的周下降控制图，红色点表示需要复核。`,
      },
      grid: { ...chartGrid, top: 28 },
      tooltip: {
        ...chartTooltip,
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: "#AEAEB2" } },
        formatter: (value: unknown) => {
          const param = tooltipParams(value)[0]
          const timestamp = numericTooltipValue(param?.value, 0)
          const weeklyLoss = numericTooltipValue(param?.value)
          const pointData = param?.data as { needsReview?: boolean } | undefined
          if (timestamp === null || weeklyLoss === null) return ""
          return `<div style="margin-bottom:6px;color:#636366">${formatDate(new Date(timestamp))}</div>${tooltipMarker(param)}周下降<span style="float:right;margin-left:20px;font-weight:600">${weeklyLoss.toFixed(2)}%/周</span>${pointData?.needsReview ? `<div style="margin-top:7px;color:${CHART_COLORS.alert}">需要复核</div>` : ""}`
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
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { ...chartAxisLabel, formatter: "{value}%" },
        splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
      },
      graphic:
        data.mean === null || data.warningLimit === null
          ? [
              {
                type: "text",
                right: 10,
                top: 2,
                style: { text: "样本不足，无法计算控制线", fill: CHART_COLORS.muted, fontSize: 11, fontWeight: 500 },
              },
            ]
          : [],
      series: [
        {
          name: "周下降",
          type: "line",
          data: data.points.map((point) => ({
            value: [point.date.getTime(), point.weeklyLoss],
            needsReview: point.needsReview,
            symbolSize: point.needsReview ? 9 : 6,
            itemStyle: {
              color: point.needsReview ? CHART_COLORS.alert : stroke,
              borderColor: "#FFFFFF",
              borderWidth: 1.5,
            },
          })),
          lineStyle: { color: stroke, width: 2 },
          itemStyle: { color: stroke },
          symbol: "circle",
          showSymbol: true,
          markLine: {
            silent: true,
            symbol: "none",
            label: { position: "insideEndTop", fontSize: 11, fontWeight: 500 },
            data: markLineData,
          },
        },
      ],
      media: [
        {
          query: { maxWidth: 560 },
          option: {
            grid: { left: 42, right: 10, top: 30, bottom: 30 },
            xAxis: { axisLabel: { fontSize: 11, fontWeight: 500, hideOverlap: true } },
          },
        },
      ],
    } as CryoChartOption
  }, [data, tone])

  if (!data.points.length) return <ChartEmpty message="没有可用于计算消耗率的连续下降段。" />
  return (
    <EChart
      option={option}
      ariaLabel={`${tone === "helium" ? "液氦" : "液氮"}周消耗率控制图`}
      className="h-[270px]"
    />
  )
}
