import type { ReactNode } from "react"
import { HelpPopover } from "@/components/HelpPopover"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Card size="sm" className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription className="sr-only">{description}</CardDescription> : null}
        {description || action ? (
          <CardAction className="flex items-center gap-2">
            {description ? <HelpPopover label={`关于${title}`}>{description}</HelpPopover> : null}
            {action}
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
