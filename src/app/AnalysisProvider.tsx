import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { analyzeCryogenRecords } from "@/lib/analysis"
import { createBufferHash, HISTORY_FILE_NAME, isHistoryStoreAvailable, loadStoredHistory, saveImportToHistory, type ImportBatchSummary } from "@/lib/historyStore"
import type { AnalysisResult, ParseResult } from "@/types/cryogen"

type AnalysisContextValue = {
  fileName: string | null
  parseResult: ParseResult | null
  analysis: AnalysisResult | null
  isLoading: boolean
  error: string | null
  historyBatches: ImportBatchSummary[]
  loadFile: (file: File) => Promise<void>
  loadBuffer: (buffer: ArrayBuffer, fileName: string) => Promise<void>
  selectSheet: (sheetName: string) => Promise<void>
  reloadHistory: () => Promise<void>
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
  const [pendingFileName, setPendingFileName] = useState<string | null>(null)
  const [pendingFileHash, setPendingFileHash] = useState<string | null>(null)
  const [historyBatches, setHistoryBatches] = useState<ImportBatchSummary[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const applyStoredHistory = useCallback(async () => {
    if (!isHistoryStoreAvailable()) return false
    const history = await loadStoredHistory()
    setHistoryBatches(history.batches)
    if (!history.parseResult) return false
    setFileName(HISTORY_FILE_NAME)
    setParseResult(history.parseResult)
    setAnalysis(analyzeCryogenRecords(history.parseResult))
    return true
  }, [])

  useEffect(() => {
    let active = true
    const loadInitialHistory = async () => {
      if (!isHistoryStoreAvailable()) return
      setIsLoading(true)
      try {
        const history = await loadStoredHistory()
        if (!active) return
        setHistoryBatches(history.batches)
        if (history.parseResult) {
          setFileName(HISTORY_FILE_NAME)
          setParseResult(history.parseResult)
          setAnalysis(analyzeCryogenRecords(history.parseResult))
        }
      } catch (caught) {
        if (active) setError(`无法加载本地历史数据库：${errorMessage(caught)}`)
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void loadInitialHistory()
    return () => {
      active = false
    }
  }, [])

  const parseBuffer = useCallback(async (buffer: ArrayBuffer, name: string, selectedSheet?: string, fileHash?: string) => {
    setIsLoading(true)
    setError(null)
    await Promise.resolve()
    try {
      const { parseCryogenWorkbook } = await import("@/lib/excelParser")
      const parsed = parseCryogenWorkbook(buffer, selectedSheet)
      parsed.fileName = name
      setPendingBuffer(buffer)
      setPendingFileName(name)
      setPendingFileHash(fileHash ?? null)

      if (parsed.requiresSheetSelection) {
        setFileName(name)
        setParseResult(parsed)
        setAnalysis(null)
        return
      }

      if (isHistoryStoreAvailable() && fileHash) {
        try {
          await saveImportToHistory(parsed, name, fileHash)
          const loaded = await applyStoredHistory()
          if (loaded) return
        } catch (storageError) {
          setError(`已完成当前文件分析，但写入本地历史数据库失败：${errorMessage(storageError)}`)
        }
      }

      setFileName(name)
      setParseResult(parsed)
      setAnalysis(analyzeCryogenRecords(parsed))
    } catch (caught) {
      setError(errorMessage(caught))
      setAnalysis(null)
      setParseResult(null)
    } finally {
      setIsLoading(false)
    }
  }, [applyStoredHistory])

  const loadFile = useCallback(
    async (file: File) => {
      if (!/\.xlsx?$/i.test(file.name)) {
        setError("请选择 .xlsx 或 .xls 文件。")
        return
      }
      const buffer = await file.arrayBuffer()
      await parseBuffer(buffer, file.name, undefined, await createBufferHash(buffer))
    },
    [parseBuffer],
  )

  const loadBuffer = useCallback(
    async (buffer: ArrayBuffer, name: string) => {
      await parseBuffer(buffer, name, undefined, await createBufferHash(buffer))
    },
    [parseBuffer],
  )

  const selectSheet = useCallback(
    async (sheetName: string) => {
      if (!pendingBuffer || !pendingFileName) return
      await parseBuffer(pendingBuffer, pendingFileName, sheetName, pendingFileHash ?? undefined)
    },
    [parseBuffer, pendingBuffer, pendingFileHash, pendingFileName],
  )

  const reloadHistory = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      await applyStoredHistory()
    } catch (caught) {
      setError(`无法加载本地历史数据库：${errorMessage(caught)}`)
    } finally {
      setIsLoading(false)
    }
  }, [applyStoredHistory])

  const reset = useCallback(() => {
    setFileName(null)
    setParseResult(null)
    setAnalysis(null)
    setPendingBuffer(null)
    setPendingFileName(null)
    setPendingFileHash(null)
    setError(null)
  }, [])

  const value = useMemo(
    () => ({ fileName, parseResult, analysis, isLoading, error, historyBatches, loadFile, loadBuffer, selectSheet, reloadHistory, reset }),
    [analysis, error, fileName, historyBatches, isLoading, loadBuffer, loadFile, parseResult, reloadHistory, reset, selectSheet],
  )

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>
}

export function useAnalysis() {
  const context = useContext(AnalysisContext)
  if (!context) throw new Error("useAnalysis 必须在 AnalysisProvider 中使用。")
  return context
}
