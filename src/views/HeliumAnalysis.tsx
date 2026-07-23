import { Activity, CalendarClock, CircleGauge, Gauge, Sigma } from "lucide-react"
import { useAnalysis } from "@/app/AnalysisProvider"
import { ConsumptionRateChart } from "@/components/charts/ConsumptionRateChart"
import { HeliumCycleOverlayChart } from "@/components/charts/HeliumCycleOverlayChart"
import { RawLevelTrendChart } from "@/components/charts/RawLevelTrendChart"
import { MetricCard } from "@/components/MetricCard"
import { PageHeader } from "@/components/PageHeader"
import { Panel } from "@/components/Panel"
import { StatusBadge } from "@/components/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDate, formatNumber } from "@/lib/dateUtils"

export function HeliumAnalysis() {
  const { analysis } = useAnalysis()
  if (!analysis) return null
  const heliumAnomalies = analysis.anomalies.filter((anomaly) => anomaly.category === "液氦").slice(0, 5)
  const completeCycles = analysis.heliumCycles.filter((cycle) => cycle.status === "完整")

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="液氦损耗分析" description="比较补氦周期斜率，识别持续偏快的损耗段。" />

      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="当前液位" value={`${formatNumber(analysis.metrics.currentHelium)}%`} detail="最近有效观测" icon={CircleGauge} tone="helium" />
        <MetricCard label="平均日下降" value={`${formatNumber(analysis.metrics.heliumAverageDailyLoss, 3)}%`} detail="所有有效下降段" icon={Activity} tone="helium" />
        <MetricCard label="平均周下降" value={`${formatNumber(analysis.metrics.heliumAverageWeeklyLoss, 2)}%`} detail="日均下降 × 7" icon={Gauge} tone="helium" />
        <MetricCard label="完整周期" value={String(completeCycles.length)} detail={`共识别 ${analysis.heliumCycles.length} 个周期`} icon={Sigma} />
        <MetricCard label="预计补氦" value={analysis.metrics.heliumForecast.status === "due" ? "建议尽快" : formatDate(analysis.metrics.heliumForecast.date)} detail={analysis.metrics.heliumForecast.basis} icon={CalendarClock} tone="helium" />
      </div>

      <Tabs defaultValue="cycles" className="gap-4">
        <TabsList className="max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="cycles">周期对齐</TabsTrigger>
          <TabsTrigger value="loss">累计损失</TabsTrigger>
          <TabsTrigger value="rate">周消耗率</TabsTrigger>
          <TabsTrigger value="raw">原始趋势</TabsTrigger>
        </TabsList>

        <TabsContent value="cycles">
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel title="液氦补充周期对齐" description="横轴从每次补氦后重新计时；虚线表示当前进行中的周期。">
              <HeliumCycleOverlayChart cycles={analysis.heliumCycles} />
            </Panel>
            <Panel title="液氦复核提示" description="与当前图表相关的高优先级项目">
              <div className="flex flex-col gap-3">
                {heliumAnomalies.length ? heliumAnomalies.map((anomaly) => (
                  <div key={anomaly.id} className="flex flex-col gap-2 rounded-xl bg-muted/55 px-3 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs tabular-nums text-muted-foreground">{formatDate(anomaly.date)} · 行 {anomaly.rowIndex ?? "-"}</span>
                      <StatusBadge severity={anomaly.severity} />
                    </div>
                    <p className="text-sm leading-5">{anomaly.reason}</p>
                  </div>
                )) : <div className="py-16 text-center text-sm text-muted-foreground">没有液氦复核项。</div>}
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="loss">
          <Panel title="累计下降对比" description="以每个周期的起始液位为零点比较累计损失。">
            <HeliumCycleOverlayChart cycles={analysis.heliumCycles} mode="loss" />
          </Panel>
        </TabsContent>

        <TabsContent value="rate">
          <Panel title="液氦周消耗率控制图" description="显示历史均值与平均值 + 2σ 预警线。">
            <ConsumptionRateChart data={analysis.heliumControl} tone="helium" />
          </Panel>
        </TabsContent>

        <TabsContent value="raw">
          <Panel title="液氦原始趋势" description="保留补充前后的垂直上升，仅显示液氦序列。">
            <RawLevelTrendChart helium={analysis.heliumPoints} nitrogen={[]} />
          </Panel>
        </TabsContent>

      </Tabs>

      <CycleTable />
    </div>
  )
}

function CycleTable() {
  const { analysis } = useAnalysis()
  if (!analysis) return null
  return (
    <Panel title="液氦周期统计" description="周期终点优先采用下一次补氦记录的补充前液位。">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>周期</TableHead>
              <TableHead>起始日期</TableHead>
              <TableHead>结束日期</TableHead>
              <TableHead className="text-right">持续天数</TableHead>
              <TableHead className="text-right">起始液位</TableHead>
              <TableHead className="text-right">结束液位</TableHead>
              <TableHead className="text-right">日下降</TableHead>
              <TableHead className="text-right">周下降</TableHead>
              <TableHead>状态</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {analysis.heliumCycles.map((cycle) => (
              <TableRow key={cycle.cycleId}>
                <TableCell className="font-medium text-helium">{cycle.cycleId}</TableCell>
                <TableCell className="tabular-nums">{formatDate(cycle.startDate)}</TableCell>
                <TableCell className="tabular-nums">{formatDate(cycle.endDate)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(cycle.durationDays, 1)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(cycle.startLevel)}%</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(cycle.endLevel)}%</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(cycle.dailyLoss, 3)}%</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(cycle.weeklyLoss, 2)}%</TableCell>
                <TableCell><Badge variant={cycle.status === "完整" ? "secondary" : "outline"}>{cycle.status}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Panel>
  )
}
