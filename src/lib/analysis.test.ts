import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { read } from "xlsx"
import { analyzeCryogenRecords } from "@/lib/analysis"
import { parseCryogenWorkbook } from "@/lib/excelParser"
import { exportAnalysis } from "@/lib/exportUtils"

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
}

async function realAnalysis() {
  const file = await readFile(resolve(process.cwd(), "液氦液氮补充记录.xlsx"))
  const parsed = parseCryogenWorkbook(toArrayBuffer(file))
  return analyzeCryogenRecords(parsed)
}

const privateWorkbookAvailable = existsSync(resolve(process.cwd(), "液氦液氮补充记录.xlsx"))

describe.skipIf(!privateWorkbookAvailable)("analyzeCryogenRecords（私有工作簿集成测试）", () => {
  it("生成真实液氦周期、液氮周期和待确认状态", async () => {
    const result = await realAnalysis()
    expect(result.heliumCycles).toHaveLength(6)
    expect(result.heliumCycles.at(-1)?.status).toBe("进行中")
    expect(result.nitrogenCycles.length).toBeGreaterThan(120)
    expect(result.metrics.currentHelium).toBe(94)
    expect(result.metrics.currentNitrogen).toBeNull()
    expect(result.metrics.currentNitrogenUncertain).toBe(true)
    expect(result.metrics.heliumAverageDailyLoss).toBeGreaterThan(0)
    expect(result.anomalies.some((anomaly) => anomaly.id === "row-131-negative-duration")).toBe(true)
  })

  it("控制图只使用下降段并给出样本标准差", async () => {
    const result = await realAnalysis()
    expect(result.heliumControl.points.length).toBeGreaterThan(5)
    expect(result.heliumControl.mean).toBeGreaterThan(0)
    expect(result.heliumControl.standardDeviation).toBeGreaterThanOrEqual(0)
    expect(result.heliumControl.warningLimit).toBeGreaterThan(result.heliumControl.mean!)
  })

  it("导出 Excel 包含基础与多维分析工作表", async () => {
    const result = await realAnalysis()
    const blob = exportAnalysis(result, "xlsx")
    const workbook = read(await blob.arrayBuffer(), { type: "array" })
    expect(workbook.SheetNames).toEqual([
      "清洗后数据",
      "液氦周期",
      "液氮周期",
      "异常列表",
      "人员分析",
      "日期分析",
      "时段分析",
      "环境与补充过程",
    ])
  })
})
