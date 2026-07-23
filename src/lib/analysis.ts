import { addDays, daysBetween, withMinutes } from "@/lib/dateUtils"
import { buildDimensionAnalysis } from "@/lib/dimensionAnalysis"
import { mean, median, sampleStandardDeviation } from "@/lib/statistics"
import type {
  AnalysisConfig,
  AnalysisResult,
  Anomaly,
  AnomalyCategory,
  AnomalySeverity,
  ConsumptionSegment,
  ControlChartData,
  CryogenRecord,
  HeliumCycle,
  LevelPoint,
  NitrogenCycle,
  ParseResult,
} from "@/types/cryogen"
import { DEFAULT_ANALYSIS_CONFIG } from "@/types/cryogen"

function validPost(record: CryogenRecord): number | null {
  return record.stableAfterPercent ?? record.afterPercent
}

function recordTimestamp(record: CryogenRecord, phase: "start" | "end" = "start"): number | null {
  if (!record.date) return null
  const minutes = phase === "start" ? record.startTimeMinutes : (record.endTimeMinutes ?? record.startTimeMinutes)
  return withMinutes(record.date, minutes).getTime()
}

function buildLevelPoints(records: CryogenRecord[]): { helium: LevelPoint[]; nitrogen: LevelPoint[] } {
  const helium: LevelPoint[] = []
  const nitrogen: LevelPoint[] = []

  records.forEach((record) => {
    if (!record.date) return
    const start = recordTimestamp(record, "start")!
    const endCandidate = recordTimestamp(record, "end")!
    const end = endCandidate <= start ? start + 1 : endCandidate

    if (record.cryogenType === "helium") {
      if (record.beforePercent !== null) {
        helium.push({
          id: `${record.id}-he-before`,
          cryogen: "helium",
          date: new Date(start),
          timestamp: start,
          value: record.beforePercent,
          phase: "before-refill",
          rowIndex: record.rowIndex,
          recordId: record.id,
        })
      }
      const post = validPost(record) ?? record.heliumPercent
      if (post !== null) {
        helium.push({
          id: `${record.id}-he-after`,
          cryogen: "helium",
          date: new Date(end),
          timestamp: end,
          value: post,
          phase: "after-refill",
          rowIndex: record.rowIndex,
          recordId: record.id,
        })
      }
    } else if (record.heliumPercent !== null) {
      helium.push({
        id: `${record.id}-he-observed`,
        cryogen: "helium",
        date: new Date(start),
        timestamp: start,
        value: record.heliumPercent,
        phase: "observed",
        rowIndex: record.rowIndex,
        recordId: record.id,
      })
    }

    if (record.cryogenType === "nitrogen") {
      if (record.beforePercent !== null) {
        nitrogen.push({
          id: `${record.id}-n2-before`,
          cryogen: "nitrogen",
          date: new Date(start),
          timestamp: start,
          value: record.beforePercent,
          phase: "before-refill",
          rowIndex: record.rowIndex,
          recordId: record.id,
        })
      }
      const post = validPost(record)
      if (post !== null) {
        nitrogen.push({
          id: `${record.id}-n2-after`,
          cryogen: "nitrogen",
          date: new Date(end),
          timestamp: end,
          value: post,
          phase: "after-refill",
          rowIndex: record.rowIndex,
          recordId: record.id,
        })
      }
    }
  })

  return {
    helium: helium.sort((a, b) => a.timestamp - b.timestamp),
    nitrogen: nitrogen.sort((a, b) => a.timestamp - b.timestamp),
  }
}

function buildAdjacentSegments(
  points: LevelPoint[],
  cryogen: "helium" | "nitrogen",
  refillJump: number,
): ConsumptionSegment[] {
  const segments: ConsumptionSegment[] = []
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    const days = daysBetween(previous.date, current.date)
    if (days <= 0) continue
    const delta = previous.value - current.value
    const isSameRecordRefill = previous.recordId === current.recordId && current.phase === "after-refill"
    const isRefillSegment = isSameRecordRefill || current.value - previous.value > refillJump
    segments.push({
      id: `${previous.id}-${current.id}`,
      cryogen,
      startDate: previous.date,
      endDate: current.date,
      days,
      startValue: previous.value,
      endValue: current.value,
      delta,
      dailyLoss: delta / days,
      weeklyLoss: (delta / days) * 7,
      startRowIndex: previous.rowIndex,
      endRowIndex: current.rowIndex,
      isRefillSegment,
    })
  }
  return segments
}

function buildNitrogenCycles(
  records: CryogenRecord[],
  config: AnalysisConfig,
): { cycles: NitrogenCycle[]; segments: ConsumptionSegment[] } {
  const events = records.filter(
    (record) => record.cryogenType === "nitrogen" && record.date && record.beforePercent !== null,
  )
  const cycles: NitrogenCycle[] = []
  const segments: ConsumptionSegment[] = []
  let previousCompleted: CryogenRecord | null = null

  events.forEach((current) => {
    if (previousCompleted?.date && current.date) {
      const startLevel = validPost(previousCompleted)!
      const endLevel = current.beforePercent!
      const startDate = withMinutes(previousCompleted.date, previousCompleted.endTimeMinutes ?? previousCompleted.startTimeMinutes)
      const endDate = withMinutes(current.date, current.startTimeMinutes)
      const durationDays = daysBetween(startDate, endDate)
      if (durationDays > 0) {
        const dailyLoss = (startLevel - endLevel) / durationDays
        const afterRefill = validPost(current)
        cycles.push({
          cycleId: `N${String(cycles.length + 1).padStart(3, "0")}`,
          startDate,
          endDate,
          startLevel,
          endLevel,
          durationDays,
          dailyLoss,
          weeklyLoss: dailyLoss * 7,
          refillIntervalDays: durationDays,
          beforeRefillLevel: endLevel,
          afterRefillLevel: afterRefill,
          lowBefore: endLevel < config.nitrogenLowBefore,
          underfilled: afterRefill !== null && afterRefill < config.nitrogenUnderfilled,
          startRowIndex: previousCompleted.rowIndex,
          endRowIndex: current.rowIndex,
        })
        segments.push({
          id: `${previousCompleted.id}-${current.id}-n2-loss`,
          cryogen: "nitrogen",
          startDate,
          endDate,
          days: durationDays,
          startValue: startLevel,
          endValue: endLevel,
          delta: startLevel - endLevel,
          dailyLoss,
          weeklyLoss: dailyLoss * 7,
          startRowIndex: previousCompleted.rowIndex,
          endRowIndex: current.rowIndex,
          isRefillSegment: false,
        })
      }
    }
    if (validPost(current) !== null) previousCompleted = current
  })

  return { cycles, segments }
}

function buildHeliumCycles(records: CryogenRecord[], points: LevelPoint[], config: AnalysisConfig): HeliumCycle[] {
  const recordMap = new Map(records.map((record) => [record.id, record]))
  const explicitStarts = records
    .filter((record) => record.cryogenType === "helium" && record.date && (validPost(record) ?? record.heliumPercent) !== null)
    .map((record) => {
      const timestamp = recordTimestamp(record, "end")!
      return {
        record,
        point: points.find((point) => point.recordId === record.id && point.phase === "after-refill") ?? {
          id: `${record.id}-fallback-start`,
          cryogen: "helium" as const,
          date: new Date(timestamp),
          timestamp,
          value: validPost(record) ?? record.heliumPercent!,
          phase: "after-refill" as const,
          rowIndex: record.rowIndex,
          recordId: record.id,
        },
      }
    })

  const starts = explicitStarts.length
    ? explicitStarts
    : points
        .filter((point, index) => index > 0 && point.value - points[index - 1].value > config.heliumRefillJump)
        .map((point) => ({ record: recordMap.get(point.recordId)!, point }))

  return starts.map((start, index) => {
    const nextStart = starts[index + 1]
    const nextRecord = nextStart?.record
    let endPoint: LevelPoint | undefined
    if (nextStart) {
      endPoint = points.find(
        (point) => point.recordId === nextStart.record.id && point.phase === "before-refill",
      )
      if (!endPoint) {
        endPoint = [...points].reverse().find((point) => point.timestamp < nextStart.point.timestamp)
      }
    } else {
      endPoint = [...points].reverse().find((point) => point.timestamp >= start.point.timestamp)
    }
    endPoint ??= start.point
    const endTimestamp = endPoint.timestamp
    const cyclePoints = points
      .filter((point) => point.timestamp >= start.point.timestamp && point.timestamp <= endTimestamp)
      .filter((point) => !(point.recordId === start.record.id && point.phase === "before-refill"))
    if (!cyclePoints.some((point) => point.id === start.point.id)) cyclePoints.unshift(start.point)
    const normalized = cyclePoints.map((point) => {
      const day = daysBetween(start.point.date, point.date)
      return {
        date: point.date,
        day: Math.round(day * 100) / 100,
        level: point.value,
        loss: start.point.value - point.value,
        rowIndex: point.rowIndex,
      }
    })
    const durationDays = Math.max(daysBetween(start.point.date, endPoint.date), 0)
    const totalLoss = start.point.value - endPoint.value
    const dailyLoss = durationDays > 0 ? totalLoss / durationDays : 0
    return {
      cycleId: `C${String(index + 1).padStart(2, "0")}`,
      startDate: start.point.date,
      endDate: endPoint.date,
      startLevel: start.point.value,
      endLevel: endPoint.value,
      durationDays,
      totalLoss,
      dailyLoss,
      weeklyLoss: dailyLoss * 7,
      status: nextRecord ? "完整" : "进行中",
      startRowIndex: start.point.rowIndex,
      endRowIndex: endPoint.rowIndex,
      points: normalized,
    }
  })
}

function buildControl(segments: ConsumptionSegment[], sigmaMultiplier: number): ControlChartData {
  const usable = segments.filter(
    (segment) => !segment.isRefillSegment && segment.dailyLoss >= 0 && Number.isFinite(segment.weeklyLoss),
  )
  const values = usable.map((segment) => segment.weeklyLoss)
  const average = mean(values)
  const deviation = sampleStandardDeviation(values)
  const warningLimit = average !== null && deviation !== null ? average + sigmaMultiplier * deviation : null
  return {
    mean: average,
    standardDeviation: deviation,
    warningLimit,
    median: median(values),
    points: usable.map((segment) => ({
      id: segment.id,
      date: segment.endDate,
      rowIndex: segment.endRowIndex,
      weeklyLoss: segment.weeklyLoss,
      needsReview: warningLimit !== null && segment.weeklyLoss > warningLimit,
    })),
  }
}

function severityFromIssue(severity: "info" | "warning" | "critical"): AnomalySeverity {
  if (severity === "critical") return "严重"
  if (severity === "warning") return "警告"
  return "提示"
}

function makeAnomaly(
  id: string,
  severity: AnomalySeverity,
  category: AnomalyCategory,
  date: Date | null,
  rowIndex: number | null,
  rawValue: string,
  reason: string,
  action: string,
  excludedFromAnalysis: boolean,
  recordId?: string,
): Anomaly {
  return { id, severity, category, date, rowIndex, rawValue, reason, action, excludedFromAnalysis, recordId }
}

function buildAnomalies(
  records: CryogenRecord[],
  heliumSegments: ConsumptionSegment[],
  nitrogenCycles: NitrogenCycle[],
  heliumControl: ControlChartData,
  nitrogenControl: ControlChartData,
  heliumPoints: LevelPoint[],
  config: AnalysisConfig,
): Anomaly[] {
  const anomalies: Anomaly[] = []
  const recordMap = new Map(records.map((record) => [record.rowIndex, record]))

  records.forEach((record) => {
    record.issues.forEach((dataIssue) => {
      anomalies.push(
        makeAnomaly(
          dataIssue.id,
          severityFromIssue(dataIssue.severity),
          "记录问题",
          record.date,
          record.rowIndex,
          String(dataIssue.rawValue ?? "-"),
          dataIssue.message,
          dataIssue.excludedFromAnalysis ? "核对原始记录，修正后重新上传。" : "确认记录顺序是否符合实际情况。",
          dataIssue.excludedFromAnalysis,
          record.id,
        ),
      )
    })
  })

  heliumControl.points.forEach((point) => {
    const reasons: string[] = []
    if (heliumControl.warningLimit !== null && point.weeklyLoss > heliumControl.warningLimit) {
      reasons.push(`周下降超过平均值 + ${config.sigmaMultiplier}σ`)
    }
    if (point.weeklyLoss > config.heliumWeeklyAbsoluteLimit) {
      reasons.push(`周下降超过 ${config.heliumWeeklyAbsoluteLimit.toFixed(1)}%`)
    }
    if (reasons.length) {
      const record = recordMap.get(point.rowIndex)
      anomalies.push(
        makeAnomaly(
          `he-rate-${point.id}`,
          "警告",
          "液氦",
          point.date,
          point.rowIndex,
          `${point.weeklyLoss.toFixed(2)}%/周`,
          reasons.join("；"),
          "复核液位记录、液氮状态及磁体运行情况。",
          false,
          record?.id,
        ),
      )
    }
  })

  const heMedian = heliumControl.median
  if (heMedian !== null) {
    const threshold = heMedian * config.consecutiveMedianMultiplier
    for (let index = 1; index < heliumControl.points.length; index += 1) {
      const previous = heliumControl.points[index - 1]
      const current = heliumControl.points[index]
      if (previous.weeklyLoss > threshold && current.weeklyLoss > threshold) {
        anomalies.push(
          makeAnomaly(
            `he-consecutive-${current.id}`,
            "警告",
            "液氦",
            current.date,
            current.rowIndex,
            `${previous.weeklyLoss.toFixed(2)} → ${current.weeklyLoss.toFixed(2)}%/周`,
            "连续两段液氦周下降超过历史中位数 20%。",
            "检查是否存在连续性热负荷变化或记录偏差。",
            false,
            recordMap.get(current.rowIndex)?.id,
          ),
        )
      }
      const endRecord = recordMap.get(current.rowIndex)
      if (
        endRecord?.cryogenType === "nitrogen" &&
        endRecord.beforePercent !== null &&
        endRecord.beforePercent < config.nitrogenLowBefore &&
        current.weeklyLoss > threshold
      ) {
        anomalies.push(
          makeAnomaly(
            `he-n2-cross-${current.id}`,
            "警告",
            "液氦",
            current.date,
            current.rowIndex,
            `氦 ${current.weeklyLoss.toFixed(2)}%/周；氮 ${endRecord.beforePercent.toFixed(1)}%`,
            "液氦下降偏快，同时液氮补充前处于低液位。",
            "优先核对液氮覆盖状态，并复测液氦液位。",
            false,
            endRecord.id,
          ),
        )
      }
    }
  }

  const currentHelium = heliumPoints.at(-1)
  if (currentHelium && currentHelium.value < config.heliumLowInfo) {
    const severity: AnomalySeverity =
      currentHelium.value < config.heliumLowCritical
        ? "严重"
        : currentHelium.value < config.heliumLowWarning
          ? "警告"
          : "提示"
    anomalies.push(
      makeAnomaly(
        "he-current-low",
        severity,
        "液氦",
        currentHelium.date,
        currentHelium.rowIndex,
        `${currentHelium.value.toFixed(1)}%`,
        `当前液氦低于 ${severity === "严重" ? "40" : severity === "警告" ? "45" : "50"}%。`,
        severity === "严重" ? "立即确认补氦安排并复测液位。" : "关注下降趋势并安排补充计划。",
        false,
        currentHelium.recordId,
      ),
    )
  }

  nitrogenCycles.forEach((cycle) => {
    if (cycle.lowBefore) {
      anomalies.push(
        makeAnomaly(
          `n2-low-${cycle.cycleId}`,
          "警告",
          "液氮",
          cycle.endDate,
          cycle.endRowIndex,
          `${cycle.beforeRefillLevel.toFixed(1)}%`,
          "补充前液氮低于 30%。",
          "缩短补氮间隔并确认液氮蒸发速度。",
          false,
          recordMap.get(cycle.endRowIndex)?.id,
        ),
      )
    }
    if (cycle.underfilled) {
      anomalies.push(
        makeAnomaly(
          `n2-underfilled-${cycle.cycleId}`,
          "警告",
          "液氮",
          cycle.endDate,
          cycle.endRowIndex,
          `${cycle.afterRefillLevel?.toFixed(1)}%`,
          "补充后稳定液位低于 90%，可能未补满。",
          "确认补充过程、排气状态和液位复测结果。",
          false,
          recordMap.get(cycle.endRowIndex)?.id,
        ),
      )
    }
  })

  nitrogenControl.points.forEach((point) => {
    if (nitrogenControl.warningLimit !== null && point.weeklyLoss > nitrogenControl.warningLimit) {
      anomalies.push(
        makeAnomaly(
          `n2-rate-${point.id}`,
          "警告",
          "液氮",
          point.date,
          point.rowIndex,
          `${point.weeklyLoss.toFixed(2)}%/周`,
          "液氮周消耗超过历史平均值 + 2σ。",
          "检查补充间隔、环境状态和杜瓦密封情况。",
          false,
          recordMap.get(point.rowIndex)?.id,
        ),
      )
    }
  })

  heliumSegments
    .filter((segment) => segment.isRefillSegment)
    .forEach((segment) => {
      const record = recordMap.get(segment.endRowIndex)
      if (record && record.cryogenType !== "helium") {
        anomalies.push(
          makeAnomaly(
            `he-unrecorded-jump-${segment.id}`,
            "提示",
            "液氦",
            segment.endDate,
            segment.endRowIndex,
            `${segment.startValue.toFixed(1)} → ${segment.endValue.toFixed(1)}%`,
            "液氦出现超过 20 个百分点的上升，但记录类型不是液氦补充。",
            "确认是否漏记补氦事件或液位读数有误。",
            true,
            record.id,
          ),
        )
      }
    })

  records.forEach((record) => {
    const post = validPost(record)
    if (record.cryogenType === "nitrogen" && record.beforePercent !== null && post !== null && post < record.beforePercent) {
      anomalies.push(
        makeAnomaly(
          `n2-reversed-level-${record.id}`,
          "严重",
          "液氮",
          record.date,
          record.rowIndex,
          `${record.beforePercent.toFixed(1)} → ${post.toFixed(1)}%`,
          "液氮补充后液位低于补充前，属于不合理跳变。",
          "核对补充前后列是否填反或测量是否异常。",
          true,
          record.id,
        ),
      )
    }
  })

  const severityRank: Record<AnomalySeverity, number> = { 严重: 0, 警告: 1, 提示: 2 }
  return anomalies.sort((a, b) => {
    const severity = severityRank[a.severity] - severityRank[b.severity]
    if (severity) return severity
    return (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0)
  })
}

export function analyzeCryogenRecords(
  parseResult: ParseResult,
  config: AnalysisConfig = DEFAULT_ANALYSIS_CONFIG,
): AnalysisResult {
  const records = parseResult.records
  const { helium: heliumPoints, nitrogen: nitrogenPoints } = buildLevelPoints(records)
  const heliumSegments = buildAdjacentSegments(heliumPoints, "helium", config.heliumRefillJump)
  const { cycles: nitrogenCycles, segments: nitrogenSegments } = buildNitrogenCycles(records, config)
  const heliumCycles = buildHeliumCycles(records, heliumPoints, config)
  const heliumControl = buildControl(heliumSegments, config.sigmaMultiplier)
  const nitrogenControl = buildControl(nitrogenSegments, config.sigmaMultiplier)
  const anomalies = buildAnomalies(
    records,
    heliumSegments,
    nitrogenCycles,
    heliumControl,
    nitrogenControl,
    heliumPoints,
    config,
  )

  const latestRecordDate = [...records].reverse().find((record) => record.date)?.date ?? null
  const currentHeliumPoint = heliumPoints.at(-1)
  const nitrogenEvents = records.filter((record) => record.cryogenType === "nitrogen" && record.date)
  const latestNitrogenEvent = nitrogenEvents.at(-1)
  const currentNitrogen = latestNitrogenEvent ? validPost(latestNitrogenEvent) : null
  const currentNitrogenUncertain = Boolean(latestNitrogenEvent && currentNitrogen === null)

  const validHeliumSegments = heliumSegments.filter(
    (segment) => !segment.isRefillSegment && segment.dailyLoss >= 0 && Number.isFinite(segment.dailyLoss),
  )
  const heliumAverageDailyLoss = mean(validHeliumSegments.map((segment) => segment.dailyLoss))
  const nitrogenAverageDailyLoss = mean(nitrogenSegments.filter((segment) => segment.dailyLoss >= 0).map((segment) => segment.dailyLoss))

  const heliumRefillBefore = records
    .filter((record) => record.cryogenType === "helium" && record.beforePercent !== null && record.beforePercent > 0)
    .map((record) => record.beforePercent!)
  const heliumThreshold = median(heliumRefillBefore) ?? config.heliumForecastFallbackThreshold
  let heliumForecastDate: Date | null = null
  let heliumForecastStatus: "ok" | "due" | "uncertain" | "unavailable" = "unavailable"
  if (currentHeliumPoint && heliumAverageDailyLoss && heliumAverageDailyLoss > 0) {
    if (currentHeliumPoint.value <= heliumThreshold) {
      heliumForecastDate = currentHeliumPoint.date
      heliumForecastStatus = "due"
    } else {
      heliumForecastDate = addDays(
        currentHeliumPoint.date,
        (currentHeliumPoint.value - heliumThreshold) / heliumAverageDailyLoss,
      )
      heliumForecastStatus = "ok"
    }
  }

  const completedNitrogenEvents = nitrogenEvents.filter((record) => validPost(record) !== null)
  const nitrogenIntervals: number[] = []
  for (let index = 1; index < completedNitrogenEvents.length; index += 1) {
    nitrogenIntervals.push(daysBetween(completedNitrogenEvents[index - 1].date!, completedNitrogenEvents[index].date!))
  }
  const medianNitrogenInterval = median(nitrogenIntervals)
  const lastCompletedNitrogen = completedNitrogenEvents.at(-1)
  const nitrogenForecastDate =
    lastCompletedNitrogen?.date && medianNitrogenInterval
      ? addDays(lastCompletedNitrogen.date, medianNitrogenInterval)
      : null
  const nitrogenForecastStatus = currentNitrogenUncertain
    ? "uncertain"
    : nitrogenForecastDate
      ? nitrogenForecastDate.getTime() < Date.now()
        ? "due"
        : "ok"
      : "unavailable"
  const dimensions = buildDimensionAnalysis(records)

  return {
    records,
    heliumPoints,
    nitrogenPoints,
    heliumSegments,
    nitrogenSegments,
    heliumCycles,
    nitrogenCycles,
    heliumControl,
    nitrogenControl,
    anomalies,
    metrics: {
      latestRecordDate,
      currentHelium: currentHeliumPoint?.value ?? null,
      currentNitrogen,
      currentNitrogenUncertain,
      heliumAverageDailyLoss,
      heliumAverageWeeklyLoss: heliumAverageDailyLoss === null ? null : heliumAverageDailyLoss * 7,
      nitrogenAverageDailyLoss,
      nitrogenAverageWeeklyLoss: nitrogenAverageDailyLoss === null ? null : nitrogenAverageDailyLoss * 7,
      heliumForecast: {
        date: heliumForecastDate,
        basis: `按历史平均日耗及 ${heliumThreshold.toFixed(1)}% 补氦阈值估算`,
        status: heliumForecastStatus,
      },
      nitrogenForecast: {
        date: nitrogenForecastDate,
        basis: medianNitrogenInterval
          ? `按历史补氮间隔中位数 ${medianNitrogenInterval.toFixed(1)} 天估算`
          : "有效补氮周期不足",
        status: nitrogenForecastStatus,
      },
      anomalyCount: anomalies.length,
    },
    dimensions,
    dataQuality: {
      validRecords: records.length,
      ignoredRows: parseResult.ignoredRows,
      recognizedFields: parseResult.mappings.length,
      missingFields: parseResult.missingFields,
      issueCount: records.reduce((sum, record) => sum + record.issues.length, 0),
    },
    source: {
      selectedSheet: parseResult.selectedSheet,
      mappings: parseResult.mappings,
      missingFields: parseResult.missingFields,
      ignoredRows: parseResult.ignoredRows,
    },
  }
}
