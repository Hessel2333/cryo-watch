import { Link } from "react-router-dom"
import { operatorNames } from "@/lib/dimensionAnalysis"
import { cn } from "@/lib/utils"

export function OperatorTags({ value, align = "start", size = "default" }: { value: string | null; align?: "start" | "end"; size?: "default" | "metric" }) {
  const names = operatorNames(value)
  if (!names.length) return <span className="text-muted-foreground">-</span>

  return (
    <span className={cn("inline-flex flex-wrap gap-1.5", align === "end" && "justify-end")}>
      {names.map((name) => (
        <Link
          key={name}
          to={`/people/${encodeURIComponent(name)}`}
          className={cn(
            "inline-flex items-center rounded-full bg-primary/[0.075] font-medium text-primary ring-1 ring-primary/[0.10] transition-[background-color,box-shadow,transform] duration-150 hover:bg-primary/[0.13] hover:shadow-[0_5px_14px_rgb(0_122_255/0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 active:scale-[0.97]",
            size === "metric" ? "min-h-8 px-3 text-[15px]" : "min-h-7 px-2.5 text-xs",
          )}
          title={`查看${name}的操作分析`}
        >
          {name}
        </Link>
      ))}
    </span>
  )
}
