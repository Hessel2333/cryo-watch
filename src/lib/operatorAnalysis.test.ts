import { describe, expect, it } from "vitest"
import { buildOperatorDetailAnalysis } from "@/lib/operatorAnalysis"
import type { CryogenRecord } from "@/types/cryogen"

function record(overrides: Partial<CryogenRecord>): CryogenRecord {
  return {
    id: "row-1",
    rowIndex: 1,
    originalOrder: 0,
    cryogenType: "nitrogen",
    date: new Date(2026, 0, 5),
    startTimeMinutes: 14 * 60,
    endTimeMinutes: null,
    durationMinutes: 40,
    beforePercent: 30,
    afterPercent: 100,
    stableAfterPercent: null,
    refillAmountPercent: 70,
    refillRate: 1.75,
    heliumPercent: 80,
    operator: "操作员甲、操作员乙",
    temperature: null,
    humidity: null,
    compressorSeconds: null,
    magnetSuspension: null,
    remark: null,
    raw: {},
    issues: [],
    ...overrides,
  }
}

describe("buildOperatorDetailAnalysis", () => {
  it("协作记录计入每位人员并按天聚合", () => {
    const result = buildOperatorDetailAnalysis([
      record({ id: "row-1" }),
      record({ id: "row-2", rowIndex: 2, startTimeMinutes: 15 * 60 }),
      record({ id: "row-3", rowIndex: 3, operator: "其他人员" }),
    ], "操作员甲")

    expect(result.participationCount).toBe(2)
    expect(result.activeDays).toBe(1)
    expect(result.frequency).toEqual([{ date: "2026-01-05", count: 2 }])
    expect(result.weekdayCounts[0].count).toBe(2)
    expect(result.hourlyCounts[14].count).toBe(1)
    expect(result.hourlyCounts[15].count).toBe(1)
  })
})
