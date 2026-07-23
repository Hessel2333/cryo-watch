import { useEffect, useRef } from "react"
import { BarChart, HeatmapChart, LineChart, PieChart, ScatterChart } from "echarts/charts"
import {
  AriaComponent,
  CalendarComponent,
  GraphicComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapComponent,
} from "echarts/components"
import { init, use as registerEChartsModules, type ECElementEvent, type EChartsCoreOption, type EChartsType } from "echarts/core"
import { SVGRenderer } from "echarts/renderers"
import { cn } from "@/lib/utils"

registerEChartsModules([
  LineChart,
  BarChart,
  ScatterChart,
  HeatmapChart,
  PieChart,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapComponent,
  AriaComponent,
  CalendarComponent,
  GraphicComponent,
  SVGRenderer,
])

export type CryoChartOption = EChartsCoreOption

interface EChartProps {
  option: CryoChartOption
  ariaLabel: string
  className?: string
  onClick?: (event: ECElementEvent) => void
}

export function EChart({ option, ariaLabel, className, onClick }: EChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<EChartsType | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const chart = init(container, undefined, { renderer: "svg" })
    chartRef.current = chart

    const resize = () => chart.resize()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize)
    observer?.observe(container)
    window.addEventListener("resize", resize)

    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", resize)
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    chartRef.current?.setOption(option, { lazyUpdate: true, notMerge: true })
  }, [option])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !onClick) return
    chart.on("click", onClick)
    return () => {
      chart.off("click", onClick)
    }
  }, [onClick])

  return (
    <div
      ref={containerRef}
      className={cn("w-full outline-none", className)}
      role="img"
      aria-label={ariaLabel}
      tabIndex={0}
    />
  )
}
