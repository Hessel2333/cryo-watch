import { useEffect, useRef, useState } from "react"
import { FileSpreadsheet, LoaderCircle, UploadCloud } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useAnalysis } from "@/app/AnalysisProvider"
import { cn } from "@/lib/utils"

export function FileUploader({ compact = false }: { compact?: boolean }) {
  const { loadFile, loadBuffer, isLoading, error } = useAnalysis()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [sampleAvailable, setSampleAvailable] = useState(false)

  useEffect(() => {
    let active = true
    fetch("/samples/液氦液氮补充记录.xlsx", { method: "HEAD" })
      .then((response) => {
        const type = response.headers.get("content-type") ?? ""
        if (active) setSampleAvailable(response.ok && !type.includes("text/html"))
      })
      .catch(() => active && setSampleAvailable(false))
    return () => {
      active = false
    }
  }, [])

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (file) void loadFile(file)
  }

  const loadSample = async () => {
    const response = await fetch("/samples/液氦液氮补充记录.xlsx")
    if (!response.ok) return
    await loadBuffer(await response.arrayBuffer(), "液氦液氮补充记录.xlsx")
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          className="sr-only"
          onChange={(event) => handleFiles(event.target.files)}
        />
        <Button onClick={() => inputRef.current?.click()} disabled={isLoading}>
          {isLoading ? <LoaderCircle data-icon="inline-start" className="animate-spin" /> : <UploadCloud data-icon="inline-start" />}
          上传 Excel
        </Button>
        {sampleAvailable ? (
          <Button variant="outline" onClick={() => void loadSample()} disabled={isLoading}>
            <FileSpreadsheet data-icon="inline-start" />
            加载示例文件
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4 lg:max-w-none">
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        onChange={(event) => handleFiles(event.target.files)}
      />
      <button
        type="button"
        className={cn(
          "flex min-h-64 w-full flex-col items-center justify-center gap-5 rounded-3xl border border-dashed bg-card/96 px-8 py-11 text-center ring-1 ring-foreground/[0.025] shadow-[0_2px_4px_rgb(35_45_65/0.035),0_18px_48px_rgb(35_45_65/0.065)] transition-[border-color,background-color,box-shadow,transform] duration-[var(--duration-ui)] ease-[var(--ease-out)] active:scale-[0.995] lg:min-h-[360px]",
          dragging
            ? "border-primary bg-accent/70 shadow-[0_8px_32px_rgb(0_90_210/0.10)]"
            : "border-border hover:border-primary/45 hover:bg-card hover:shadow-[0_4px_8px_rgb(35_45_65/0.04),0_26px_70px_rgb(35_45_65/0.07)]",
        )}
        onDragEnter={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          handleFiles(event.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-helium-soft text-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]">
          {isLoading ? <LoaderCircle className="size-7 animate-spin" /> : <UploadCloud className="size-7" />}
        </span>
        <span className="flex flex-col gap-2">
          <span className="text-lg font-semibold tracking-[-0.02em]">导入低温液体补充记录</span>
          <span className="max-w-md text-sm leading-6 text-muted-foreground">
            拖拽或点击选择 Excel。文件仅在当前浏览器中解析，不会上传到网络。
          </span>
        </span>
        <span className="text-xs text-muted-foreground">支持 .xlsx / .xls · 优先读取【补充记录】</span>
      </button>
      {sampleAvailable ? (
        <Button variant="outline" className="self-center" onClick={() => void loadSample()} disabled={isLoading}>
          <FileSpreadsheet data-icon="inline-start" />
          加载示例文件
        </Button>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>文件解析失败</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
