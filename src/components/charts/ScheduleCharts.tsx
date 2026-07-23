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
import type { CalendarDayStat, HourlyStat, WeekHourCell, WeekdayStat } from "@/types/cryogen"

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
const CALENDAR_COLORS = [CHART_COLORS.helium, CHART_COLORS.neutral, CHART_COLORS.warning]

function categoryAxis(data: string[]) {
  return {
    type: "category" as const,
    data,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: chartAxisLabel,
  }
}

function countAxis() {
  return {
    type: "value" as const,
    min: 0,
    minInterval: 1,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: chartAxisLabel,
    splitLine: { lineStyle: { color: CHART_COLORS.grid, type: "dashed" as const } },
  }
}

export function WeekdayRefillChart({ data }: { data: WeekdayStat[] }) {
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "按周一到周日统计液体补充次数，区分液氦和液氮。" },
        color: [CHART_COLORS.helium, CHART_COLORS.nitrogen],
        grid: { ...chartGrid, top: 28 },
        legend: { top: 0, left: 4, itemWidth: 14, itemHeight: 3, textStyle: chartAxisLabel },
        tooltip: { ...chartTooltip, trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: categoryAxis(data.map((item) => item.label)),
        yAxis: countAxis(),
        series: [
          {
            name: "液氦",
            type: "bar",
            stack: "refills",
            barMaxWidth: 42,
            data: data.map((item) => item.heliumCount),
            itemStyle: { color: CHART_COLORS.helium, borderRadius: [4, 4, 0, 0] },
          },
          {
            name: "液氮",
            type: "bar",
            stack: "refills",
            barMaxWidth: 42,
            data: data.map((item) => item.nitrogenCount),
            itemStyle: { color: CHART_COLORS.nitrogen, borderRadius: [7, 7, 1, 1] },
            label: {
              show: true,
              position: "top",
              color: CHART_COLORS.muted,
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: { dataIndex: number }) => `${data[params.dataIndex]?.count || ""}`,
            },
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 34, right: 8, top: 32, bottom: 28 } } }],
      }) as CryoChartOption,
    [data],
  )
  if (!data.some((item) => item.count)) return <ChartEmpty />
  return <EChart option={option} ariaLabel="星期补充次数分析" className="h-[280px]" />
}

export function CalendarCategoryChart({ data }: { data: CalendarDayStat[] }) {
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "按工作日、普通周末和中国法定节假日统计补充次数。" },
        grid: { ...chartGrid, top: 20 },
        tooltip: { ...chartTooltip, trigger: "axis", axisPointer: { type: "shadow" } },
        xAxis: categoryAxis(data.map((item) => item.type)),
        yAxis: countAxis(),
        series: [
          {
            name: "补充次数",
            type: "bar",
            barMaxWidth: 54,
            data: data.map((item, index) => ({
              value: item.count,
              itemStyle: { color: CALENDAR_COLORS[index], borderRadius: [8, 8, 2, 2] },
            })),
            label: { show: true, position: "top", color: CHART_COLORS.muted, fontSize: 11, fontWeight: 500 },
          },
        ],
        media: [{ query: { maxWidth: 560 }, option: { grid: { left: 34, right: 8, top: 20, bottom: 28 } } }],
      }) as CryoChartOption,
    [data],
  )
  if (!data.some((item) => item.count)) return <ChartEmpty />
  return <EChart option={option} ariaLabel="工作日周末节假日分析" className="h-[280px]" />
}

export function HourlyRefillChart({ data }: { data: HourlyStat[] }) {
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "按开始时间所在小时统计补充次数。" },
        grid: { ...chartGrid, top: 20, right: 12 },
        tooltip: {
          ...chartTooltip,
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (value: unknown) => {
            const param = tooltipParams(value)[0]
            const count = numericTooltipValue(param?.value, 1) ?? numericTooltipValue(param?.value, 0) ?? 0
            return `${tooltipMarker(param)}${String(param?.axisValue ?? "时段")}<span style="float:right;margin-left:20px;font-weight:600">${count} 次</span>`
          },
        },
        xAxis: {
          ...categoryAxis(data.map((item) => String(item.hour).padStart(2, "0"))),
          axisLabel: { ...chartAxisLabel, interval: 1, formatter: (value: string) => `${value}时` },
        },
        yAxis: countAxis(),
        series: [
          {
            name: "补充次数",
            type: "bar",
            barMaxWidth: 24,
            data: data.map((item) => item.count),
            itemStyle: { color: CHART_COLORS.nitrogen, borderRadius: [5, 5, 1, 1] },
            label: {
              show: true,
              position: "top",
              color: CHART_COLORS.muted,
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: { value?: unknown }) => `${numericTooltipValue(params.value, 0) || ""}`,
            },
          },
        ],
        media: [
          {
            query: { maxWidth: 560 },
            option: {
              grid: { left: 34, right: 8, top: 20, bottom: 28 },
              xAxis: { axisLabel: { interval: 3, fontSize: 11, fontWeight: 500 } },
            },
          },
        ],
      }) as CryoChartOption,
    [data],
  )
  if (!data.some((item) => item.count)) return <ChartEmpty message="缺少可识别的开始时间。" />
  return <EChart option={option} ariaLabel="补充开始时间小时分布" className="h-[280px]" />
}

export function WeekHourHeatmapChart({ data }: { data: WeekHourCell[] }) {
  const max = Math.max(...data.map((item) => item.count), 1)
  const option = useMemo(
    () =>
      ({
        animation: false,
        aria: { enabled: true, description: "星期与开始小时组合的补充次数热力图，颜色越深表示次数越多。" },
        grid: { left: 48, right: 18, top: 18, bottom: 56 },
        tooltip: {
          ...chartTooltip,
          formatter: (value: unknown) => {
            const param = tooltipParams(value)[0]
            const tuple = param?.value as number[] | undefined
            return tuple ? `${WEEKDAYS[tuple[1]]} ${String(tuple[0]).padStart(2, "0")}:00<br/><b>${tuple[2]} 次</b>` : ""
          },
        },
        xAxis: {
          ...categoryAxis(Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"))),
          splitArea: { show: true, areaStyle: { color: ["#FFFFFF", "#F8FAFF"] } },
          axisLabel: { ...chartAxisLabel, interval: 1 },
        },
        yAxis: {
          ...categoryAxis(WEEKDAYS),
          splitArea: { show: true, areaStyle: { color: ["#FFFFFF", "#F8FAFF"] } },
        },
        visualMap: {
          min: 0,
          max,
          calculable: false,
          orient: "horizontal",
          left: "center",
          bottom: 0,
          itemWidth: 8,
          itemHeight: 112,
          text: ["多", "少"],
          textGap: 10,
          textStyle: { ...chartAxisLabel, fontSize: 12, fontWeight: 500 },
          inRange: { color: ["#F5F7FF", "#C9C7F4", CHART_COLORS.nitrogen] },
        },
        series: [
          {
            name: "补充次数",
            type: "heatmap",
            data: data.map((item) => [item.hour, item.weekday, item.count]),
            label: {
              show: true,
              color: CHART_COLORS.text,
              fontSize: 11,
              fontWeight: 500,
              formatter: (params: { value?: unknown }) => {
                const tuple = params.value as number[] | undefined
                return tuple?.[2] ? `${tuple[2]}` : ""
              },
            },
            itemStyle: { borderColor: "#FFFFFF", borderWidth: 2, borderRadius: 3 },
            emphasis: { itemStyle: { shadowBlur: 8, shadowColor: "rgba(35,45,65,.12)" } },
          },
        ],
        media: [
          {
            query: { maxWidth: 560 },
            option: {
              grid: { left: 42, right: 8, top: 18, bottom: 54 },
              xAxis: { axisLabel: { interval: 3, fontSize: 11, fontWeight: 500 } },
              series: [{ label: { show: false } }],
            },
          },
        ],
      }) as CryoChartOption,
    [data, max],
  )
  if (!data.some((item) => item.count)) return <ChartEmpty message="缺少可识别的开始时间。" />
  return <EChart option={option} ariaLabel="星期与补充开始时间热力图" className="h-[330px]" />
}
