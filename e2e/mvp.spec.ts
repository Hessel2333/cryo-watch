import { expect, test } from "@playwright/test"
import { existsSync } from "node:fs"
import { resolve } from "node:path"

const workbookPath = resolve(process.cwd(), "液氦液氮补充记录.xlsx")
test.skip(!existsSync(workbookPath), "需要未提交的本地测试工作簿")

test("uploads the real workbook and exposes the complete analysis workflow", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "低温液体补充记录分析" })).toBeVisible()

  await page.locator('input[type="file"]').setInputFiles(workbookPath)
  await expect(page.getByRole("heading", { name: "低温液体运行总览" })).toBeVisible()
  await expect(page.getByText(/补充记录 · \d+ 条有效记录/)).toBeVisible()
  await expect(page.getByText("待确认", { exact: true }).first()).toBeVisible()
  await expect(page.getByRole("img", { name: /液氦与液氮液位随日期变化/ })).toBeVisible()

  await page.getByRole("link", { name: "液氦分析" }).click()
  await expect(page.getByRole("heading", { name: "液氦损耗分析" })).toBeVisible()
  await expect(page.getByRole("img", { name: /各液氦补充周期按补充后的天数对齐/ })).toBeVisible()
  await page.getByRole("tab", { name: "累计损失" }).click()
  await expect(page.getByRole("img", { name: /累计下降百分比/ })).toBeVisible()
  await page.getByRole("tab", { name: "周消耗率" }).click()
  await expect(page.getByRole("img", { name: /液氦相邻有效记录计算出的周下降控制图/ })).toBeVisible()
  await page.getByRole("tab", { name: "原始趋势" }).click()
  await expect(page.getByRole("img", { name: /液氦与液氮液位随日期变化/ })).toBeVisible()
  await expect(page.getByRole("cell", { name: "C06" })).toBeVisible()

  await page.getByRole("link", { name: "液氮分析" }).click()
  await expect(page.getByRole("heading", { name: "液氮消耗分析" })).toBeVisible()
  await expect(page.getByRole("img", { name: /液氦与液氮液位随日期变化/ })).toBeVisible()
  await page.getByRole("tab", { name: "周消耗率" }).click()
  await expect(page.getByRole("img", { name: /液氮相邻有效记录计算出的周下降控制图/ })).toBeVisible()
  await page.getByRole("tab", { name: "补充前分布" }).click()
  await expect(page.getByRole("img", { name: /液氮补充前液位分布/ })).toBeVisible()

  await page.getByRole("link", { name: "异常与复核" }).click()
  await expect(page.getByRole("heading", { name: "异常与复核" })).toBeVisible()
  await page.getByPlaceholder("搜索原因、动作或原始行号").fill("131")
  await expect(page.getByRole("cell", { name: "131" }).first()).toBeVisible()

  await page.getByRole("link", { name: "原始数据", exact: true }).click()
  await expect(page.getByRole("heading", { name: "原始数据" })).toBeVisible()
  await expect(page.getByText("查看清洗后的字段、原始行号和每一项数据问题。")).not.toBeVisible()
  await page.getByRole("button", { name: "关于原始数据" }).click()
  await expect(page.getByText("查看清洗后的字段、原始行号和每一项数据问题。")).toBeVisible()
  await page.keyboard.press("Escape")
  await page.getByPlaceholder("搜索日期、人员、备注、问题或行号").fill("131")
  await expect(page.getByRole("cell", { name: "131" }).first()).toBeVisible()

  const downloadPromise = page.waitForEvent("download")
  await page.getByRole("button", { name: /导出分析结果/ }).click()
  await page.getByRole("menuitem", { name: "完整分析 JSON" }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/完整分析\.json$/)
})
