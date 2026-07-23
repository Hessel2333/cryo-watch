import { Activity, CalendarClock, CircleGauge, Gauge, Snowflake } from "lucide-react"
import { useAnalysis } from "@/app/AnalysisProvider"
import { ConsumptionRateChart } from "@/components/charts/ConsumptionRateChart"
import { NitrogenDistributionChart } from "@/components/charts/NitrogenDistributionChart"
import { RawLevelTrendChart } from "@/components/charts/RawLevelTrendChart"
import { MetricCard } from "@/components/MetricCard"
import { PageHeader } from "@/components/PageHeader"
import { Panel } from "@/components/Panel"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDate, formatNumber } from "@/lib/dateUtils"

export function NitrogenAnalysis() {
  const { analysis } = useAnalysis()
  if (!analysis) return null
  const lowCycles = analysis.nitrogenCycles.filter((cycle) => cycle.lowBefore)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="液氮消耗分析" description="按补氮周期计算消耗速度、补充间隔与低液位风险。" />

      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="当前液位"
          value={analysis.metrics.currentNitrogenUncertain ? "待确认" : `${formatNumber(analysis.metrics.currentNitrogen)}%`}
          detail={analysis.metrics.currentNitrogenUncertain ? "最新事件缺少补充后值" : "最近一次完整补充后液位"}
          icon={CircleGauge}
          tone={analysis.metrics.currentNitrogenUncertain ? "warning" : "nitrogen"}
        />
        <MetricCard label="平均日下降" value={`${formatNumber(analysis.metrics.nitrogenAverageDailyLoss, 2)}%`} detail="有效补氮周期平均" icon={Activity} tone="nitrogen" />
        <MetricCard label="平均周下降" value={`${formatNumber(analysis.metrics.nitrogenAverageWeeklyLoss, 2)}%`} detail="日均下降 × 7" icon={Gauge} tone="nitrogen" />
        <MetricCard label="低液位记录" value={String(lowCycles.length)} detail="补充前低于 30%" icon={Snowflake} tone={lowCycles.length ? "warning" : "nitrogen"} />
        <MetricCard
          label="预计补氮"
          value={analysis.metrics.nitrogenForecast.status === "uncertain" ? "待确认" : formatDate(analysis.metrics.nitrogenForecast.date)}
          detail={analysis.metrics.nitrogenForecast.basis}
          icon={CalendarClock}
          tone={analysis.metrics.nitrogenForecast.status === "uncertain" ? "warning" : "nitrogen"}
        />
      </div>

      <Tabs defaultValue="raw" className="gap-4">
        <TabsList className="max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="raw">原始趋势</TabsTrigger>
          <TabsTrigger value="rate">周消耗率</TabsTrigger>
          <TabsTrigger value="distribution">补充前分布</TabsTrigger>
        </TabsList>
        <TabsContent value="raw">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel title="液氮原始趋势" description="每次补充以补充前和稳定后两个点表示。">
              <RawLevelTrendChart helium={[]} nitrogen={analysis.nitrogenPoints} />
            </Panel>
            <Panel title="液氮低液位提醒" description="补充前低于 30% 的记录">
              <div className="flex max-h-[320px] flex-col gap-2 overflow-y-auto">
                {lowCycles.length ? lowCycles.map((cycle) => (
                  <div key={cycle.cycleId} className="flex items-center justify-between rounded-xl bg-muted/55 px-3 py-2.5">
                    <div>
                      <div className="text-sm font-medium">{formatDate(cycle.endDate)}</div>
                      <div className="text-xs text-muted-foreground">原始行 {cycle.endRowIndex}</div>
                    </div>
                    <Badge variant="outline" className="border-warning/30 bg-warning-soft text-warning">
                      {formatNumber(cycle.beforeRefillLevel)}%
                    </Badge>
                  </div>
                )) : <div className="py-16 text-center text-sm text-muted-foreground">没有低液位补充记录。</div>}
              </div>
            </Panel>
          </div>
        </TabsContent>
        <TabsContent value="rate">
          <Panel title="液氮周消耗率" description="红色点超过历史平均值 + 2σ。">
            <ConsumptionRateChart data={analysis.nitrogenControl} tone="nitrogen" />
          </Panel>
        </TabsContent>
        <TabsContent value="distribution">
          <Panel title="液氮补充前液位分布" description="统计每个补氮周期结束时的补充前液位。">
            <NitrogenDistributionChart cycles={analysis.nitrogenCycles} />
          </Panel>
        </TabsContent>
      </Tabs>

      <Panel title="液氮补充统计" description="补充后缺失的事件仍可作为上一周期的终点，但不会作为新周期起点。">
        <div className="max-h-[520px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-card">
              <TableRow>
                <TableHead>周期</TableHead>
                <TableHead>开始日期</TableHead>
                <TableHead>补充日期</TableHead>
                <TableHead className="text-right">间隔天数</TableHead>
                <TableHead className="text-right">补充前</TableHead>
                <TableHead className="text-right">补充后</TableHead>
                <TableHead className="text-right">日下降</TableHead>
                <TableHead className="text-right">周下降</TableHead>
                <TableHead>状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.nitrogenCycles.map((cycle) => (
                <TableRow key={cycle.cycleId}>
                  <TableCell className="font-medium text-nitrogen">{cycle.cycleId}</TableCell>
                  <TableCell className="tabular-nums">{formatDate(cycle.startDate)}</TableCell>
                  <TableCell className="tabular-nums">{formatDate(cycle.endDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(cycle.refillIntervalDays, 1)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(cycle.beforeRefillLevel)}%</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(cycle.afterRefillLevel)}%</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(cycle.dailyLoss, 2)}%</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(cycle.weeklyLoss, 2)}%</TableCell>
                  <TableCell>
                    {cycle.lowBefore || cycle.underfilled ? (
                      <Badge variant="outline" className="border-warning/30 bg-warning-soft text-warning">需复核</Badge>
                    ) : (
                      <Badge variant="secondary">正常</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </div>
  )
}
