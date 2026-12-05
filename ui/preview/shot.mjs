/**
 * 用本机 Edge（headless）给预览页面截图，便于在没有 Halo 实例时核对视觉效果。
 *
 * 用法：node preview/shot.mjs [page...]
 */
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const pages = process.argv.slice(2)
const targets = pages.length ? pages : ['overview', 'moments', 'todos', 'habits', 'ledger', 'memories', 'schedule', 'inventory']

mkdirSync('.preview', { recursive: true })

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1620 }, deviceScaleFactor: 1 })
const page = await context.newPage()

const errors = []
page.on('pageerror', (error) => errors.push(String(error)))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})

for (const target of targets) {
  // 支持 "memories|每日一问" 这种写法：加载页面后再点击指定页签
  // 也支持 "overview&empty=1"：带上额外的查询参数（例如空数据模式）
  const [name, tabLabel] = target.split('|')
  await page.goto(`http://localhost:5273/preview/index.html?page=${name}`, {
    waitUntil: 'networkidle',
  })
  if (tabLabel) {
    await page.getByRole('button', { name: tabLabel, exact: true }).first().click()
    await page.waitForTimeout(400)
  }
  await page.waitForTimeout(700)
  // 文件名里不能出现 Windows 非法字符（含页签分隔符 |）
  const fileName = target.replace(/[\\/:*?"<>|\s]+/g, '-')
  await page.screenshot({ path: `.preview/${fileName}.png`, fullPage: true })
  console.log(`captured ${target}`)
}

if (errors.length) console.log('PAGE ERRORS:\n' + [...new Set(errors)].join('\n'))
await browser.close()
