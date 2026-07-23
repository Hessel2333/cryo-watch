import { HelpPopover } from "@/components/HelpPopover"
import { cn } from "@/lib/utils"

export function PageHeader({
  title,
  description,
  reveal = false,
  descriptionMode = "help",
}: {
  title: string
  description: string
  reveal?: boolean
  descriptionMode?: "help" | "inline"
}) {
  return (
    <header className={cn("flex flex-col gap-2", reveal && "page-reveal")}>
      <div className="flex items-center gap-2.5">
        <h1 className="text-[28px] leading-9 font-semibold tracking-[-0.035em] text-foreground md:text-[32px] md:leading-10">
          {title}
        </h1>
        {descriptionMode === "help" ? <HelpPopover label={`关于${title}`}>{description}</HelpPopover> : null}
      </div>
      {descriptionMode === "inline" ? (
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      ) : null}
    </header>
  )
}
