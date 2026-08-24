import { useEffect, useState, type ReactNode } from "react"
import { NavLink, useLocation } from "react-router-dom"
import {
  CircleGauge,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Home,
  Menu,
  PanelsTopLeft,
  Snowflake,
  TriangleAlert,
} from "lucide-react"
import { useAnalysis } from "@/app/AnalysisProvider"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { FileUploader } from "@/components/FileUploader"
import type { ExportFormat } from "@/lib/exportUtils"
import { cn } from "@/lib/utils"

const navItems = [
  { to: "/", label: "总览", icon: Home },
  { to: "/helium", label: "液氦分析", icon: CircleGauge },
  { to: "/nitrogen", label: "液氮分析", icon: Snowflake },
  { to: "/dimensions", label: "多维分析", icon: PanelsTopLeft },
  { to: "/anomalies", label: "异常与复核", icon: TriangleAlert },
  { to: "/data", label: "原始数据", icon: Database },
]

function Navigation({ onNavigate, horizontal = false }: { onNavigate?: () => void; horizontal?: boolean }) {
  const location = useLocation()
  return (
    <nav className={cn(horizontal ? "flex items-center gap-1" : "flex flex-col gap-1.5 px-3")}>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          onClick={onNavigate}
          className={({ isActive }) => {
            const selected = isActive || (item.to === "/dimensions" && location.pathname.startsWith("/people/"))
            return cn(
              "group/nav relative flex h-10 items-center gap-2 rounded-[14px] px-3 text-[13px] font-medium whitespace-nowrap text-muted-foreground outline-none transition-[background-color,color,transform,box-shadow] duration-[var(--duration-press)] ease-[var(--ease-out)] hover:bg-white/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30 active:scale-[0.975]",
              selected && "bg-white/58 font-semibold text-primary shadow-[inset_0_1px_1px_rgb(255_255_255/0.9),0_7px_22px_rgb(45_80_135/0.09)] ring-1 ring-white/70 hover:bg-white/68 hover:text-primary",
            )
          }}
        >
          <item.icon className={cn("size-4 transition-transform duration-[var(--duration-ui)] ease-[var(--ease-out)] group-hover/nav:scale-[1.08]", horizontal && "hidden 2xl:block")} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

function Brand() {
  return (
    <div className="flex h-[68px] items-center gap-3 px-4">
      <span className="flex size-10 items-center justify-center rounded-[15px] bg-primary/90 text-primary-foreground shadow-[inset_0_1px_1px_rgb(255_255_255/0.42),0_8px_24px_rgb(0_92_210/0.2)] ring-1 ring-white/65">
        <Snowflake className="size-5" />
      </span>
      <div className="flex flex-col">
        <span className="text-[15px] font-semibold tracking-[-0.02em]">CryoWatch</span>
        <span className="text-[11px] leading-4 tracking-[0.04em] text-muted-foreground">低温运行分析</span>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { analysis, fileName, parseResult, historyBatches } = useAnalysis()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [toolbarElevated, setToolbarElevated] = useState(() => window.scrollY > 24)

  useEffect(() => {
    const updateToolbar = () => setToolbarElevated(window.scrollY > 24)
    updateToolbar()
    window.addEventListener("scroll", updateToolbar, { passive: true })
    return () => window.removeEventListener("scroll", updateToolbar)
  }, [])

  const handleExport = async (format: ExportFormat) => {
    if (!analysis || !fileName) return
    const { exportAnalysis, exportFilename, saveBlob } = await import("@/lib/exportUtils")
    await saveBlob(exportAnalysis(analysis, format), exportFilename(fileName, format))
  }

  return (
    <div className="min-h-[100dvh] bg-transparent">
      <div className="flex min-h-[100dvh] flex-col">
        <header
          className="liquid-toolbar sticky top-3 z-20 mx-3 mt-3 flex min-h-[68px] items-center gap-2 rounded-[22px] px-2 pr-3 md:gap-3 md:pr-4 xl:mx-auto xl:w-[calc(100%-3rem)] xl:max-w-[1540px]"
          data-scrolled={toolbarElevated}
        >
          <div className="hidden shrink-0 xl:block"><Brand /></div>
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon-sm" className="xl:hidden" aria-label="打开导航">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 border-0 bg-sidebar/96 p-0 shadow-[12px_0_40px_rgb(35_45_65/0.12)] backdrop-blur-xl">
              <SheetHeader className="sr-only">
                <SheetTitle>主导航</SheetTitle>
              </SheetHeader>
              <Brand />
              <Separator />
              <div className="py-4">
                <Navigation onNavigate={() => setMobileNavOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="hidden xl:block">
            <Navigation horizontal />
          </div>

          <div className="ml-auto flex min-w-0 flex-1 items-center gap-3 xl:max-w-[240px]">
            <span className="hidden size-10 items-center justify-center rounded-[15px] bg-white/44 text-primary shadow-[inset_0_1px_1px_rgb(255_255_255/0.95),0_6px_18px_rgb(35_70_125/0.07)] ring-1 ring-white/60 sm:flex">
              <FileSpreadsheet className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-medium tracking-[-0.01em]">{fileName}</div>
              <div className="truncate text-xs leading-4 text-muted-foreground">
                {parseResult?.selectedSheet ?? "未选择工作表"} · {analysis?.records.length ?? 0} 条有效记录
              </div>
            </div>
          </div>

          <div className="hidden sm:block">
            <FileUploader compact />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={!analysis}>
                <Download data-icon="inline-start" />
                <span className="hidden md:inline">导出分析结果</span>
                <span className="md:hidden">导出</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>选择导出格式</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => void handleExport("xlsx")}>
                  <FileSpreadsheet />
                  Excel 分析工作簿
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void handleExport("cleaned-csv")}>
                  <FileText />
                  清洗数据 CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void handleExport("anomalies-csv")}>
                  <TriangleAlert />
                  异常列表 CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void handleExport("json")}>
                  <FileJson />
                  完整分析 JSON
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 md:px-8 md:py-10 xl:px-10">{children}</main>

        <footer className="mx-auto flex min-h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 text-xs text-muted-foreground md:px-8 xl:px-10">
          <span>所有分析均在当前浏览器本地完成</span>
          <span className="hidden sm:inline">
            已识别 {analysis?.dataQuality.recognizedFields ?? 0} 个字段 · 忽略 {analysis?.dataQuality.ignoredRows ?? 0} 行
            {historyBatches.length ? ` · 历史库 ${historyBatches.length} 个导入批次` : ""}
          </span>
        </footer>
      </div>
    </div>
  )
}
