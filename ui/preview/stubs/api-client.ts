/**
 * 预览环境里的 axios 假实现：按接口路径返回 fixture，行为与真实请求一致（返回 { data }）。
 */
import * as f from '../fixtures'

const BASE = '/apis/console.api.stellora.puresky.top/v1alpha1'

/** URL 上带 ?empty=1 时返回空数据，便于核对空状态下的页面效果。 */
const emptyMode = new URLSearchParams(location.search).get('empty') === '1'
/** URL 上带 ?sparse=1 时只返回极少量数据，用于核对「数据很少」时的排版。 */
const sparseMode = new URLSearchParams(location.search).get('sparse') === '1'

type Config = { params?: Record<string, unknown>; data?: unknown }
type Entry = [method: string, pattern: RegExp, handler: (url: string, config: Config) => unknown]

const queue = () => ({ ok: true, queued: true, inbox_id: Math.round(Math.random() * 1000) })

const entries: Entry[] = [
  ['get', /^\/status$/, () => ({ configured: true, secretName: 'stellora-api-key' })],
  ['post', /^\/status\/verify$/, () => ({ configured: true, valid: true, message: '密钥有效' })],
  ['get', /^\/moments$/, () => f.page(f.moments)],
  ['get', /^\/moments\/[^/]+$/, (url) => ({ moment: f.moments.find((m) => url.endsWith(m.id!)) ?? f.moments[0] })],
  ['post', /^\/moments$/, queue],
  ['patch', /^\/moments\/[^/]+$/, queue],
  ['delete', /^\/moments\/[^/]+$/, () => ({ ok: true })],
  ['post', /^\/moments\/[^/]+\/appends$/, queue],
  ['get', /^\/todos$/, (_, config) => {
    const status = String(config.params?.status ?? '')
    const list = status === 'done' ? f.todos.filter((t) => t.done) : status === 'pending' ? f.todos.filter((t) => !t.done) : f.todos
    return f.page(list, { total: status === 'done' ? 6 : list.length })
  }],
  ['post', /^\/todos$/, queue],
  ['patch', /^\/todos\/[^/]+$/, queue],
  ['post', /^\/todos\/[^/]+\/complete$/, queue],
  ['delete', /^\/todos\/[^/]+$/, queue],
  ['get', /^\/habits$/, () => f.page(f.habits)],
  ['post', /^\/habits$/, queue],
  ['patch', /^\/habits\/[^/]+$/, queue],
  ['delete', /^\/habits\/[^/]+$/, queue],
  ['get', /^\/habits\/[^/]+\/logs$/, () => f.page(f.habitLogs)],
  ['post', /^\/habits\/[^/]+\/logs$/, queue],
  ['delete', /^\/habits\/[^/]+\/logs\/[^/]+$/, queue],
  ['get', /^\/subscriptions\/upcoming$/, () => f.page(f.subscriptions.slice(0, 3), { total: 3 })],
  ['get', /^\/subscriptions$/, () => f.page(f.subscriptions)],
  ['post', /^\/subscriptions$/, queue],
  ['patch', /^\/subscriptions\/[^/]+$/, queue],
  ['delete', /^\/subscriptions\/[^/]+$/, queue],
  ['get', /^\/expenses\/summary$/, () => f.expenseSummary],
  ['get', /^\/expenses$/, () => f.page(f.expenses)],
  ['post', /^\/expenses$/, queue],
  ['patch', /^\/expenses\/[^/]+$/, queue],
  ['delete', /^\/expenses\/[^/]+$/, queue],
  ['get', /^\/anniversaries$/, () => f.page(f.anniversaries)],
  ['post', /^\/anniversaries$/, queue],
  ['patch', /^\/anniversaries\/[^/]+$/, queue],
  ['delete', /^\/anniversaries\/[^/]+$/, queue],
  ['get', /^\/daily-answers$/, () => f.page(f.dailyAnswers)],
  ['post', /^\/daily-answers$/, queue],
  ['get', /^\/time-capsules$/, () => f.page(f.capsules)],
  ['post', /^\/time-capsules$/, queue],
  ['get', /^\/courses$/, () => f.page(f.courses)],
  ['post', /^\/courses$/, queue],
  ['patch', /^\/courses\/[^/]+$/, queue],
  ['delete', /^\/courses\/[^/]+$/, queue],
  ['get', /^\/schedules$/, () => f.schedules],
  ['get', /^\/inventory\/categories$/, () => f.page(f.categories)],
  ['get', /^\/inventory\/items$/, () => f.page(f.inventoryItems)],
  ['get', /^\/inventory\/expiring$/, () => f.page(f.inventoryItems.filter((item) => (item.days_until_expiry ?? 99) <= 10))],
  ['get', /^\/stats\/monthly-receipt$/, () => f.monthlyReceipt],
  ['get', /^\/stats\/mood-year$/, () => f.moodYear],
]

function respond(method: string, rawUrl: string, config: Config) {
  const url = rawUrl.replace(BASE, '')

  // ?empty=1：所有列表与统计返回空数据，用于核对「没有数据」时的页面效果
  if (emptyMode && method === 'get') {
    if (url === '/status') return { configured: true, secretName: 'stellora-api-key' }
    if (url.startsWith('/stats/monthly-receipt')) {
      return {
        ok: true,
        month: new Date().toISOString().slice(0, 7),
        moments: 0,
        recorded_days: 0,
        mood_days: {},
        completed_check_ins: 0,
        completed_todos: 0,
        spending: 0,
        ai_tasks: null,
      }
    }
    if (url.startsWith('/stats/mood-year')) {
      return { ok: true, year: new Date().getFullYear(), days: {} }
    }
    if (url.startsWith('/schedules')) return f.schedules
    return { ok: true, items: [], total: 0, page: 1, page_size: 20 }
  }

  // ?sparse=1：只保留一两条数据，用于核对「数据很少」时的排版
  if (sparseMode && method === 'get') {
    if (url === '/status') return { configured: true, secretName: 'stellora-api-key' }
    if (url.startsWith('/todos')) return f.page(f.todos.slice(0, 2), { total: 2 })
    if (url.startsWith('/habits')) return f.page(f.habits.slice(0, 2), { total: 2 })
    if (url.startsWith('/subscriptions/upcoming')) return f.page(f.subscriptions.slice(0, 1), { total: 1 })
    if (url.startsWith('/subscriptions')) return f.page(f.subscriptions.slice(0, 1), { total: 1 })
    if (url.startsWith('/anniversaries')) return f.page(f.anniversaries.slice(0, 1), { total: 1 })
    if (url.startsWith('/stats/monthly-receipt')) {
      return {
        ...f.monthlyReceipt,
        recorded_days: 2,
        ai_tasks: 1,
        mood_days: { good: 1, okay: 1 },
      }
    }
    if (url.startsWith('/stats/mood-year')) {
      const days = Object.entries(f.moodYear.days).slice(0, 12)
      return { ...f.moodYear, days: Object.fromEntries(days) }
    }
  }

  const entry = entries.find(([m, pattern]) => m === method && pattern.test(url))
  if (!entry) {
    console.warn('[preview] 未匹配的接口', method, url)
    return { ok: true, items: [], total: 0, page: 1, page_size: 20 }
  }
  return entry[2](url, config)
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const axiosInstance = {
  async get(url: string, config: Config = {}) {
    await sleep(60)
    return { data: respond('get', url, config) }
  },
  async post(url: string, data?: unknown) {
    await sleep(80)
    return { data: respond('post', url, { data }) }
  },
  async patch(url: string, data?: unknown) {
    await sleep(80)
    return { data: respond('patch', url, { data }) }
  },
  async delete(url: string) {
    await sleep(80)
    return { data: respond('delete', url, {}) }
  },
  async request(config: { method?: string; url: string; data?: unknown; params?: Record<string, unknown> }) {
    await sleep(80)
    return { data: respond(config.method ?? 'get', config.url, config) }
  },
}

export const axios = axiosInstance
export default axiosInstance
