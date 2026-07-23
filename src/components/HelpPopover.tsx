import { CircleHelp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export function HelpPopover({
  label,
  children,
  className,
}: {
  label: string
  children: string
  className?: string
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon-xs"
          className={cn("rounded-[10px] text-muted-foreground hover:text-primary", className)}
          aria-label={label}
        >
          <CircleHelp />
        </Button>
      </PopoverTrigger>
      <PopoverContent>{children}</PopoverContent>
    </Popover>
  )
}
