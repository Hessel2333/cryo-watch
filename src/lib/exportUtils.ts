import { utils, write } from "xlsx"
import { invoke, isTauri } from "@tauri-apps/api/core"
import { formatDate, formatNumber } from "@/lib/dateUtils"
import type { AnalysisResult } from "@/types/cryogen"

export type ExportFormat = "xlsx" | "cleaned-csv" | "anomalies-csv" | "json"

function cleanedRows(result: AnalysisResult) {
  return result.records.map((record) => ({
    原始行号: record.rowIndex,
    日期: formatDate(record.date),
    类型: record.cryogenType === "helium" ? "液氦" : record.cryogenType === "nitrogen" ? "液氮" : "未识别",
    开始时间分钟: record.startTimeMinutes,
    结束时间分钟: record.endTimeMinutes,
    耗时分钟: record.durationMinutes,
    补充前百分比: record.beforePercent,
    补充后百分比: record.afterPercent,
    稳定后百分比: record.stableAfterPercent,
    补充量百分比: record.refillAmountPercent,
    补充速度: record.refillRate,
    液氦百分比: record.heliumPercent,
    操作人员: record.operator,
    温度: record.temperature,
    湿度: record.humidity,
    空压机充气秒数: record.compressorSeconds,
    磁体悬浮: record.magnetSuspension,
    备注: record.remark,
    数据问题: record.issues.map((issue) => issue.message).join("；"),
  }))
}

function heliumCycleRows(result: AnalysisResult) {
  return result.heliumCycles.map((cycle) => ({
    周期: cycle.cycleId,
    起始日期: formatDate(cycle.startDate),
    结束日期: formatDate(cycle.endDate),
    起始液位: Number(formatNumber(cycle.startLevel, 2)),
    结束液位: Number(formatNumber(cycle.endLevel, 2)),
    持续天数: Number(formatNumber(cycle.durationDays, 2)),
    总下降: Number(formatNumber(cycle.totalLoss, 2)),
    日均下降: Number(formatNumber(cycle.dailyLoss, 3)),
    周下降: Number(formatNumber(cycle.weeklyLoss, 3)),
    状态: cycle.status,
    起始行: cycle.startRowIndex,
    结束行: cycle.endRowIndex,
  }))
}

function nitrogenCycleRows(result: AnalysisResult) {
  return result.nitrogenCycles.map((cycle) => ({
    周期: cycle.cycleId,
    起始日期: formatDate(cycle.startDate),
    结束日期: formatDate(cycle.endDate),
    补充间隔天数: Number(formatNumber(cycle.refillIntervalDays, 2)),
    上次补充后液位: Number(formatNumber(cycle.startLevel, 2)),
    本次补充前液位: Number(formatNumber(cycle.beforeRefillLevel, 2)),
    本次补充后液位: cycle.afterRefillLevel,
    日均下降: Number(formatNumber(cycle.dailyLoss, 3)),
    周下降: Number(formatNumber(cycle.weeklyLoss, 3)),
    低液位: cycle.lowBefore ? "是" : "否",
    未补满: cycle.underfilled ? "是" : "否",
    起始行: cycle.startRowIndex,
    结束行: cycle.endRowIndex,
  }))
}

function anomalyRows(result: AnalysisResult) {
  return result.anomalies.map((anomaly) => ({
    等级: anomaly.severity,
    类型: anomaly.category,
    日期: formatDate(anomaly.date),
    原始行号: anomaly.rowIndex,
    原始值: anomaly.rawValue,
    判断原因: anomaly.reason,
    建议动作: anomaly.action,
    排除计算: anomaly.excludedFromAnalysis ? "是" : "否",
  }))
}

function operatorRows(result: AnalysisResult) {
  return result.dimensions.all.operatorStats.map((operator) => ({
    操作人员: operator.name,
    参与次数: operator.participationCount,
    液氦参与次数: operator.heliumCount,
    液氮参与次数: operator.nitrogenCount,
    平均耗时分钟: operator.averageDuration,
    平均补充速度: operator.averageRefillRate,
    平均补充量: operator.averageRefillAmount,
    平均补充前液位: operator.averageBeforeLevel,
    平均补充后液位: operator.averageAfterLevel,
  }))
}

function dateDimensionRows(result: AnalysisResult) {
  const slice = result.dimensions.all
  return [
    ...slice.weekdayStats.map((item) => ({
      分析维度: "星期",
      类别: item.label,
      总次数: item.count,
      液氦次数: item.heliumCount,
      液氮次数: item.nitrogenCount,
      平均补充前液位: item.averageBeforeLevel,
    })),
    ...slice.calendarStats.map((item) => ({
      分析维度: "工作日/节假日",
      类别: item.type,
      总次数: item.count,
      液氦次数: item.heliumCount,
      液氮次数: item.nitrogenCount,
      平均补充前液位: null,
    })),
  ]
}

function hourlyRows(result: AnalysisResult) {
  return result.dimensions.all.hourlyStats.map((item) => ({
    开始小时: item.hour,
    时段: item.label,
    补充次数: item.count,
  }))
}

function processRows(result: AnalysisResult) {
  return result.dimensions.all.refillPoints.map((point) => ({
    日期: formatDate(point.date),
    原始行号: point.rowIndex,
    类型: point.cryogen === "helium" ? "液氦" : "液氮",
    操作人员: point.operator,
    补充前液位: point.beforeLevel,
    补充后液位: point.afterLevel,
    耗时分钟: point.durationMinutes,
    补充量: point.refillAmount,
    补充速度: point.refillRate,
    温度: point.temperature,
    湿度: point.humidity,
  }))
}

export function exportAnalysis(result: AnalysisResult, format: ExportFormat): Blob {
  if (format === "json") {
    return new Blob([JSON.stringify(result, null, 2)], { type: "application/json;charset=utf-8" })
  }
  if (format === "cleaned-csv") {
    const csv = `\uFEFF${utils.sheet_to_csv(utils.json_to_sheet(cleanedRows(result)))}`
    return new Blob([csv], { type: "text/csv;charset=utf-8" })
  }
  if (format === "anomalies-csv") {
    const csv = `\uFEFF${utils.sheet_to_csv(utils.json_to_sheet(anomalyRows(result)))}`
    return new Blob([csv], { type: "text/csv;charset=utf-8" })
  }

  const workbook = utils.book_new()
  utils.book_append_sheet(workbook, utils.json_to_sheet(cleanedRows(result)), "清洗后数据")
  utils.book_append_sheet(workbook, utils.json_to_sheet(heliumCycleRows(result)), "液氦周期")
  utils.book_append_sheet(workbook, utils.json_to_sheet(nitrogenCycleRows(result)), "液氮周期")
  utils.book_append_sheet(workbook, utils.json_to_sheet(anomalyRows(result)), "异常列表")
  utils.book_append_sheet(workbook, utils.json_to_sheet(operatorRows(result)), "人员分析")
  utils.book_append_sheet(workbook, utils.json_to_sheet(dateDimensionRows(result)), "日期分析")
  utils.book_append_sheet(workbook, utils.json_to_sheet(hourlyRows(result)), "时段分析")
  utils.book_append_sheet(workbook, utils.json_to_sheet(processRows(result)), "环境与补充过程")
  const bytes = write(workbook, { type: "array", bookType: "xlsx" })
  return new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function saveBlob(blob: Blob, filename: string): Promise<"cancelled" | "downloaded" | "saved"> {
  if (!isTauri()) {
    downloadBlob(blob, filename)
    return "downloaded"
  }

  const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()))
  const saved = await invoke<boolean>("save_export_file", { defaultFileName: filename, bytes })
  return saved ? "saved" : "cancelled"
}

export function exportFilename(baseName: string, format: ExportFormat): string {
  const stem = baseName.replace(/\.[^.]+$/, "") || "CryoWatch"
  const suffix: Record<ExportFormat, string> = {
    xlsx: "分析结果.xlsx",
    "cleaned-csv": "清洗数据.csv",
    "anomalies-csv": "异常列表.csv",
    json: "完整分析.json",
  }
  return `${stem}-${suffix[format]}`
}
