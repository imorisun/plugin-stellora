/**
 * 打开某个页面的新建弹窗并截图，用于核对弹窗样式。
 * 用法：node preview/modal-shot.mjs <page> <buttonText> [outName]
 */
import { chromium } from 'playwright-core'

const [page_, label, outName] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(`http://localhost:5273/preview/index.html?page=${page_}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.getByRole('button', { name: label }).first().click()
await page.waitForTimeout(600)
await page.screenshot({ path: `.preview/${outName ?? 'modal'}.png` })
console.log('captured modal')
await browser.close()
