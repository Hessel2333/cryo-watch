import { useState } from "react"
import { CalendarDays, Clock3, Gauge, Users } from "lucide-react"
import { useAnalysis } from "@/app/AnalysisProvider"
import { EnvironmentRateScatterChart, EnvironmentTrendChart } from "@/components/charts/EnvironmentCharts"
import { HistogramChart } from "@/components/charts/HistogramChart"
import { OperatorParticipationChart, OperatorRateChart } from "@/components/charts/OperatorCharts"
import { BeforeAfterDistributionChart, DurationAmountScatterChart, RefillRateTrendChart } from "@/components/charts/RefillProcessCharts"
import { CalendarCategoryChart, HourlyRefillChart, WeekHourHeatmapChart, WeekdayRefillChart } from "@/components/charts/ScheduleCharts"
import { MetricCard } from "@/components/MetricCard"
import { PageHeader } from "@/components/PageHeader"
import { Panel } from "@/components/Panel"
import { OperatorTags } from "@/components/OperatorTags"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatNumber } from "@/lib/dateUtils"
import type { DimensionFilter } from "@/types/cryogen"

const FILTER_LABELS: Record<DimensionFilter, string> = {
  all: "全部补充记录",
  helium: "仅液氦",
  nitrogen: "仅液氮",
}

export function MultidimensionalAnalysis() {
  const { analysis } = useAnalysis()
  const [filter, setFilter] = useState<DimensionFilter>("nitrogen")
  if (!analysis) return null
  const slice = analysis.dimensions[filter]
  const topOperator = slice.operatorStats[0]
  const peakHour = slice.metrics.peakHour
  const coverageYears = analysis.dimensions.holidayCoverageYears

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader title="多维运行分析" description="从人员、日历、时段、环境和补充过程交叉观察操作规律。" />
        <Select value={filter} onValueChange={(value) => setFilter(value as DimensionFilter)}>
          <SelectTrigger className="w-full sm:w-44" aria-label="分析范围">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="nitrogen">仅液氮</SelectItem>
            <SelectItem value="helium">仅液氦</SelectItem>
            <SelectItem value="all">全部补充记录</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="分析记录" value={String(slice.recordCount)} detail={FILTER_LABELS[filter]} icon={CalendarDays} />
        <MetricCard
          label="参与最多"
          value={slice.metrics.topOperator ? <OperatorTags value={slice.metrics.topOperator} size="metric" /> : "-"}
          detail={topOperator ? `${topOperator.participationCount} 次参与记录` : "缺少操作人员"}
          icon={Users}
          tone="helium"
        />
        <MetricCard label="补充最多的星期" value={slice.metrics.busiestWeekday ?? "-"} detail="按记录次数统计" icon={CalendarDays} tone="nitrogen" />
        <MetricCard
          label="最常开始时段"
          value={peakHour === null ? "-" : `${String(peakHour).padStart(2, "0")}:00`}
          detail={peakHour === null ? "缺少开始时间" : `${String(peakHour).padStart(2, "0")}:00–${String((peakHour + 1) % 24).padStart(2, "0")}:00`}
          icon={Clock3}
          tone="nitrogen"
        />
        <MetricCard
          label="平均补充速度"
          value={`${formatNumber(slice.metrics.averageRefillRate, 2)}%/min`}
          detail={`温湿度完整率 ${(slice.metrics.environmentCoverage * 100).toFixed(0)}%`}
          icon={Gauge}
          tone="warning"
        />
      </div>

      <Tabs defaultValue="schedule" className="gap-4">
        <TabsList className="max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="schedule">日历与时段</TabsTrigger>
          <TabsTrigger value="operators">操作人员</TabsTrigger>
          <TabsTrigger value="environment">温湿度</TabsTrigger>
          <TabsTrigger value="process">补充过程</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="flex flex-col gap-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="周一到周日补充次数" description="用于识别固定补充日与周末操作习惯。">
              <WeekdayRefillChart data={slice.weekdayStats} />
            </Panel>
            <Panel title="工作日与节假日" description="调休上班日计入工作日，法定放假区间单独统计。">
              <CalendarCategoryChart data={slice.calendarStats} />
            </Panel>
          </div>
          <Panel title="星期 × 开始时间" description="颜色越深表示该星期与小时组合的补充次数越多。">
            <WeekHourHeatmapChart data={slice.weekHourCells} />
          </Panel>
          <Panel title="一天中的补充时间" description="按记录的开始时间归入 0–23 时。">
            <HourlyRefillChart data={slice.hourlyStats} />
          </Panel>
          <div className="rounded-xl bg-muted/55 px-4 py-3 text-xs leading-5 text-muted-foreground">
            中国大陆节假日口径覆盖 {coverageYears[0]}–{coverageYears.at(-1)} 年，包含国务院公布的调休工作日。
            {analysis.dimensions.uncoveredYears.length
              ? ` ${analysis.dimensions.uncoveredYears.join("、")} 年未内置官方日历，已按普通工作日/周末降级。`
              : " 当前数据日期均在覆盖范围内。"}
          </div>
        </TabsContent>

        <TabsContent value="operators" className="flex flex-col gap-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="人员参与次数" description="多人协作记录会分别计入每位参与人员。">
              <OperatorParticipationChart data={slice.operatorStats} />
            </Panel>
            <Panel title="人员平均补充速度" description="只统计非负且可解析的补充速度。">
              <OperatorRateChart data={slice.operatorStats} />
            </Panel>
          </div>
          <Panel title="人员操作摘要" description="参与次数不是独立操作次数；协作记录可能被多位人员共同计入。">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>操作人员</TableHead>
                    <TableHead className="text-right">参与次数</TableHead>
                    <TableHead className="text-right">液氦</TableHead>
                    <TableHead className="text-right">液氮</TableHead>
                    <TableHead className="text-right">平均耗时</TableHead>
                    <TableHead className="text-right">平均速度</TableHead>
                    <TableHead className="text-right">平均补充前</TableHead>
                    <TableHead className="text-right">平均补充后</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {slice.operatorStats.map((operator, index) => (
                    <TableRow key={operator.name}>
                      <TableCell className="font-medium">
                        <span className="flex items-center gap-2">
                          <OperatorTags value={operator.name} />
                          {index === 0 ? <Badge variant="secondary">最多</Badge> : null}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{operator.participationCount}</TableCell>
                      <TableCell className="text-right tabular-nums">{operator.heliumCount}</TableCell>
                      <TableCell className="text-right tabular-nums">{operator.nitrogenCount}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(operator.averageDuration, 1)} min</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(operator.averageRefillRate, 2)} %/min</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(operator.averageBeforeLevel)}%</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(operator.averageAfterLevel)}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="environment" className="flex flex-col gap-4">
          <Panel title="温湿度变化趋势" description="按补充记录日期绘制；湿度 Lo 表示低于 20%，图表按 20% 上界展示。">
            <EnvironmentTrendChart data={slice.environmentPoints} />
          </Panel>
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="温度分布" description="按 2℃ 区间统计有效记录。">
              <HistogramChart data={slice.temperatureHistogram} color="#FF9500" ariaLabel="补充时温度直方图" unit="℃" />
            </Panel>
            <Panel title="湿度分布" description="按 5% RH 区间统计；Lo 表示湿度低于 20%，按 20% 上界计入。">
              <HistogramChart data={slice.humidityHistogram} color="#5856D6" ariaLabel="补充时湿度直方图" unit="%" />
            </Panel>
          </div>
          <Panel title="温度与补充速度" description="散点用于发现相关性，不代表温度是速度变化的原因。">
            <EnvironmentRateScatterChart data={slice.environmentPoints} />
          </Panel>
        </TabsContent>

        <TabsContent value="process" className="flex flex-col gap-4">
          <Panel title="补充速度变化" description="观察设备、流程或人员变化后速度是否持续偏移。">
            <RefillRateTrendChart data={slice.refillPoints} />
          </Panel>
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="补充速度分布" description="按 0.1 %/min 区间统计。">
              <HistogramChart data={slice.refillRateHistogram} color="#007AFF" ariaLabel="补充速度直方图" unit=" %/min" />
            </Panel>
            <Panel title="补充前 / 补充后分布" description="相同液位区间并列比较，可识别低位补充和未补满。">
              <BeforeAfterDistributionChart before={slice.beforeHistogram} after={slice.afterHistogram} />
            </Panel>
          </div>
          <Panel title="耗时与补充量" description="用于比较相近补充量下的操作耗时与速度差异。">
            <DurationAmountScatterChart data={slice.refillPoints} />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  )
}
