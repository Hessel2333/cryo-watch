import { isTauri } from "@tauri-apps/api/core"
import type Database from "@tauri-apps/plugin-sql"
import type {
  ColumnMapping,
  CryogenRecord,
  CryogenType,
  DataIssue,
  FieldKey,
  IssueSeverity,
  ParseResult,
} from "@/types/cryogen"

const DATABASE_URL = "sqlite:cryo-watch.db"
const HISTORY_FILE_NAME = "CryoWatch 历史数据库"
const HISTORY_SHEET_NAME = "本地历史数据库"

export interface ImportBatchSummary {
  id: string
  fileName: string
  fileHash: string
  sheetName: string
  importedAt: string
  recordCount: number
  ignoredRows: number
}

export interface StoredHistory {
  batches: ImportBatchSummary[]
  parseResult: ParseResult | null
}

type BatchRow = {
  id: string
  file_name: string
  file_hash: string
  sheet_name: string
  imported_at: string
  record_count: number
  ignored_rows: number
  header_row_index: number | null
  mappings_json: string
  missing_fields_json: string
  warnings_json: string
}

type RecordRow = {
  id: string
  source_record_id: string
  row_index: number
  original_order: number
  cryogen_type: CryogenType
  date: string | null
  start_time_minutes: number | null
  end_time_minutes: number | null
  duration_minutes: number | null
  before_percent: number | null
  after_percent: number | null
  stable_after_percent: number | null
  refill_amount_percent: number | null
  refill_rate: number | null
  helium_percent: number | null
  operator: string | null
  temperature: number | null
  humidity: number | null
  compressor_seconds: number | null
  magnet_suspension: string | null
  remark: string | null
  raw_json: string
}

type IssueRow = {
  id: string
  record_id: string
  code: string
  field: FieldKey | null
  severity: IssueSeverity
  message: string
  raw_value_json: string | null
  excluded_from_analysis: number
}

let databasePromise: Promise<Database> | null = null

export function isHistoryStoreAvailable(): boolean {
  try {
    return isTauri()
  } catch {
    return false
  }
}

export async function createBufferHash(buffer: ArrayBuffer): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    return `fallback-${buffer.byteLength}-${Date.now()}`
  }

  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer.slice(0))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function getDatabase(): Promise<Database | null> {
  if (!isHistoryStoreAvailable()) return null
  if (!databasePromise) {
    databasePromise = import("@tauri-apps/plugin-sql").then(async ({ default: Database }) => {
      const database = await Database.load(DATABASE_URL)
      await database.execute("PRAGMA foreign_keys = ON")
      return database
    })
  }
  return databasePromise
}

function stringifyJson(value: unknown): string {
  return JSON.stringify(value ?? null)
}

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}

function dateToStorage(date: Date | null): string | null {
  if (!date) return null
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function dateFromStorage(value: string | null): Date | null {
  if (!value) return null
  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return null
  const date = new Date(year, month - 1, day)
  return Number.isNaN(date.getTime()) ? null : date
}

function numberOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function buildBatchId(fileHash: string, sheetName: string): string {
  const randomPart = typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}`
  return `batch-${fileHash.slice(0, 12)}-${sheetName || "sheet"}-${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, "-")
}

export async function saveImportToHistory(parseResult: ParseResult, fileName: string, fileHash: string): Promise<boolean> {
  if (parseResult.requiresSheetSelection) return false

  const database = await getDatabase()
  if (!database) return false

  const sheetName = parseResult.selectedSheet ?? ""
  const existing = await database.select<Array<{ id: string }>>(
    "SELECT id FROM import_batches WHERE file_hash = $1 AND sheet_name = $2 LIMIT 1",
    [fileHash, sheetName],
  )
  if (existing.length) return false

  const batchId = buildBatchId(fileHash, sheetName)
  const importedAt = new Date().toISOString()

  await database.execute(
    `INSERT INTO import_batches (
      id, file_name, file_hash, sheet_name, imported_at, record_count, ignored_rows,
      header_row_index, mappings_json, missing_fields_json, warnings_json
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      batchId,
      fileName,
      fileHash,
      sheetName,
      importedAt,
      parseResult.records.length,
      parseResult.ignoredRows,
      parseResult.headerRowIndex,
      stringifyJson(parseResult.mappings),
      stringifyJson(parseResult.missingFields),
      stringifyJson(parseResult.warnings),
    ],
  )

  try {
    for (const record of parseResult.records) {
      const recordId = `${batchId}-${record.id}`
      await database.execute(
        `INSERT INTO cryogen_records (
          id, batch_id, source_record_id, row_index, original_order, cryogen_type, date,
          start_time_minutes, end_time_minutes, duration_minutes, before_percent, after_percent,
          stable_after_percent, refill_amount_percent, refill_rate, helium_percent, operator,
          temperature, humidity, compressor_seconds, magnet_suspension, remark, raw_json,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
          $21, $22, $23, $24, $25
        )`,
        [
          recordId,
          batchId,
          record.id,
          record.rowIndex,
          record.originalOrder,
          record.cryogenType,
          dateToStorage(record.date),
          numberOrNull(record.startTimeMinutes),
          numberOrNull(record.endTimeMinutes),
          numberOrNull(record.durationMinutes),
          numberOrNull(record.beforePercent),
          numberOrNull(record.afterPercent),
          numberOrNull(record.stableAfterPercent),
          numberOrNull(record.refillAmountPercent),
          numberOrNull(record.refillRate),
          numberOrNull(record.heliumPercent),
          record.operator,
          numberOrNull(record.temperature),
          numberOrNull(record.humidity),
          numberOrNull(record.compressorSeconds),
          record.magnetSuspension,
          record.remark,
          stringifyJson(record.raw),
          importedAt,
          importedAt,
        ],
      )

      for (const issue of record.issues) {
        await database.execute(
          `INSERT INTO data_issues (
            id, record_id, code, field, severity, message, raw_value_json, excluded_from_analysis
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            `${recordId}-${issue.id}`,
            recordId,
            issue.code,
            issue.field ?? null,
            issue.severity,
            issue.message,
            stringifyJson(issue.rawValue ?? null),
            issue.excludedFromAnalysis ? 1 : 0,
          ],
        )
      }
    }
  } catch (error) {
    await database.execute("DELETE FROM import_batches WHERE id = $1", [batchId]).catch(() => undefined)
    throw error
  }

  return true
}

export async function loadStoredHistory(): Promise<StoredHistory> {
  const database = await getDatabase()
  if (!database) return { batches: [], parseResult: null }

  const batchRows = await database.select<BatchRow[]>(
    `SELECT id, file_name, file_hash, sheet_name, imported_at, record_count, ignored_rows,
      header_row_index, mappings_json, missing_fields_json, warnings_json
     FROM import_batches
     ORDER BY imported_at DESC`,
  )

  const batches = batchRows.map((row) => ({
    id: row.id,
    fileName: row.file_name,
    fileHash: row.file_hash,
    sheetName: row.sheet_name,
    importedAt: row.imported_at,
    recordCount: row.record_count,
    ignoredRows: row.ignored_rows,
  }))

  if (!batchRows.length) return { batches, parseResult: null }

  const recordRows = await database.select<RecordRow[]>(
    `SELECT id, source_record_id, row_index, original_order, cryogen_type, date,
      start_time_minutes, end_time_minutes, duration_minutes, before_percent, after_percent,
      stable_after_percent, refill_amount_percent, refill_rate, helium_percent, operator,
      temperature, humidity, compressor_seconds, magnet_suspension, remark, raw_json
     FROM cryogen_records
     ORDER BY COALESCE(date, '9999-12-31'), COALESCE(start_time_minutes, 0), original_order`,
  )

  const issueRows = await database.select<IssueRow[]>(
    `SELECT id, record_id, code, field, severity, message, raw_value_json, excluded_from_analysis
     FROM data_issues`,
  )
  const issuesByRecord = new Map<string, DataIssue[]>()
  issueRows.forEach((row) => {
    const issue: DataIssue = {
      id: row.id,
      code: row.code,
      field: row.field ?? undefined,
      severity: row.severity,
      message: row.message,
      rawValue: parseJson<unknown>(row.raw_value_json, null),
      excludedFromAnalysis: row.excluded_from_analysis === 1,
    }
    const current = issuesByRecord.get(row.record_id) ?? []
    current.push(issue)
    issuesByRecord.set(row.record_id, current)
  })

  const records: CryogenRecord[] = recordRows.map((row, index) => ({
    id: row.id,
    rowIndex: row.row_index,
    originalOrder: index,
    cryogenType: row.cryogen_type,
    date: dateFromStorage(row.date),
    startTimeMinutes: row.start_time_minutes,
    endTimeMinutes: row.end_time_minutes,
    durationMinutes: row.duration_minutes,
    beforePercent: row.before_percent,
    afterPercent: row.after_percent,
    stableAfterPercent: row.stable_after_percent,
    refillAmountPercent: row.refill_amount_percent,
    refillRate: row.refill_rate,
    heliumPercent: row.helium_percent,
    operator: row.operator,
    temperature: row.temperature,
    humidity: row.humidity,
    compressorSeconds: row.compressor_seconds,
    magnetSuspension: row.magnet_suspension,
    remark: row.remark,
    raw: parseJson<Record<string, unknown>>(row.raw_json, {}),
    issues: issuesByRecord.get(row.id) ?? [],
  }))

  const latestBatch = batchRows[0]
  const parseResult: ParseResult = {
    fileName: HISTORY_FILE_NAME,
    sheetNames: batches.map((batch) => batch.sheetName || batch.fileName),
    selectedSheet: batches.length === 1 ? batches[0].sheetName || batches[0].fileName : HISTORY_SHEET_NAME,
    requiresSheetSelection: false,
    headerRowIndex: latestBatch.header_row_index,
    mappings: parseJson<ColumnMapping[]>(latestBatch.mappings_json, []),
    missingFields: parseJson<FieldKey[]>(latestBatch.missing_fields_json, []),
    records,
    ignoredRows: batchRows.reduce((sum, row) => sum + row.ignored_rows, 0),
    warnings: [
      `已从本地数据库加载 ${batches.length} 个导入批次。`,
      ...parseJson<string[]>(latestBatch.warnings_json, []),
    ],
  }

  return { batches, parseResult }
}

export { HISTORY_FILE_NAME }
