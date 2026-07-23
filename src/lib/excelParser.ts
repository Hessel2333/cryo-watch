import { read, utils } from "xlsx"
import type {
  ColumnMapping,
  CryogenRecord,
  CryogenType,
  DataIssue,
  FieldKey,
  ParseResult,
} from "@/types/cryogen"

type HeaderRule = {
  aliases: string[]
  keywords: string[]
  reject?: string[]
}

const FIELD_RULES: Record<FieldKey, HeaderRule> = {
  type: { aliases: ["类型", "补充类型", "介质类型"], keywords: ["类型"] },
  date: { aliases: ["日期", "记录日期", "补充日期"], keywords: ["日期"] },
  startTime: { aliases: ["开始时间", "起始时间"], keywords: ["开始", "时间"] },
  endTime: { aliases: ["结束时间", "完成时间"], keywords: ["结束", "时间"] },
  durationMinutes: { aliases: ["耗时", "耗时分钟", "持续时间"], keywords: ["耗时"] },
  beforePercent: { aliases: ["补充前", "补液前", "灌装前"], keywords: ["补充", "前"] },
  afterPercent: {
    aliases: ["补充后", "补液后", "灌装后"],
    keywords: ["补充", "后"],
    reject: ["稳定"],
  },
  stableAfterPercent: { aliases: ["稳定后", "补充稳定后"], keywords: ["稳定", "后"] },
  refillAmountPercent: {
    aliases: ["补充量", "增加量", "补液量"],
    keywords: ["补充", "量"],
    reject: ["速度"],
  },
  refillRate: { aliases: ["补充速度", "补液速度", "灌装速度"], keywords: ["补充", "速度"] },
  heliumPercent: {
    aliases: ["液氦", "液氦含量", "液氦百分比", "he", "helevel"],
    keywords: ["液氦"],
    reject: ["补充前", "补充后", "稳定后"],
  },
  operator: { aliases: ["操作人员", "操作人", "维护人"], keywords: ["操作", "人员"] },
  temperature: { aliases: ["温度", "环境温度"], keywords: ["温度"] },
  humidity: { aliases: ["湿度", "环境湿度"], keywords: ["湿度"] },
  compressorSeconds: {
    aliases: ["空压机充气时间", "充气时间"],
    keywords: ["空压机", "时间"],
  },
  magnetSuspension: {
    aliases: ["补充后磁体悬浮", "磁体悬浮"],
    keywords: ["磁体", "悬浮"],
  },
  remark: { aliases: ["备注", "说明", "备注信息"], keywords: ["备注"] },
}

const FIELDS = Object.keys(FIELD_RULES) as FieldKey[]
const PLACEHOLDERS = new Set(["", "/", "-", "—", "--", "无", "n/a", "na", "null"])
const HUMIDITY_LOW_THRESHOLD = 20

export function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s()（）％%/\\_\-—:：]+/g, "")
    .trim()
}

function scoreHeader(header: string, rule: HeaderRule): { score: number; matchedBy: "exact" | "keyword" } | null {
  if (!header) return null
  if (rule.reject?.some((term) => header.includes(normalizeHeader(term)))) return null
  const aliases = rule.aliases.map(normalizeHeader)
  if (aliases.includes(header)) return { score: 1, matchedBy: "exact" }
  const alias = aliases.find((candidate) => header.includes(candidate) || candidate.includes(header))
  if (alias && Math.min(alias.length, header.length) >= 2) return { score: 0.82, matchedBy: "keyword" }
  const keywords = rule.keywords.map(normalizeHeader)
  if (keywords.every((keyword) => header.includes(keyword))) {
    return { score: 0.68 + Math.min(keywords.length * 0.04, 0.12), matchedBy: "keyword" }
  }
  return null
}

function mapHeaderRow(row: unknown[]): ColumnMapping[] {
  const normalized = row.map(normalizeHeader)
  const mappings: ColumnMapping[] = []

  for (const field of FIELDS) {
    const candidates = normalized
      .map((header, columnIndex) => {
        const match = scoreHeader(header, FIELD_RULES[field])
        return match ? { header, columnIndex, ...match } : null
      })
      .filter(Boolean) as Array<{ header: string; columnIndex: number; score: number; matchedBy: "exact" | "keyword" }>
    candidates.sort((a, b) => b.score - a.score)
    const best = candidates[0]
    const second = candidates[1]
    if (!best || (second && Math.abs(best.score - second.score) < 0.03)) continue
    mappings.push({
      field,
      sourceHeader: String(row[best.columnIndex] ?? ""),
      columnIndex: best.columnIndex,
      confidence: best.score,
      matchedBy: best.matchedBy,
    })
  }

  return mappings
}

function findHeader(rows: unknown[][]): { rowIndex: number; mappings: ColumnMapping[] } | null {
  let best: { rowIndex: number; mappings: ColumnMapping[]; score: number } | null = null
  for (const [rowIndex, row] of rows.slice(0, 20).entries()) {
    const mappings = mapHeaderRow(row)
    const fields = new Set(mappings.map((mapping) => mapping.field))
    let score = mappings.length
    if (fields.has("date")) score += 4
    if (fields.has("type")) score += 2
    if (fields.has("heliumPercent")) score += 2
    if (fields.has("beforePercent") && (fields.has("afterPercent") || fields.has("stableAfterPercent"))) score += 2
    if (!best || score > best.score) best = { rowIndex, mappings, score }
  }
  return best && best.score >= 6 ? best : null
}

function isPlaceholder(value: unknown): boolean {
  if (value === null || value === undefined) return true
  return PLACEHOLDERS.has(String(value).trim().toLowerCase())
}

function parseNumberValue(value: unknown): { value: number | null; invalid: boolean } {
  if (isPlaceholder(value)) return { value: null, invalid: false }
  if (typeof value === "number") return { value: Number.isFinite(value) ? value : null, invalid: !Number.isFinite(value) }
  const normalized = String(value).replace(/[,%％\s]/g, "")
  const parsed = Number(normalized)
  return { value: Number.isFinite(parsed) ? parsed : null, invalid: !Number.isFinite(parsed) }
}

function parseHumidityValue(value: unknown): { value: number | null; invalid: boolean } {
  if (String(value ?? "").trim().toLowerCase() === "lo") {
    return { value: HUMIDITY_LOW_THRESHOLD, invalid: false }
  }
  return parseNumberValue(value)
}

function parseText(value: unknown): string | null {
  if (isPlaceholder(value)) return null
  return String(value).trim()
}

function parseDateValue(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const utc = new Date(Date.UTC(1899, 11, 30) + value * 86_400_000)
    return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
  }
  if (isPlaceholder(value)) return null
  const text = String(value).trim()
  const match = text.match(/^(\d{4})[./\-年](\d{1,2})[./\-月](\d{1,2})日?$/)
  if (!match) return null
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function parseTimeValue(value: unknown): number | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.getHours() * 60 + value.getMinutes()
  if (typeof value === "number" && Number.isFinite(value)) return Math.round((value % 1) * 1440 * 1000) / 1000
  if (isPlaceholder(value)) return null
  const match = String(value).trim().match(/^(\d{1,2}):(\d{1,2})(?::\d{1,2})?$/)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return hours * 60 + minutes
}

function parseCryogenType(value: unknown): CryogenType {
  const text = normalizeHeader(value)
  if (text.includes("液氦") || text === "氦" || text === "he") return "helium"
  if (text.includes("液氮") || text === "氮" || text === "n2") return "nitrogen"
  return "unknown"
}

function issue(
  rowIndex: number,
  code: string,
  message: string,
  severity: DataIssue["severity"],
  excludedFromAnalysis: boolean,
  field?: FieldKey,
  rawValue?: unknown,
): DataIssue {
  return {
    id: `row-${rowIndex}-${code}`,
    code,
    field,
    severity,
    message,
    rawValue,
    excludedFromAnalysis,
  }
}

function isBlankRow(row: unknown[]): boolean {
  return row.every(isPlaceholder)
}

export function parseCryogenWorkbook(buffer: ArrayBuffer, selectedSheet?: string): ParseResult {
  const workbook = read(new Uint8Array(buffer), {
    type: "array",
    cellDates: true,
    dense: true,
    UTC: false,
  })
  const sheetNames = workbook.SheetNames
  const targetSheet = selectedSheet ?? sheetNames.find((name) => name.trim() === "补充记录") ?? null

  if (!targetSheet) {
    return {
      sheetNames,
      selectedSheet: null,
      requiresSheetSelection: true,
      headerRowIndex: null,
      mappings: [],
      missingFields: FIELDS,
      records: [],
      ignoredRows: 0,
      warnings: ["未找到【补充记录】工作表，请选择需要解析的工作表。"],
    }
  }
  if (!sheetNames.includes(targetSheet)) throw new Error(`工作表“${targetSheet}”不存在。`)

  const sheet = workbook.Sheets[targetSheet]
  const rows = utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: false,
  })
  const header = findHeader(rows)
  if (!header) {
    return {
      sheetNames,
      selectedSheet: targetSheet,
      requiresSheetSelection: false,
      headerRowIndex: null,
      mappings: [],
      missingFields: FIELDS,
      records: [],
      ignoredRows: Math.max(rows.length - 1, 0),
      warnings: ["无法可靠识别表头，请检查日期、类型和补充字段。"],
    }
  }

  const headerValues = rows[header.rowIndex]
  const mappingMap = new Map(header.mappings.map((mapping) => [mapping.field, mapping]))
  const missingFields = FIELDS.filter((field) => !mappingMap.has(field))
  const dataRows = rows.slice(header.rowIndex + 1)
  const records: CryogenRecord[] = []
  let ignoredRows = header.rowIndex

  dataRows.forEach((row, index) => {
    const rowIndex = header.rowIndex + index + 2
    if (isBlankRow(row)) {
      ignoredRows += 1
      return
    }
    const raw: Record<string, unknown> = {}
    row.forEach((value, columnIndex) => {
      raw[String(headerValues[columnIndex] ?? `列${columnIndex + 1}`)] = value
    })
    const get = (field: FieldKey) => {
      const mapping = mappingMap.get(field)
      return mapping ? row[mapping.columnIndex] : null
    }
    const issues: DataIssue[] = []
    const date = parseDateValue(get("date"))
    const cryogenType = parseCryogenType(get("type"))
    const startTimeMinutes = parseTimeValue(get("startTime"))
    const endTimeMinutes = parseTimeValue(get("endTime"))

    const numericFields: Array<[FieldKey, ReturnType<typeof parseNumberValue>]> = [
      ["durationMinutes", parseNumberValue(get("durationMinutes"))],
      ["beforePercent", parseNumberValue(get("beforePercent"))],
      ["afterPercent", parseNumberValue(get("afterPercent"))],
      ["stableAfterPercent", parseNumberValue(get("stableAfterPercent"))],
      ["refillAmountPercent", parseNumberValue(get("refillAmountPercent"))],
      ["refillRate", parseNumberValue(get("refillRate"))],
      ["heliumPercent", parseNumberValue(get("heliumPercent"))],
      ["temperature", parseNumberValue(get("temperature"))],
      ["humidity", parseHumidityValue(get("humidity"))],
      ["compressorSeconds", parseNumberValue(get("compressorSeconds"))],
    ]
    const parsed = Object.fromEntries(numericFields.map(([field, result]) => [field, result.value])) as Record<
      FieldKey,
      number | null
    >
    numericFields.forEach(([field, result]) => {
      if (result.invalid) {
        issues.push(issue(rowIndex, `invalid-${field}`, "字段不是可识别的数值。", "warning", true, field, get(field)))
      }
    })

    if (!date) issues.push(issue(rowIndex, "missing-date", "日期缺失或无法识别。", "critical", true, "date", get("date")))
    if (cryogenType === "unknown") {
      issues.push(issue(rowIndex, "unknown-type", "无法识别液体类型。", "warning", true, "type", get("type")))
    }
    if (startTimeMinutes !== null && endTimeMinutes !== null && endTimeMinutes < startTimeMinutes) {
      issues.push(issue(rowIndex, "reversed-time", "结束时间早于开始时间。", "critical", true, "endTime", get("endTime")))
    }
    if (parsed.durationMinutes !== null && parsed.durationMinutes < 0) {
      issues.push(
        issue(rowIndex, "negative-duration", "耗时为负数。", "critical", true, "durationMinutes", get("durationMinutes")),
      )
    }
    if (parsed.refillAmountPercent !== null && parsed.refillAmountPercent < 0) {
      issues.push(
        issue(rowIndex, "negative-refill", "补充量为负数。", "critical", true, "refillAmountPercent", get("refillAmountPercent")),
      )
    }
    const levelFields: FieldKey[] = ["beforePercent", "afterPercent", "stableAfterPercent", "heliumPercent"]
    levelFields.forEach((field) => {
      const value = parsed[field]
      if (value !== null && (value < 0 || value > 120)) {
        issues.push(issue(rowIndex, `range-${field}`, "液位超出 0-120% 合理范围。", "critical", true, field, get(field)))
        parsed[field] = null
      }
    })
    if (cryogenType !== "unknown") {
      if (parsed.beforePercent === null) {
        issues.push(issue(rowIndex, "missing-before", "补充前液位缺失。", "warning", true, "beforePercent"))
      }
      if (parsed.afterPercent === null && parsed.stableAfterPercent === null) {
        issues.push(issue(rowIndex, "missing-after", "补充后及稳定后液位均缺失。", "critical", true, "afterPercent"))
      }
    }
    if (cryogenType === "nitrogen" && parsed.heliumPercent === null) {
      issues.push(issue(rowIndex, "missing-helium-observation", "液氦观测值缺失。", "info", true, "heliumPercent"))
    }

    records.push({
      id: `row-${rowIndex}`,
      rowIndex,
      originalOrder: index,
      cryogenType,
      date,
      startTimeMinutes,
      endTimeMinutes,
      durationMinutes: parsed.durationMinutes,
      beforePercent: parsed.beforePercent,
      afterPercent: parsed.afterPercent,
      stableAfterPercent: parsed.stableAfterPercent,
      refillAmountPercent: parsed.refillAmountPercent,
      refillRate: parsed.refillRate,
      heliumPercent: parsed.heliumPercent,
      operator: parseText(get("operator")),
      temperature: parsed.temperature,
      humidity: parsed.humidity,
      compressorSeconds: parsed.compressorSeconds,
      magnetSuspension: parseText(get("magnetSuspension")),
      remark: parseText(get("remark")),
      raw,
      issues,
    })
  })

  let previousTimestamp: number | null = null
  records.forEach((record) => {
    if (!record.date) return
    const timestamp = record.date.getTime() + (record.startTimeMinutes ?? 0) * 60_000
    if (previousTimestamp !== null && timestamp < previousTimestamp) {
      record.issues.push(issue(record.rowIndex, "record-order", "相邻记录时间倒序。", "warning", false, "date"))
    }
    previousTimestamp = timestamp
  })

  records.sort((a, b) => {
    const aTime = a.date ? a.date.getTime() + (a.startTimeMinutes ?? 0) * 60_000 : Number.POSITIVE_INFINITY
    const bTime = b.date ? b.date.getTime() + (b.startTimeMinutes ?? 0) * 60_000 : Number.POSITIVE_INFINITY
    return aTime - bTime || a.originalOrder - b.originalOrder
  })

  const warnings: string[] = []
  if (missingFields.includes("date")) warnings.push("未识别日期列，无法生成时间趋势。")
  if (missingFields.includes("type")) warnings.push("未识别类型列，将仅使用直接液位观测。")
  if (missingFields.includes("heliumPercent")) warnings.push("未识别液氦观测列，液氦分析可能不完整。")

  return {
    sheetNames,
    selectedSheet: targetSheet,
    requiresSheetSelection: false,
    headerRowIndex: header.rowIndex + 1,
    mappings: header.mappings,
    missingFields,
    records,
    ignoredRows,
    warnings,
  }
}
