import { ChartNoAxesCombined, FileDown, ShieldCheck, Snowflake } from "lucide-react"
import { useAnalysis } from "@/app/AnalysisProvider"
import { FileUploader } from "@/components/FileUploader"
import { SheetSelector } from "@/components/SheetSelector"

export function WelcomeScreen() {
  const { parseResult } = useAnalysis()
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <header className="flex h-[68px] items-center bg-background/84 px-5 shadow-[0_1px_0_rgb(35_45_65/0.045),0_8px_24px_rgb(35_45_65/0.025)] backdrop-blur-xl md:px-8">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-[11px] bg-card text-primary shadow-[0_2px_10px_rgb(35_45_65/0.08)]">
            <Snowflake className="size-5" />
          </span>
          <div className="flex flex-col">
            <span className="text-[15px] font-semibold tracking-[-0.02em]">CryoWatch</span>
            <span className="text-[11px] leading-4 text-muted-foreground">本地实验室</span>
          </div>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-9 md:px-8 md:py-14">
        <div className="grid w-full max-w-6xl items-center gap-9 lg:grid-cols-[minmax(0,.85fr)_minmax(520px,1.15fr)] lg:gap-16">
          <section className="page-reveal max-w-xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-foreground/6 shadow-[0_1px_2px_rgb(35_45_65/0.035)]">
              <Snowflake className="size-3.5 text-primary" />
              浏览器本地分析 · 数据不离开设备
            </div>
            <h1 className="text-[36px] leading-[1.08] font-semibold tracking-[-0.045em] md:text-[44px]">
              低温液体补充记录分析
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 tracking-[-0.01em] text-foreground/80">
              让每一次补充记录，都变成可靠的运行判断。
            </p>
            <p className="mt-2 max-w-lg text-[14px] leading-6 text-muted-foreground">
              导入【补充记录】，快速查看液氦与液氮趋势、补充周期、损耗控制和可追溯异常。
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {[
                { icon: ShieldCheck, title: "数据留在本机", detail: "文件仅在当前浏览器解析" },
                { icon: ChartNoAxesCombined, title: "自动识别趋势", detail: "补充周期与损耗率即时生成" },
                { icon: FileDown, title: "结果随时导出", detail: "支持 Excel、CSV 与 JSON" },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-3 rounded-xl px-1 py-1">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-card text-primary ring-1 ring-foreground/6 shadow-[0_1px_2px_rgb(35_45_65/0.04)]">
                    <item.icon className="size-4" />
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium">{item.title}</span>
                    <span className="block text-xs leading-5 text-muted-foreground">{item.detail}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>
          <section className="w-full lg:justify-self-end">
            {parseResult?.requiresSheetSelection ? <SheetSelector /> : <FileUploader />}
          </section>
        </div>
      </main>
    </div>
  )
}
