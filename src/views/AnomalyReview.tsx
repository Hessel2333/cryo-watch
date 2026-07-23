import { useMemo, useState } from "react"
import { ExternalLink, ShieldAlert } from "lucide-react"
import { Link } from "react-router-dom"
import { useAnalysis } from "@/app/AnalysisProvider"
import { Panel } from "@/components/Panel"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge } from "@/components/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate } from "@/lib/dateUtils"
import { cn } from "@/lib/utils"
import type { Anomaly, AnomalyCategory, AnomalySeverity } from "@/types/cryogen"

const EMPTY_ANOMALIES: Anomaly[] = []

export function AnomalyReview() {
  const { analysis } = useAnalysis()
  const [severity, setSeverity] = useState<AnomalySeverity | "all">("all")
  const [category, setCategory] = useState<AnomalyCategory | "all">("all")
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const anomalies = analysis?.anomalies ?? EMPTY_ANOMALIES

  const filtered = useMemo(
    () =>
      anomalies.filter((anomaly) => {
        if (severity !== "all" && anomaly.severity !== severity) return false
        if (category !== "all" && anomaly.category !== category) return false
        const haystack = `${anomaly.reason} ${anomaly.action} ${anomaly.rawValue} ${anomaly.rowIndex ?? ""}`.toLowerCase()
        return haystack.includes(query.trim().toLowerCase())
      }),
    [anomalies, category, query, severity],
  )
  const selected = anomalies.find((anomaly) => anomaly.id === selectedId) ?? filtered[0] ?? null

  if (!analysis) return null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="异常与复核" description="集中查看判断依据、原始行号、计算排除范围和建议动作。" />

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="严重" value={analysis.anomalies.filter((item) => item.severity === "严重").length} tone="critical" />
        <SummaryCard label="警告" value={analysis.anomalies.filter((item) => item.severity === "警告").length} tone="warning" />
        <SummaryCard label="提示" value={analysis.anomalies.filter((item) => item.severity === "提示").length} tone="info" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-card/94 p-3 shadow-[0_1px_2px_rgb(35_45_65/0.035),0_8px_24px_rgb(35_45_65/0.05)] md:flex-row md:items-center">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索原因、动作或原始行号"
          className="min-w-0 flex-1"
        />
        <Select value={severity} onValueChange={(value) => setSeverity(value as AnomalySeverity | "all")}>
          <SelectTrigger className="w-full md:w-36"><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>
            <SelectItem value="all">全部等级</SelectItem>
            <SelectItem value="严重">严重</SelectItem>
            <SelectItem value="警告">警告</SelectItem>
            <SelectItem value="提示">提示</SelectItem>
          </SelectGroup></SelectContent>
        </Select>
        <Select value={category} onValueChange={(value) => setCategory(value as AnomalyCategory | "all")}>
          <SelectTrigger className="w-full md:w-40"><SelectValue /></SelectTrigger>
          <SelectContent><SelectGroup>
            <SelectItem value="all">全部类型</SelectItem>
            <SelectItem value="液氦">液氦</SelectItem>
            <SelectItem value="液氮">液氮</SelectItem>
            <SelectItem value="记录问题">记录问题</SelectItem>
          </SelectGroup></SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title={`复核列表（${filtered.length}）`} description="点击任一行查看完整判断说明。">
          <div className="max-h-[620px] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  <TableHead>等级</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>日期</TableHead>
                  <TableHead>原始行</TableHead>
                  <TableHead className="min-w-72">判断原因</TableHead>
                  <TableHead>计算</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((anomaly) => (
                  <TableRow
                    key={anomaly.id}
                    data-state={selected?.id === anomaly.id ? "selected" : undefined}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(anomaly.id)}
                  >
                    <TableCell><StatusBadge severity={anomaly.severity} /></TableCell>
                    <TableCell>{anomaly.category}</TableCell>
                    <TableCell className="tabular-nums">{formatDate(anomaly.date)}</TableCell>
                    <TableCell className="tabular-nums">{anomaly.rowIndex ?? "-"}</TableCell>
                    <TableCell className="max-w-md whitespace-normal leading-5">{anomaly.reason}</TableCell>
                    <TableCell>
                      <Badge variant={anomaly.excludedFromAnalysis ? "outline" : "secondary"}>
                        {anomaly.excludedFromAnalysis ? "已排除" : "保留"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Panel>

        <AnomalyDetail anomaly={selected} />
      </div>
    </div>
  )
}

function SummaryCard({ label, value, tone }: { label: string; value: number; tone: "critical" | "warning" | "info" }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-card/94 px-4 py-3.5 shadow-[0_1px_2px_rgb(35_45_65/0.035),0_6px_18px_rgb(35_45_65/0.045)]">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <ShieldAlert className={cn("size-4", tone === "critical" && "text-critical", tone === "warning" && "text-warning", tone === "info" && "text-helium")} />
        {label}
      </span>
      <span className="text-xl font-semibold tabular-nums">{value}</span>
    </div>
  )
}

function AnomalyDetail({ anomaly }: { anomaly: Anomaly | null }) {
  if (!anomaly) {
    return <Panel title="异常详情"><div className="py-20 text-center text-sm text-muted-foreground">没有符合当前筛选条件的项目。</div></Panel>
  }
  return (
    <Panel title="异常详情" description={`原始行 ${anomaly.rowIndex ?? "-"}`}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <StatusBadge severity={anomaly.severity} />
          <span className="text-xs tabular-nums text-muted-foreground">{formatDate(anomaly.date)}</span>
        </div>
        <Detail label="异常类型" value={anomaly.category} />
        <Detail label="原始值" value={anomaly.rawValue} />
        <Detail label="判断原因" value={anomaly.reason} />
        <Detail label="是否计入分析" value={anomaly.excludedFromAnalysis ? "不计入相关计算" : "保留在统计中"} />
        <Detail label="建议动作" value={anomaly.action} />
        {anomaly.rowIndex ? (
          <Button variant="outline" asChild>
            <Link to={`/data?row=${anomaly.rowIndex}`}>
              <ExternalLink data-icon="inline-start" />
              查看原始数据
            </Link>
          </Button>
        ) : null}
      </div>
    </Panel>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm leading-6">{value}</div>
    </div>
  )
}
