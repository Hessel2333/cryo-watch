import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import { analyzeCryogenRecords } from "@/lib/analysis"
import type { AnalysisResult, ParseResult } from "@/types/cryogen"

type AnalysisContextValue = {
  fileName: string | null
  parseResult: ParseResult | null
  analysis: AnalysisResult | null
  isLoading: boolean
  error: string | null
  loadFile: (file: File) => Promise<void>
  loadBuffer: (buffer: ArrayBuffer, fileName: string) => Promise<void>
  selectSheet: (sheetName: string) => Promise<void>
  reset: () => void
}

const AnalysisContext = createContext<AnalysisContextValue | null>(null)

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return "无法解析该文件，请确认它是有效的 Excel 工作簿。"
}

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [fileName, setFileName] = useState<string | null>(null)
  const [parseResult, setParseResult] = useState<ParseResult | null>(null)
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [pendingBuffer, setPendingBuffer] = useState<ArrayBuffer | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parseBuffer = useCallback(async (buffer: ArrayBuffer, name: string, selectedSheet?: string) => {
    setIsLoading(true)
    setError(null)
    await Promise.resolve()
    try {
      const { parseCryogenWorkbook } = await import("@/lib/excelParser")
      const parsed = parseCryogenWorkbook(buffer, selectedSheet)
      parsed.fileName = name
      setFileName(name)
      setParseResult(parsed)
      setPendingBuffer(buffer)
      setAnalysis(parsed.requiresSheetSelection ? null : analyzeCryogenRecords(parsed))
    } catch (caught) {
      setError(errorMessage(caught))
      setAnalysis(null)
      setParseResult(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadFile = useCallback(
    async (file: File) => {
      if (!/\.xlsx?$/i.test(file.name)) {
        setError("请选择 .xlsx 或 .xls 文件。")
        return
      }
      await parseBuffer(await file.arrayBuffer(), file.name)
    },
    [parseBuffer],
  )

  const loadBuffer = useCallback(
    async (buffer: ArrayBuffer, name: string) => {
      await parseBuffer(buffer, name)
    },
    [parseBuffer],
  )

  const selectSheet = useCallback(
    async (sheetName: string) => {
      if (!pendingBuffer || !fileName) return
      await parseBuffer(pendingBuffer, fileName, sheetName)
    },
    [fileName, parseBuffer, pendingBuffer],
  )

  const reset = useCallback(() => {
    setFileName(null)
    setParseResult(null)
    setAnalysis(null)
    setPendingBuffer(null)
    setError(null)
  }, [])

  const value = useMemo(
    () => ({ fileName, parseResult, analysis, isLoading, error, loadFile, loadBuffer, selectSheet, reset }),
    [analysis, error, fileName, isLoading, loadBuffer, loadFile, parseResult, reset, selectSheet],
  )

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>
}

export function useAnalysis() {
  const context = useContext(AnalysisContext)
  if (!context) throw new Error("useAnalysis 必须在 AnalysisProvider 中使用。")
  return context
}
