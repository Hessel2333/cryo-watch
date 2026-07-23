import { useEffect, useMemo } from "react"
import { Activity, ArrowLeft, CalendarDays, Clock3, Droplets, Gauge } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { useAnalysis } from "@/app/AnalysisProvider"
import { OperatorCryogenMixChart, OperatorFrequencyCalendar, OperatorHourlyChart, OperatorPerformanceTrendChart, OperatorWeekdayChart } from "@/components/charts/OperatorDetailCharts"
import { MetricCard } from "@/components/MetricCard"
import { PageHeader } from "@/components/PageHeader"
import { Panel } from "@/components/Panel"
import { Button } from "@/components/ui/button"
import { formatDate, formatNumber } from "@/lib/dateUtils"
import { buildOperatorDetailAnalysis } from "@/lib/operatorAnalysis"

export function OperatorDetail() {
  const { analysis } = useAnalysis()
  const { name: routeName = "" } = useParams()
  const name = routeName.trim()
  const data = useMemo(() => buildOperatorDetailAnalysis(analysis?.records ?? [], name), [analysis?.records, name])
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" })
  }, [name])
  if (!analysis) return null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader title={name ? `${name}的操作分析` : "人员操作分析"} description="从操作频率、时段分布、液体类型和操作表现多个维度了解人员参与情况。" />
        <Button variant="outline" asChild>
          <Link to="/dimensions"><ArrowLeft data-icon="inline-start" />返回多维分析</Link>
        </Button>
      </div>

      {!data.participationCount ? (
        <Panel title="暂无人员数据"><div className="py-16 text-center text-sm text-muted-foreground">未找到该人员的操作记录</div></Panel>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="参与记录" value={String(data.participationCount)} detail="协作记录计入每位参与人员" icon={Activity} tone="helium" />
            <MetricCard label="活跃天数" value={String(data.activeDays)} detail="至少参与过一次操作的日期" icon={CalendarDays} />
            <MetricCard label="平均耗时" value={data.averageDuration === null ? "-" : `${formatNumber(data.averageDuration, 1)} min`} detail="仅统计有效非负数据" icon={Clock3} tone="nitrogen" />
            <MetricCard label="平均补充速度" value={data.averageRate === null ? "-" : `${formatNumber(data.averageRate, 2)}%/min`} detail="仅统计有效非负数据" icon={Gauge} tone="warning" />
            <MetricCard label="最近参与" value={formatDate(data.latestTimestamp === null ? null : new Date(data.latestTimestamp))} detail={`液氦 ${data.heliumCount} · 液氮 ${data.nitrogenCount}`} icon={Droplets} />
          </div>

          <Panel title="年度操作频率" description="每个方格代表一天，颜色越深表示参与次数越多；协作记录分别计入每位人员。">
            <OperatorFrequencyCalendar data={data} />
          </Panel>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="星期分布" description="按星期统计该人员参与操作的次数。"><OperatorWeekdayChart data={data} /></Panel>
            <Panel title="开始时段分布" description="按记录中的开始时间归入 0–23 时。"><OperatorHourlyChart data={data} /></Panel>
            <Panel title="液体类型构成" description="对比该人员参与的液氦与液氮记录数。"><OperatorCryogenMixChart data={data} /></Panel>
            <Panel title="操作表现趋势" description="同时观察有效记录的操作耗时与补充速度变化。"><OperatorPerformanceTrendChart data={data} /></Panel>
          </div>
        </>
      )}
    </div>
  )
}
