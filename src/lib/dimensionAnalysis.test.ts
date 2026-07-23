import { describe, expect, it } from "vitest"
import { classifyChinaCalendarDay } from "@/lib/chinaHolidays"
import { buildDimensionAnalysis } from "@/lib/dimensionAnalysis"
import type { CryogenRecord } from "@/types/cryogen"

function record(overrides: Partial<CryogenRecord> & Pick<CryogenRecord, "id" | "date">): CryogenRecord {
  const { id, date, ...rest } = overrides
  return {
    id,
    rowIndex: Number(id.replace(/\D/g, "")) || 1,
    originalOrder: 0,
    cryogenType: "nitrogen",
    date,
    startTimeMinutes: 9 * 60,
    endTimeMinutes: 10 * 60,
    durationMinutes: 60,
    beforePercent: 40,
    afterPercent: 98,
    stableAfterPercent: 100,
    refillAmountPercent: 60,
    refillRate: 1,
    heliumPercent: 90,
    operator: "操作员甲",
    temperature: 24,
    humidity: 50,
    compressorSeconds: null,
    magnetSuspension: null,
    remark: null,
    raw: {},
    issues: [],
    ...rest,
  }
}

describe("buildDimensionAnalysis", () => {
  it("拆分协作人员并生成星期、时段和环境统计", () => {
    const result = buildDimensionAnalysis([
      record({ id: "row-1", date: new Date(2024, 9, 2), operator: "操作员甲、操作员乙", startTimeMinutes: 9 * 60 + 20 }),
      record({ id: "row-2", date: new Date(2024, 9, 12), operator: "操作员甲", startTimeMinutes: 15 * 60 }),
      record({ id: "row-3", date: new Date(2024, 9, 14), cryogenType: "helium", operator: "傅工", refillRate: -1 }),
    ])

    expect(result.all.operatorStats[0]).toMatchObject({ name: "操作员甲", participationCount: 2 })
    expect(result.nitrogen.weekdayStats.find((item) => item.label === "周三")?.count).toBe(1)
    expect(result.nitrogen.hourlyStats[9].count).toBe(1)
    expect(result.nitrogen.environmentPoints).toHaveLength(2)
    expect(result.helium.metrics.averageRefillRate).toBeNull()
    expect(result.all.temperatureHistogram.reduce((sum, bin) => sum + bin.count, 0)).toBe(3)
  })

  it("按国务院调休口径区分法定节假日和调休工作日", () => {
    expect(classifyChinaCalendarDay(new Date(2024, 9, 2))).toBe("法定节假日")
    expect(classifyChinaCalendarDay(new Date(2024, 9, 12))).toBe("工作日")
    expect(classifyChinaCalendarDay(new Date(2024, 9, 13))).toBe("周末")

    const result = buildDimensionAnalysis([
      record({ id: "row-1", date: new Date(2024, 9, 2) }),
      record({ id: "row-2", date: new Date(2024, 9, 12) }),
      record({ id: "row-3", date: new Date(2027, 0, 2) }),
    ])
    expect(result.all.calendarStats).toEqual([
      { type: "工作日", count: 1, heliumCount: 0, nitrogenCount: 1 },
      { type: "周末", count: 1, heliumCount: 0, nitrogenCount: 1 },
      { type: "法定节假日", count: 1, heliumCount: 0, nitrogenCount: 1 },
    ])
    expect(result.uncoveredYears).toEqual([2027])
  })
})
