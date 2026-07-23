import { ArrowRight, CircleGauge, Database, Snowflake, TriangleAlert } from "lucide-react"
import { Link } from "react-router-dom"
import { useAnalysis } from "@/app/AnalysisProvider"
import { ConsumptionRateChart } from "@/components/charts/ConsumptionRateChart"
import { RawLevelTrendChart } from "@/components/charts/RawLevelTrendChart"
import { Panel } from "@/components/Panel"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { formatDate, formatNumber } from "@/lib/dateUtils"
import { cn } from "@/lib/utils"

function percent(value: number | null, digits = 1) {
  return value === null ? "-" : `${formatNumber(value, digits)}%`
}

function LandingMetric({ label, value, detail, className }: { label: string; value: string; detail: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5 py-4", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <strong className="text-[26px] leading-8 font-semibold tracking-[-0.035em] tabular-nums md:text-[28px]">{value}</strong>
      <span className="text-xs leading-4 text-muted-foreground">{detail}</span>
    </div>
  )
}

export function Dashboard() {
  const { analysis, parseResult } = useAnalysis()
  if (!analysis) return null
  const { metrics } = analysis
  const recentAnomalies = analysis.anomalies.slice(0, 4)
  const firstDate = analysis.records.find((record) => record.date)?.date
  const n2Value = metrics.currentNitrogenUncertain ? "待确认" : percent(metrics.currentNitrogen)

  return (
    <article className="flex flex-col gap-20 pb-10 md:gap-28">
      <section className="page-reveal grid min-h-[560px] items-center gap-12 pt-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(420px,.92fr)] lg:pt-14">
        <div className="flex max-w-3xl flex-col items-start">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/52 px-3 py-1.5 text-[11px] font-semibold tracking-[0.08em] text-primary shadow-[inset_0_1px_1px_rgb(255_255_255/0.9)] ring-1 ring-white/70">
            <span className="size-1.5 rounded-full bg-primary" />
            本地分析引擎 · 运行正常
          </div>
          <h1 className="max-w-[720px] text-[42px] leading-[1.02] font-semibold tracking-[-0.05em] text-balance text-foreground sm:text-[54px] lg:text-[64px]">
            低温液体运行总览
          </h1>
          <p className="mt-7 max-w-[560px] text-base leading-7 text-muted-foreground md:text-lg md:leading-8">
            从液位变化到补充节奏，在一条清晰的时间线上掌握设备状态。
          </p>
          <div className="mt-5 text-xs font-medium tabular-nums text-muted-foreground">
            {formatDate(firstDate)} — {formatDate(metrics.latestRecordDate)} · {analysis.records.length} 条有效记录
          </div>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/helium">查看液氦趋势<ArrowRight data-icon="inline-end" /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/anomalies">处理 {metrics.anomalyCount} 项复核</Link></Button>
          </div>
        </div>

        <div className="liquid-surface relative overflow-hidden rounded-[40px] p-6 sm:p-8 lg:-rotate-[1deg] lg:p-9">
          <div className="relative flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-muted-foreground">当前状态</div>
              <div className="mt-1 text-lg font-semibold tracking-[-0.03em]">下一次补充前</div>
            </div>
            <span className="flex size-12 items-center justify-center rounded-[18px] bg-primary/[0.08] text-primary ring-1 ring-primary/[0.08]"><CircleGauge className="size-5" /></span>
          </div>
          <div className="relative mt-12 grid grid-cols-2 gap-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><CircleGauge className="size-3.5 text-primary" />液氦</div>
              <div className="mt-2 text-[38px] leading-none font-semibold tracking-[-0.05em] tabular-nums">{percent(metrics.currentHelium)}</div>
              <div className="mt-3 text-xs text-muted-foreground">预计 {formatDate(metrics.heliumForecast.date)}</div>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Snowflake className="size-3.5 text-nitrogen" />液氮</div>
              <div className="mt-2 text-[38px] leading-none font-semibold tracking-[-0.05em] tabular-nums">{n2Value}</div>
              <div className="mt-3 text-xs text-muted-foreground">预计 {formatDate(metrics.nitrogenForecast.date)}</div>
            </div>
          </div>
          <div className="relative mt-12 grid grid-cols-2 gap-5 border-t border-white/70 pt-6">
            <LandingMetric label="液氦周耗" value={percent(metrics.heliumAverageWeeklyLoss, 2)} detail="有效下降段均值" />
            <LandingMetric label="液氮周耗" value={percent(metrics.nitrogenAverageWeeklyLoss, 2)} detail="完整补充周期均值" />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-8" aria-labelledby="levels-title">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 text-xs font-semibold tracking-[0.1em] text-primary">01 · 液位趋势</div>
            <h2 id="levels-title" className="max-w-2xl text-[32px] leading-[1.08] font-semibold tracking-[-0.04em] md:text-[40px]">先看变化，再决定下一步</h2>
          </div>
          <Link to="/data" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary">查看全部记录<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></Link>
        </div>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(310px,.65fr)]">
          <Panel title="两类液体的完整时间线" description="补充产生的垂直上升保留，50% 为液位参考线。" className="min-h-[440px]">
            <RawLevelTrendChart helium={analysis.heliumPoints} nitrogen={analysis.nitrogenPoints} />
          </Panel>
          <div className="liquid-surface flex flex-col rounded-[32px] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-muted-foreground">需要关注</div>
                <div className="mt-1 text-3xl font-semibold tracking-[-0.05em] tabular-nums">{metrics.anomalyCount}</div>
              </div>
              <TriangleAlert className="size-5 text-critical" />
            </div>
            <div className="mt-6 flex flex-1 flex-col divide-y divide-border/60">
              {recentAnomalies.length ? recentAnomalies.map((anomaly) => (
                <Link key={anomaly.id} to="/anomalies" className="group flex items-center justify-between gap-3 py-4 first:pt-0">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{anomaly.category}</div>
                    <div className="mt-1 text-[11px] tabular-nums text-muted-foreground">{formatDate(anomaly.date)}</div>
                  </div>
                  <StatusBadge severity={anomaly.severity} />
                </Link>
              )) : <div className="py-12 text-sm text-muted-foreground">当前没有需要复核的项目</div>}
            </div>
            <Button asChild variant="outline" className="mt-4 w-full"><Link to="/anomalies">打开复核列表</Link></Button>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-8" aria-labelledby="loss-title">
        <div className="max-w-2xl">
          <div className="mb-3 text-xs font-semibold tracking-[0.1em] text-primary">02 · 消耗节奏</div>
          <h2 id="loss-title" className="text-[32px] leading-[1.08] font-semibold tracking-[-0.04em] md:text-[40px]">消耗是否仍在正常范围</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
          <Panel title="液氦周下降" description="仅统计有效下降段，异常点会以红色标记。">
            <ConsumptionRateChart data={analysis.heliumControl} tone="helium" />
          </Panel>
          <Panel title="液氮周下降" description="按完整补充周期观察消耗稳定性。" className="lg:translate-y-12">
            <ConsumptionRateChart data={analysis.nitrogenControl} tone="nitrogen" />
          </Panel>
        </div>
      </section>

      <section className="liquid-surface grid gap-8 rounded-[36px] p-7 sm:p-9 lg:grid-cols-[1fr_1.4fr] lg:p-12" aria-labelledby="quality-title">
        <div>
          <div className="flex size-11 items-center justify-center rounded-[16px] bg-primary/[0.08] text-primary"><Database className="size-5" /></div>
          <h2 id="quality-title" className="mt-6 text-[28px] leading-tight font-semibold tracking-[-0.035em]">数据质量</h2>
          <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">当前工作表已完成本地清洗，原始行号与原始值均保留。</p>
          <div className="mt-5 text-xs text-muted-foreground">{parseResult?.selectedSheet} · 表头第 {parseResult?.headerRowIndex ?? "-"} 行</div>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
          <LandingMetric label="有效记录" value={String(analysis.dataQuality.validRecords)} detail="参与分析" />
          <LandingMetric label="识别字段" value={String(analysis.dataQuality.recognizedFields)} detail="自动映射" />
          <LandingMetric label="忽略空行" value={String(analysis.dataQuality.ignoredRows)} detail="未进入分析" />
          <LandingMetric label="字段问题" value={String(analysis.dataQuality.issueCount)} detail="建议核对" />
        </div>
      </section>
    </article>
  )
}
