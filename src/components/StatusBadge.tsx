import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { AnomalySeverity } from "@/types/cryogen"

export function StatusBadge({ severity }: { severity: AnomalySeverity }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        severity === "严重" && "border-critical/30 bg-critical-soft text-critical",
        severity === "警告" && "border-warning/30 bg-warning-soft text-warning",
        severity === "提示" && "border-primary/20 bg-accent text-accent-foreground",
      )}
    >
      {severity}
    </Badge>
  )
}
