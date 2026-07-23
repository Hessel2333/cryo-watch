export type CryogenType = "helium" | "nitrogen" | "unknown"
export type IssueSeverity = "info" | "warning" | "critical"
export type AnomalySeverity = "提示" | "警告" | "严重"
export type AnomalyCategory = "液氦" | "液氮" | "记录问题"

export type FieldKey =
  | "type"
  | "date"
  | "startTime"
  | "endTime"
  | "durationMinutes"
  | "beforePercent"
  | "afterPercent"
  | "stableAfterPercent"
  | "refillAmountPercent"
  | "refillRate"
  | "heliumPercent"
  | "operator"
  | "temperature"
  | "humidity"
  | "compressorSeconds"
  | "magnetSuspension"
  | "remark"

export interface ColumnMapping {
  field: FieldKey
  sourceHeader: string
  columnIndex: number
  confidence: number
  matchedBy: "exact" | "keyword"
}

export interface DataIssue {
  id: string
  code: string
  field?: FieldKey
  severity: IssueSeverity
  message: string
  rawValue?: unknown
  excludedFromAnalysis: boolean
}

export interface CryogenRecord {
  id: string
  rowIndex: number
  originalOrder: number
  cryogenType: CryogenType
  date: Date | null
  startTimeMinutes: number | null
  endTimeMinutes: number | null
  durationMinutes: number | null
  beforePercent: number | null
  afterPercent: number | null
  stableAfterPercent: number | null
  refillAmountPercent: number | null
  refillRate: number | null
  heliumPercent: number | null
  operator: string | null
  temperature: number | null
  humidity: number | null
  compressorSeconds: number | null
  magnetSuspension: string | null
  remark: string | null
  raw: Record<string, unknown>
  issues: DataIssue[]
}

export interface ParseResult {
  fileName?: string
  sheetNames: string[]
  selectedSheet: string | null
  requiresSheetSelection: boolean
  headerRowIndex: number | null
  mappings: ColumnMapping[]
  missingFields: FieldKey[]
  records: CryogenRecord[]
  ignoredRows: number
  warnings: string[]
}

export type LevelPhase = "observed" | "before-refill" | "after-refill"

export interface LevelPoint {
  id: string
  cryogen: Exclude<CryogenType, "unknown">
  date: Date
  timestamp: number
  value: number
  phase: LevelPhase
  rowIndex: number
  recordId: string
}

export interface ConsumptionSegment {
  id: string
  cryogen: Exclude<CryogenType, "unknown">
  startDate: Date
  endDate: Date
  days: number
  startValue: number
  endValue: number
  delta: number
  dailyLoss: number
  weeklyLoss: number
  startRowIndex: number
  endRowIndex: number
  isRefillSegment: boolean
}

export interface CyclePoint {
  date: Date
  day: number
  level: number
  loss: number
  rowIndex: number
}

export interface HeliumCycle {
  cycleId: string
  startDate: Date
  endDate: Date
  startLevel: number
  endLevel: number
  durationDays: number
  totalLoss: number
  dailyLoss: number
  weeklyLoss: number
  status: "完整" | "进行中"
  startRowIndex: number
  endRowIndex: number
  points: CyclePoint[]
}

export interface NitrogenCycle {
  cycleId: string
  startDate: Date
  endDate: Date
  startLevel: number
  endLevel: number
  durationDays: number
  dailyLoss: number
  weeklyLoss: number
  refillIntervalDays: number
  beforeRefillLevel: number
  afterRefillLevel: number | null
  lowBefore: boolean
  underfilled: boolean
  startRowIndex: number
  endRowIndex: number
}

export interface ControlPoint {
  id: string
  date: Date
  rowIndex: number
  weeklyLoss: number
  needsReview: boolean
}

export interface ControlChartData {
  mean: number | null
  standardDeviation: number | null
  warningLimit: number | null
  median: number | null
  points: ControlPoint[]
}

export interface Anomaly {
  id: string
  severity: AnomalySeverity
  category: AnomalyCategory
  date: Date | null
  rowIndex: number | null
  rawValue: string
  reason: string
  action: string
  excludedFromAnalysis: boolean
  recordId?: string
}

export interface ForecastResult {
  date: Date | null
  basis: string
  status: "ok" | "due" | "uncertain" | "unavailable"
}

export interface DashboardMetrics {
  latestRecordDate: Date | null
  currentHelium: number | null
  currentNitrogen: number | null
  currentNitrogenUncertain: boolean
  heliumAverageDailyLoss: number | null
  heliumAverageWeeklyLoss: number | null
  nitrogenAverageDailyLoss: number | null
  nitrogenAverageWeeklyLoss: number | null
  heliumForecast: ForecastResult
  nitrogenForecast: ForecastResult
  anomalyCount: number
}

export type DimensionFilter = "all" | "helium" | "nitrogen"
export type CalendarDayType = "工作日" | "周末" | "法定节假日"

export interface OperatorStat {
  name: string
  participationCount: number
  heliumCount: number
  nitrogenCount: number
  averageDuration: number | null
  averageRefillRate: number | null
  averageRefillAmount: number | null
  averageBeforeLevel: number | null
  averageAfterLevel: number | null
}

export interface WeekdayStat {
  weekday: number
  label: string
  count: number
  heliumCount: number
  nitrogenCount: number
  averageBeforeLevel: number | null
}

export interface CalendarDayStat {
  type: CalendarDayType
  count: number
  heliumCount: number
  nitrogenCount: number
}

export interface HourlyStat {
  hour: number
  label: string
  count: number
}

export interface WeekHourCell {
  weekday: number
  hour: number
  count: number
}

export interface HistogramBin {
  label: string
  min: number
  max: number
  count: number
}

export interface EnvironmentPoint {
  id: string
  date: Date
  timestamp: number
  rowIndex: number
  temperature: number | null
  humidity: number | null
  refillRate: number | null
}

export interface RefillProcessPoint {
  id: string
  date: Date
  timestamp: number
  rowIndex: number
  cryogen: Exclude<CryogenType, "unknown">
  operator: string | null
  beforeLevel: number | null
  afterLevel: number | null
  durationMinutes: number | null
  refillAmount: number | null
  refillRate: number | null
  temperature: number | null
  humidity: number | null
}

export interface DimensionSlice {
  recordCount: number
  operatorStats: OperatorStat[]
  weekdayStats: WeekdayStat[]
  calendarStats: CalendarDayStat[]
  hourlyStats: HourlyStat[]
  weekHourCells: WeekHourCell[]
  environmentPoints: EnvironmentPoint[]
  temperatureHistogram: HistogramBin[]
  humidityHistogram: HistogramBin[]
  refillPoints: RefillProcessPoint[]
  beforeHistogram: HistogramBin[]
  afterHistogram: HistogramBin[]
  refillRateHistogram: HistogramBin[]
  metrics: {
    topOperator: string | null
    busiestWeekday: string | null
    peakHour: number | null
    averageRefillRate: number | null
    environmentCoverage: number
  }
}

export interface DimensionAnalysis {
  all: DimensionSlice
  helium: DimensionSlice
  nitrogen: DimensionSlice
  holidayCoverageYears: number[]
  uncoveredYears: number[]
}

export interface AnalysisConfig {
  levelMin: number
  levelMax: number
  heliumRefillJump: number
  heliumWeeklyAbsoluteLimit: number
  heliumLowInfo: number
  heliumLowWarning: number
  heliumLowCritical: number
  nitrogenLowBefore: number
  nitrogenUnderfilled: number
  sigmaMultiplier: number
  consecutiveMedianMultiplier: number
  heliumForecastFallbackThreshold: number
}

export interface AnalysisResult {
  records: CryogenRecord[]
  heliumPoints: LevelPoint[]
  nitrogenPoints: LevelPoint[]
  heliumSegments: ConsumptionSegment[]
  nitrogenSegments: ConsumptionSegment[]
  heliumCycles: HeliumCycle[]
  nitrogenCycles: NitrogenCycle[]
  heliumControl: ControlChartData
  nitrogenControl: ControlChartData
  anomalies: Anomaly[]
  metrics: DashboardMetrics
  dimensions: DimensionAnalysis
  dataQuality: {
    validRecords: number
    ignoredRows: number
    recognizedFields: number
    missingFields: FieldKey[]
    issueCount: number
  }
  source: Pick<ParseResult, "selectedSheet" | "mappings" | "missingFields" | "ignoredRows">
}

export const DEFAULT_ANALYSIS_CONFIG: AnalysisConfig = {
  levelMin: 0,
  levelMax: 120,
  heliumRefillJump: 20,
  heliumWeeklyAbsoluteLimit: 3.5,
  heliumLowInfo: 50,
  heliumLowWarning: 45,
  heliumLowCritical: 40,
  nitrogenLowBefore: 30,
  nitrogenUnderfilled: 90,
  sigmaMultiplier: 2,
  consecutiveMedianMultiplier: 1.2,
  heliumForecastFallbackThreshold: 45,
}
