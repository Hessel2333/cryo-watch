import type { CSSProperties, ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type MetricCardProps = {
  label: string
  value: ReactNode
  detail?: string
  icon: LucideIcon
  tone?: "neutral" | "helium" | "nitrogen" | "warning" | "critical"
  revealIndex?: number
}

const toneClasses = {
  neutral: "bg-primary/[0.065] text-primary/75",
  helium: "bg-helium-soft text-helium",
  nitrogen: "bg-nitrogen-soft text-nitrogen",
  warning: "bg-warning-soft text-warning",
  critical: "bg-critical-soft text-critical",
}

export function MetricCard({ label, value, detail, icon: Icon, tone = "neutral", revealIndex }: MetricCardProps) {
  const revealStyle = revealIndex === undefined ? undefined : ({ "--metric-index": Math.min(revealIndex, 5) } as CSSProperties)
  return (
    <Card
      size="sm"
      style={revealStyle}
      className={cn(
        "min-h-32 min-w-0 justify-between sm:min-h-36",
        revealIndex !== undefined && "metric-reveal",
      )}
    >
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <CardDescription className="font-medium">{label}</CardDescription>
          <CardTitle className="truncate text-xl leading-7 font-semibold tracking-[-0.025em] tabular-nums">{value}</CardTitle>
        </div>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[14px] shadow-[inset_0_1px_1px_rgb(255_255_255/0.9),0_6px_18px_rgb(30_70_130/0.07)]", toneClasses[tone])}>
          <Icon className="size-4" />
        </span>
      </CardHeader>
      {detail ? <CardContent className="hidden text-[13px] leading-5 text-muted-foreground sm:block">{detail}</CardContent> : null}
    </Card>
  )
}
