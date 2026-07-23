import { describe, expect, it } from "vitest"
import { formatRawCellValue } from "@/lib/rawValueFormatter"

const context = {
  date: new Date(2025, 5, 9),
  startTimeMinutes: 13 * 60 + 20,
  endTimeMinutes: 14 * 60,
}

describe("formatRawCellValue", () => {
  it("分别格式化日期和时间", () => {
    expect(formatRawCellValue("日期", new Date(2025, 5, 9), context)).toBe("2025-06-09")
    expect(formatRawCellValue("开始时间", new Date(1899, 11, 31, 13, 20), context)).toBe("13:20")
    expect(formatRawCellValue("结束时间", new Date(1899, 11, 31, 14, 0), context)).toBe("14:00")
  })

  it("去除浮点误差和无意义尾零", () => {
    expect(formatRawCellValue("耗时(分钟)", 40.00000000000014, context)).toBe("40")
    expect(formatRawCellValue("补充速度(%/min)", 0.924999999999997, context)).toBe("0.925")
    expect(formatRawCellValue("补充前(%)", 63, context)).toBe("63")
  })
})
