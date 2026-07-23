import { useMemo } from "react"
import { ChartEmpty } from "@/components/charts/ChartEmpty"
import { EChart, type CryoChartOption } from "@/components/charts/EChart"
import { CHART_COLORS, chartAxisLabel, chartGrid, chartTooltip } from "@/components/charts/chartTheme"
import type { OperatorDetailAnalysis } from "@/lib/operatorAnalysis"

const labelStyle = { color: CHART_COLORS.text, fontSize: 11, fontWeight: 500 }

export function OperatorFrequencyCalendar({ data }: { data: OperatorDetailAnalysis }) {
  const years = useMemo(() => [...new Set(data.frequency.map((item) => item.date.slice(0, 4)))].sort(), [data.frequency])
  const max = Math.max(1, ...data.frequency.map((item) => item.count))
  const option = useMemo<CryoChartOption>(() => ({
    animationDuration: 500,
    animationEasing: "cubicOut",
    tooltip: {
      ...chartTooltip,
      formatter: (param: { value?: [string, number] }) => param.value ? `${param.value[0]}<br/>参与 ${param.value[1]} 次` : "",
    },
    visualMap: { show: false, min: 0, max, inRange: { color: ["#EEF5FF", "#B8D6FF", "#5C9FFF", "#007AFF"] } },
    calendar: years.map((year, index) => ({
      top: 28 + index * 142,
      left: 54,
      right: 20,
      range: year,
      cellSize: [15, 15],
      splitLine: { show: false },
      itemStyle: { color: "#F2F5FA", borderColor: "#FFFFFF", borderWidth: 2, borderRadius: 3 },
      yearLabel: { show: true, position: "left", margin: 40, color: CHART_COLORS.text, fontSize: 13, fontWeight: 600 },
      monthLabel: { color: CHART_COLORS.muted, fontSize: 11, fontWeight: 500, margin: 7 },
      dayLabel: { firstDay: 1, nameMap: ["日", "一", "二", "三", "四", "五", "六"], color: CHART_COLORS.muted, fontSize: 11, fontWeight: 500, margin: 7 },
    })),
    series: years.map((year, index) => ({
      type: "heatmap",
      coordinateSystem: "calendar",
      calendarIndex: index,
      data: data.frequency.filter((item) => item.date.startsWith(year)).map((item) => [item.date, item.count]),
      emphasis: { itemStyle: { shadowBlur: 8, shadowColor: "rgba(0,122,255,.24)" } },
    })),
    aria: { enabled: true, description: `${data.name}按日期统计的操作频率热力图。` },
  }), [data.frequency, data.name, max, years])

  if (!years.length) return <ChartEmpty message="暂无可绘制的操作日期。" />

  const height = Math.max(205, years.length * 142 + 22)
  return (
    <div className="overflow-x-auto pb-1">
      <div className="min-w-[760px]" style={{ height }}>
        <EChart option={option} ariaLabel={`${data.name}年度操作频率热力图`} className="h-full" />
      </div>
    </div>
  )
}

export function OperatorWeekdayChart({ data }: { data: OperatorDetailAnalysis }) {
  const option = useMemo<CryoChartOption>(() => ({
    tooltip: { ...chartTooltip, trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { ...chartGrid, top: 26 },
    xAxis: { type: "category", data: data.weekdayCounts.map((item) => item.label), axisLabel: chartAxisLabel, axisLine: { lineStyle: { color: CHART_COLORS.grid } }, axisTick: { show: false } },
    yAxis: { type: "value", minInterval: 1, axisLabel: chartAxisLabel, splitLine: { lineStyle: { color: "#E8EBF0" } } },
    series: [{ type: "bar", data: data.weekdayCounts.map((item) => item.count), barMaxWidth: 28, itemStyle: { color: CHART_COLORS.helium, borderRadius: [7, 7, 3, 3] }, label: { ...labelStyle, show: true, position: "top", formatter: ({ value }: { value: number }) => value || "" } }],
    aria: { enabled: true, description: `${data.name}在一周各日的参与次数。` },
  }), [data])
  return <EChart option={option} ariaLabel={`${data.name}星期分布`} className="h-[300px]" />
}

export function OperatorHourlyChart({ data }: { data: OperatorDetailAnalysis }) {
  const hasData = data.hourlyCounts.some((item) => item.count > 0)
  const option = useMemo<CryoChartOption>(() => ({
    tooltip: { ...chartTooltip, trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { ...chartGrid, top: 26 },
    xAxis: { type: "category", data: data.hourlyCounts.map((item) => item.label), axisLabel: { ...chartAxisLabel, interval: 2 }, axisLine: { lineStyle: { color: CHART_COLORS.grid } }, axisTick: { show: false } },
    yAxis: { type: "value", minInterval: 1, axisLabel: chartAxisLabel, splitLine: { lineStyle: { color: "#E8EBF0" } } },
    series: [{ type: "bar", data: data.hourlyCounts.map((item) => item.count), barMaxWidth: 18, itemStyle: { color: CHART_COLORS.nitrogen, borderRadius: [6, 6, 2, 2] } }],
    aria: { enabled: true, description: `${data.name}按开始小时统计的参与次数。` },
  }), [data])
  if (!hasData) return <ChartEmpty message="记录中没有可用的开始时间。" />
  return <EChart option={option} ariaLabel={`${data.name}开始时段分布`} className="h-[300px]" />
}

export function OperatorCryogenMixChart({ data }: { data: OperatorDetailAnalysis }) {
  const option = useMemo<CryoChartOption>(() => ({
    tooltip: { ...chartTooltip, trigger: "item", formatter: "{b}<br/>{c} 次（{d}%）" },
    series: [{ type: "pie", radius: ["54%", "76%"], center: ["50%", "48%"], avoidLabelOverlap: true, padAngle: 2, itemStyle: { borderRadius: 7, borderColor: "#fff", borderWidth: 2 }, label: { show: true, color: CHART_COLORS.text, fontSize: 12, fontWeight: 500, formatter: "{b}  {c}" }, labelLine: { length: 12, length2: 8, lineStyle: { color: CHART_COLORS.grid } }, data: [{ name: "液氦", value: data.heliumCount, itemStyle: { color: CHART_COLORS.helium } }, { name: "液氮", value: data.nitrogenCount, itemStyle: { color: CHART_COLORS.nitrogen } }] }],
    aria: { enabled: true, description: `${data.name}参与的液氦和液氮记录构成。` },
  }), [data.heliumCount, data.name, data.nitrogenCount])
  return <EChart option={option} ariaLabel={`${data.name}液体类型构成`} className="h-[300px]" />
}

export function OperatorPerformanceTrendChart({ data }: { data: OperatorDetailAnalysis }) {
  const hasData = data.trend.some((item) => item.duration !== null || item.rate !== null)
  const option = useMemo<CryoChartOption>(() => ({
    color: [CHART_COLORS.helium, CHART_COLORS.warning],
    tooltip: { ...chartTooltip, trigger: "axis" },
    legend: { top: 0, left: 0, textStyle: chartAxisLabel, itemWidth: 14, itemHeight: 8 },
    grid: { ...chartGrid, top: 44, right: 56 },
    xAxis: { type: "time", axisLabel: chartAxisLabel, axisLine: { lineStyle: { color: CHART_COLORS.grid } }, splitLine: { show: false } },
    yAxis: [
      { type: "value", name: "分钟", nameTextStyle: chartAxisLabel, axisLabel: chartAxisLabel, splitLine: { lineStyle: { color: "#E8EBF0" } } },
      { type: "value", name: "%/min", nameTextStyle: chartAxisLabel, axisLabel: chartAxisLabel, splitLine: { show: false } },
    ],
    series: [
      { name: "耗时", type: "line", smooth: 0.28, symbolSize: 6, connectNulls: false, data: data.trend.map((item) => [item.timestamp, item.duration]) },
      { name: "补充速度", type: "line", yAxisIndex: 1, smooth: 0.28, symbolSize: 6, connectNulls: false, data: data.trend.map((item) => [item.timestamp, item.rate]) },
    ],
    aria: { enabled: true, description: `${data.name}的补充耗时和速度趋势。` },
  }), [data])
  if (!hasData) return <ChartEmpty message="没有可用于趋势分析的耗时或补充速度。" />
  return <EChart option={option} ariaLabel={`${data.name}操作表现趋势`} className="h-[300px]" />
}
