import { expect, test } from "@playwright/test"
import { existsSync } from "node:fs"
import { resolve } from "node:path"

const workbookPath = resolve(process.cwd(), "液氦液氮补充记录.xlsx")
test.skip(!existsSync(workbookPath), "需要未提交的本地测试工作簿")
const screenshotDir = process.env.CRYOWATCH_SCREENSHOT_DIR ?? resolve(process.cwd(), "test-results", "screenshots")

test("explores the multidimensional analysis without runtime errors", async ({ page }) => {
  test.setTimeout(60_000)
  const consoleErrors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("404 (Not Found)")) consoleErrors.push(message.text())
  })

  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto("/")
  await expect(page).toHaveTitle(/CryoWatch/)
  await page.locator('input[type="file"]').setInputFiles(workbookPath)
  await page.getByRole("link", { name: "多维分析" }).click()
  await expect(page.getByRole("heading", { name: "多维运行分析" })).toBeVisible()
  await expect(page.getByLabel("分析范围")).toContainText("仅液氮")

  await expect(page.getByRole("img", { name: /按周一到周日统计/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /工作日、普通周末和中国法定节假日/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /星期与开始小时组合/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /开始时间所在小时/ })).toBeVisible()
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-dimensions-schedule-1440.png"), fullPage: false })

  await page.getByRole("tab", { name: "操作人员" }).click()
  const participationChart = page.getByRole("img", { name: /操作人员参与次数/ })
  await expect(participationChart).toBeVisible()
  await expect(page.getByRole("img", { name: /平均补充速度/ })).toBeVisible()
  const firstOperator = page.locator('tbody a[href^="#/people/"]').first()
  await expect(firstOperator).toBeVisible()
  const operatorName = (await firstOperator.innerText()).trim()

  await participationChart.getByText(operatorName, { exact: true }).click()
  await expect(page.getByRole("heading", { name: `${operatorName}的操作分析` })).toBeVisible()
  await expect(page.getByRole("img", { name: /按日期统计的操作频率/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /在一周各日的参与次数/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /按开始小时统计/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /参与的液氦和液氮记录构成/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /补充耗时和速度趋势/ })).toBeVisible()
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-operator-detail-1440.png"), fullPage: false })
  await page.setViewportSize({ width: 390, height: 844 })
  const operatorPageDimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  expect(operatorPageDimensions.scrollWidth).toBeLessThanOrEqual(operatorPageDimensions.clientWidth + 1)
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-operator-detail-mobile-390.png"), fullPage: false })
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.getByRole("link", { name: "返回多维分析" }).click()
  await expect(page.getByRole("heading", { name: "多维运行分析" })).toBeVisible()

  await page.getByRole("tab", { name: "温湿度" }).click()
  await expect(page.getByRole("img", { name: /温度与相对湿度随日期变化/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /补充时温度直方图/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /补充时湿度直方图/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /温度与补充速度散点图/ })).toBeVisible()
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-dimensions-environment-1440.png"), fullPage: false })

  await page.getByRole("tab", { name: "补充过程" }).click()
  await expect(page.getByRole("img", { name: /有效补充速度随日期变化/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /补充速度直方图/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /比较补充前与补充后液位/ })).toBeVisible()
  await expect(page.getByRole("img", { name: /补充耗时与补充量散点图/ })).toBeVisible()

  await page.getByLabel("分析范围").click()
  await page.getByRole("option", { name: "全部补充记录" }).click()
  await expect(page.getByLabel("分析范围")).toContainText("全部补充记录")

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("tab", { name: "日历与时段" }).click()
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1)
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-dimensions-mobile-390.png"), fullPage: false })

  expect(consoleErrors).toEqual([])
})
