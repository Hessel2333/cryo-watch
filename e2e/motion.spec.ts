import { expect, test } from "@playwright/test"
import { existsSync } from "node:fs"
import { resolve } from "node:path"

const workbookPath = resolve(process.cwd(), "液氦液氮补充记录.xlsx")
test.skip(!existsSync(workbookPath), "需要未提交的本地测试工作簿")

test("keeps sheet motion responsive and provides a reduced-motion equivalent", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/")
  await page.locator('input[type="file"]').setInputFiles(workbookPath)
  await expect(page.getByRole("heading", { name: "低温液体运行总览" })).toBeVisible()

  await page.getByRole("button", { name: "打开导航" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveCSS("transition-property", "transform, opacity")
  await expect(dialog).toHaveCSS("transition-duration", "0.22s")
  await page.keyboard.press("Escape")

  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.getByRole("button", { name: "打开导航" }).click()
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveCSS("transition-property", "opacity")
  await expect(dialog).toHaveCSS("transition-duration", "0.16s")
  await expect(dialog).toHaveCSS("transform", "none")
})

test("keeps sidebar and segmented-control active states visible on hover", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto("/")
  await page.locator('input[type="file"]').setInputFiles(workbookPath)
  await expect(page.getByRole("heading", { name: "低温液体运行总览" })).toBeVisible()

  const overviewLink = page.getByRole("link", { name: "总览" })
  await expect(overviewLink).toHaveCSS("color", "rgb(0, 122, 255)")
  await overviewLink.hover()
  await expect(overviewLink).toHaveCSS("color", "rgb(0, 122, 255)")

  await page.getByRole("link", { name: "液氦分析" }).click()
  const activeTab = page.getByRole("tab", { name: "周期对齐" })
  const inactiveTab = page.getByRole("tab", { name: "累计损失" })
  await expect(activeTab).toHaveAttribute("data-state", "active")
  await expect(activeTab).toHaveCSS("color", "rgb(0, 122, 255)")
  await expect(inactiveTab).toHaveAttribute("data-state", "inactive")
  const inactiveBackground = await inactiveTab.evaluate((element) => getComputedStyle(element).backgroundColor)
  const activeBackground = await activeTab.evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(activeBackground).not.toBe(inactiveBackground)
  expect(activeBackground).not.toBe("rgba(0, 0, 0, 0)")
  await activeTab.hover()
  await expect(activeTab).toHaveCSS("color", "rgb(0, 122, 255)")
  const hoveredBackground = await activeTab.evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(hoveredBackground).not.toBe(inactiveBackground)
})

test("makes the floating toolbar more opaque over scrolled content", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto("/")
  await page.locator('input[type="file"]').setInputFiles(workbookPath)
  await expect(page.getByRole("heading", { name: "低温液体运行总览" })).toBeVisible()
  const toolbar = page.locator("header.liquid-toolbar")
  await expect(toolbar).toHaveAttribute("data-scrolled", "false")
  await page.evaluate(() => window.scrollTo(0, 700))
  await expect(toolbar).toHaveAttribute("data-scrolled", "true")
  await expect(toolbar).toHaveCSS("background-color", "rgba(250, 250, 252, 0.97)")
})
