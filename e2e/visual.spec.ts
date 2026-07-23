import { expect, test, type Page } from "@playwright/test"
import { existsSync } from "node:fs"
import { resolve } from "node:path"

const workbookPath = resolve(process.cwd(), "液氦液氮补充记录.xlsx")
test.skip(!existsSync(workbookPath), "需要未提交的本地测试工作簿")
const screenshotDir = process.env.CRYOWATCH_SCREENSHOT_DIR ?? resolve(process.cwd(), "test-results", "screenshots")

async function loadWorkbook(page: Page) {
  await page.locator('input[type="file"]').setInputFiles(workbookPath)
  await expect(page.getByRole("heading", { name: "低温液体运行总览" })).toBeVisible()
}

async function expectNoPageOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1)
}

test("matches the approved responsive dashboard direction", async ({ page }) => {
  test.setTimeout(60_000)
  const consoleErrors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("404 (Not Found)")) {
      consoleErrors.push(message.text())
    }
  })

  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "低温液体补充记录分析" })).toBeVisible()
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-upload-1440.png"), fullPage: false })
  await loadWorkbook(page)
  await expectNoPageOverflow(page)
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-dashboard-1440.png"), fullPage: false })

  await page.setViewportSize({ width: 1366, height: 768 })
  await page.getByRole("link", { name: "液氦分析" }).click()
  await expect(page.getByRole("heading", { name: "液氦损耗分析" })).toBeVisible()
  await expectNoPageOverflow(page)
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-helium-1366.png"), fullPage: false })

  await page.setViewportSize({ width: 1024, height: 768 })
  await page.getByRole("button", { name: "打开导航" }).click()
  await expect(page.getByRole("dialog").getByRole("link", { name: "液氮分析" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expectNoPageOverflow(page)
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-tablet-1024.png"), fullPage: false })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("button", { name: "打开导航" }).click()
  await page.getByRole("dialog").getByRole("link", { name: "总览" }).click()
  await expect(page.getByRole("heading", { name: "低温液体运行总览" })).toBeVisible()
  await expectNoPageOverflow(page)
  await page.screenshot({ path: resolve(screenshotDir, "cryowatch-mobile-390.png"), fullPage: false })

  expect(consoleErrors).toEqual([])
})
