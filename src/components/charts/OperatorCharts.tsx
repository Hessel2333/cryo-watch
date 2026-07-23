import { useCallback, useMemo } from "react"
import type { ECElementEvent } from "echarts/core"
import { useNavigate } from "react-router-dom"
import { ChartEmpty } from "@/components/charts/ChartEmpty"
import { EChart, type CryoChartOption } from "@/components/charts/EChart"
import { CHART_COLORS, chartAxisLabel, chartGrid, chartTooltip } from "@/components/charts/chartTheme"
import type { OperatorStat } from "@/types/cryogen"

function operatorFromChartEvent(event: ECElementEvent): string | null {
  if (event.componentType !== "series" && event.componentType !== "yAxis") return null
  const candidate = event.name || (typeof event.value === "string" ? event.value : "")
  return candidate.trim() || null
}

export function OperatorParticipationChart({ data }: { data: OperatorStat[] }) {
  const navigate = useNavigate()
  const displayed = data.slice(0, 12)
  const openOperator = useCallback((event: ECElementEvent) => {
    const name = operatorFromChartEvent(event)
    if (name && displayed.some((item) => item.name === name)) navigate(`/people/${encodeURIComponent(name)}`)
  }, [displayed, navigate])
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "按操作人员参与次数排名，协作记录会计入每位参与人员。点击柱形或姓名可查看人员详情。" },
        color: [CHART_COLORS.helium, CHART_COLORS.nitrogen],
        grid: { ...chartGrid, top: 28, left: 72, right: 34, bottom: 24 },
        legend: { top: 0, left: 4, itemWidth: 14, itemHeight: 3, textStyle: chartAxisLabel },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (params: Array<{ dataIndex: number; marker: string; seriesName: string; value: number }>) => {
            const item = displayed[params[0]?.dataIndex]
            if (!item) return ""
            return `<div style="margin-bottom:6px;font-weight:600">${item.name}</div>${params.map((param) => `${param.marker}${param.seriesName}<span style="float:right;margin-left:20px">${param.value} 次</span>`).join("<br/>")}<div style="margin-top:7px;color:#636366">参与合计 ${item.participationCount} 次</div>`
          },
        },
        xAxis: {
          type: "value",
          min: 0,
          minInterval: 1,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: chartAxisLabel,
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        yAxis: {
          type: "category",
          inverse: true,
          triggerEvent: true,
          data: displayed.map((item) => item.name),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { ...chartAxisLabel, color: CHART_COLORS.helium, fontWeight: 500, width: 62, overflow: "truncate" },
        },
        series: [
          {
            name: "液氦",
            type: "bar",
            cursor: "pointer",
            stack: "participation",
            barMaxWidth: 22,
            data: displayed.map((item) => item.heliumCount),
            itemStyle: { color: CHART_COLORS.helium, borderRadius: [5, 0, 0, 5] },
            emphasis: { itemStyle: { shadowBlur: 9, shadowColor: "rgba(0,122,255,.22)" } },
          },
          {
            name: "液氮",
            type: "bar",
            cursor: "pointer",
            stack: "participation",
            barMaxWidth: 22,
            data: displayed.map((item) => item.nitrogenCount),
            itemStyle: { color: CHART_COLORS.nitrogen, borderRadius: [0, 6, 6, 0] },
            emphasis: { itemStyle: { shadowBlur: 9, shadowColor: "rgba(88,86,214,.22)" } },
            label: {
              show: true,
              position: "right",
              color: CHART_COLORS.muted,
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: { dataIndex: number }) => `${displayed[params.dataIndex]?.participationCount ?? ""}`,
            },
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 62, right: 28, top: 30, bottom: 20 } } }],
      }) as CryoChartOption,
    [displayed],
  )
  if (!displayed.length) return <ChartEmpty message="没有可识别的操作人员字段。" />
  return <EChart option={option} ariaLabel="操作人员参与次数排名，点击柱形或姓名查看详情" className="h-[350px]" onClick={openOperator} />
}

export function OperatorRateChart({ data }: { data: OperatorStat[] }) {
  const navigate = useNavigate()
  const displayed = [...data]
    .filter((item) => item.averageRefillRate !== null)
    .sort((a, b) => b.averageRefillRate! - a.averageRefillRate!)
    .slice(0, 12)
  const openOperator = useCallback((event: ECElementEvent) => {
    const name = operatorFromChartEvent(event)
    if (name && displayed.some((item) => item.name === name)) navigate(`/people/${encodeURIComponent(name)}`)
  }, [displayed, navigate])
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "按操作人员比较有效记录的平均补充速度。点击柱形或姓名可查看人员详情。" },
        grid: { ...chartGrid, top: 20, left: 72, right: 54, bottom: 24 },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "shadow" },
          valueFormatter: (value: number) => `${Number(value).toFixed(2)} %/min`,
        },
        xAxis: {
          type: "value",
          min: 0,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { ...chartAxisLabel, formatter: "{value}" },
          splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" } },
        },
        yAxis: {
          type: "category",
          inverse: true,
          triggerEvent: true,
          data: displayed.map((item) => item.name),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { ...chartAxisLabel, color: CHART_COLORS.helium, fontWeight: 500, width: 62, overflow: "truncate" },
        },
        series: [
          {
            name: "平均补充速度",
            type: "bar",
            cursor: "pointer",
            barMaxWidth: 22,
            data: displayed.map((item) => item.averageRefillRate),
            itemStyle: { color: CHART_COLORS.nitrogen, borderRadius: [2, 7, 7, 2] },
            emphasis: { itemStyle: { shadowBlur: 9, shadowColor: "rgba(88,86,214,.22)" } },
            label: {
              show: true,
              position: "right",
              color: CHART_COLORS.muted,
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: { value: number }) => Number(params.value).toFixed(2),
            },
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 62, right: 46, top: 20, bottom: 20 } } }],
      }) as CryoChartOption,
    [displayed],
  )
  if (!displayed.length) return <ChartEmpty message="缺少有效的补充速度记录。" />
  return <EChart option={option} ariaLabel="操作人员平均补充速度排名，点击柱形或姓名查看详情" className="h-[350px]" onClick={openOperator} />
}
