import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { utils, write } from "xlsx"
import { parseCryogenWorkbook } from "@/lib/excelParser"

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
}

function workbookBuffer(sheetName: string, rows: unknown[][]): ArrayBuffer {
  const workbook = utils.book_new()
  utils.book_append_sheet(workbook, utils.aoa_to_sheet(rows), sheetName)
  return write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer
}

describe("parseCryogenWorkbook", () => {
  it.skipIf(!existsSync(resolve(process.cwd(), "液氦液氮补充记录.xlsx")))("只读取本地私有工作簿中的补充记录", async () => {
    const file = await readFile(resolve(process.cwd(), "液氦液氮补充记录.xlsx"))
    const parsed = parseCryogenWorkbook(toArrayBuffer(file))

    expect(parsed.selectedSheet).toBe("补充记录")
    expect(parsed.records).toHaveLength(130)
    expect(parsed.records.filter((record) => record.cryogenType === "helium")).toHaveLength(6)
    expect(parsed.records.filter((record) => record.cryogenType === "nitrogen")).toHaveLength(124)
    expect(parsed.records.some((record) => record.rowIndex > 131)).toBe(false)
    expect(parsed.records.find((record) => record.rowIndex === 131)?.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(["reversed-time", "negative-duration", "negative-refill", "missing-after"]),
    )
  })

  it("缺少补充记录时要求用户选择工作表", () => {
    const buffer = workbookBuffer("其他记录", [
      ["记录日期", "补充类型", "补液前(%)", "补液后(%)", "液氦含量(%)"],
      ["2026-01-02", "液氮", "28%", "98%", "75%"],
    ])
    const pending = parseCryogenWorkbook(buffer)
    expect(pending.requiresSheetSelection).toBe(true)
    expect(pending.sheetNames).toEqual(["其他记录"])

    const parsed = parseCryogenWorkbook(buffer, "其他记录")
    expect(parsed.records).toHaveLength(1)
    expect(parsed.records[0]).toMatchObject({
      cryogenType: "nitrogen",
      beforePercent: 28,
      afterPercent: 98,
      heliumPercent: 75,
    })
  })

  it("越界值和负数不会进入对应分析字段", () => {
    const buffer = workbookBuffer("补充记录", [
      ["类型", "日期", "耗时(分钟)", "补充前(%)", "补充后(%)", "补充量(%)", "液氦（%）"],
      ["液氮", "2026/1/2", -10, -1, 140, -20, 121],
    ])
    const parsed = parseCryogenWorkbook(buffer)
    expect(parsed.records[0].beforePercent).toBeNull()
    expect(parsed.records[0].afterPercent).toBeNull()
    expect(parsed.records[0].heliumPercent).toBeNull()
    expect(parsed.records[0].issues.length).toBeGreaterThanOrEqual(5)
  })

  it("将湿度 Lo 识别为低于 20% 的有效观测", () => {
    const buffer = workbookBuffer("补充记录", [
      ["类型", "日期", "补充前(%)", "补充后(%)", "液氦（%）", "湿度"],
      ["液氮", "2026/1/2", 28, 98, 75, "Lo"],
    ])
    const parsed = parseCryogenWorkbook(buffer)

    expect(parsed.records[0].humidity).toBe(20)
    expect(parsed.records[0].raw.湿度).toBe("Lo")
    expect(parsed.records[0].issues.map((issue) => issue.code)).not.toContain("invalid-humidity")
  })
})
