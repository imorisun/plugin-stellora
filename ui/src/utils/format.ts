import type { Mood } from '@/api/types'

const moneyFormatter = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
})

const numberFormatter = new Intl.NumberFormat('zh-CN')

export function formatMoney(value?: number | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '—'
  return moneyFormatter.format(value)
}

export function formatNumber(value?: number | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '—'
  return numberFormatter.format(value)
}

/** 截取 ISO-8601 时间中的日期部分。 */
export function toDate(value?: string | null): string {
  return value ? value.slice(0, 10) : ''
}

/** 截取 ISO-8601 时间中的时刻部分，例如 12-04 10:00。 */
export function formatDateTime(value?: string | null): string {
  if (!value) return ''
  const date = toDate(value)
  const time = value.slice(11, 16)
  return time ? `${date} ${time}` : date
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function formatDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function today(): string {
  return formatDate(new Date())
}

export function currentMonth(): string {
  return today().slice(0, 7)
}

export function currentYear(): number {
  return new Date().getFullYear()
}

/** 距离某个日期的天数，过去为负数。 */
export function daysUntil(date?: string | null): number | null {
  if (!date) return null
  const target = new Date(`${date}T00:00:00`).getTime()
  if (Number.isNaN(target)) return null
  const now = new Date(`${today()}T00:00:00`).getTime()
  return Math.round((target - now) / 86400000)
}

export function dayLabel(date?: string | null): string {
  const days = daysUntil(date)
  if (days === null) return '—'
  if (days === 0) return '今天'
  if (days === 1) return '明天'
  return days > 0 ? `${days} 天后` : `${-days} 天前`
}

/** 最近若干个月（含当月），用于月份筛选。 */
export function recentMonths(count = 12): { label: string; value: string }[] {
  const result: { label: string; value: string }[] = []
  const date = new Date()
  for (let index = 0; index < count; index += 1) {
    const value = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
    result.push({ label: index === 0 ? `本月（${value}）` : value, value })
    date.setMonth(date.getMonth() - 1)
  }
  return result
}

/** 列表页可选的时间范围预设。 */
export type DatePreset = '' | 'today' | 'thisWeek' | 'thisMonth' | 'next7'

export interface DateRange {
  date?: string
  from?: string
  to?: string
}

/** 把「今天 / 本周 / 本月 / 未来 7 天」等预设范围转换为查询参数。 */
export function presetRange(preset: string): DateRange {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const day = start.getDay() || 7
  switch (preset) {
    case 'today':
      return { date: today() }
    case 'thisWeek':
      return {
        from: formatDate(new Date(start.getTime() - (day - 1) * 86400000)),
        to: formatDate(new Date(start.getTime() + (7 - day) * 86400000)),
      }
    case 'thisMonth':
      return {
        from: `${today().slice(0, 7)}-01`,
        to: formatDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      }
    case 'next7':
      return { from: today(), to: formatDate(new Date(start.getTime() + 6 * 86400000)) }
    default:
      return {}
  }
}

export interface MoodMeta {
  label: string
  color: string
}

export const MOODS: Record<Mood, MoodMeta> = {
  awful: { label: '很差', color: '#ef4444' },
  bad: { label: '有点差', color: '#f97316' },
  okay: { label: '一般', color: '#eab308' },
  good: { label: '不错', color: '#22c55e' },
  great: { label: '很棒', color: '#3b82f6' },
}

export const MOOD_OPTIONS = (Object.keys(MOODS) as Mood[]).map((value) => ({
  label: MOODS[value].label,
  value,
}))

export function moodOf(mood?: string | null): MoodMeta | null {
  return mood && mood in MOODS ? MOODS[mood as Mood] : null
}

export const COURSE_COLORS = [
  '#3b82f6',
  '#22c55e',
  '#f97316',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#eab308',
  '#64748b',
]

export function courseColor(index?: number | null): string {
  return COURSE_COLORS[index ?? 0] ?? '#3b82f6'
}

export const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

export const WEEKDAY_OPTIONS = WEEKDAYS.map((label, index) => ({ label, value: index + 1 }))

export const PRIORITY_LABELS: Record<number, string> = { 0: '普通', 1: '重要', 2: '紧急' }

export const REPEAT_RULE_LABELS: Record<string, string> = {
  none: '不重复',
  daily: '每日',
  weekly: '每周',
  monthly: '每月',
}

export const SUBSCRIPTION_CYCLE_LABELS: Record<string, string> = {
  month: '按月',
  year: '按年',
  custom: '自定义',
}

export const WEEK_MODE_LABELS: Record<string, string> = {
  all: '每周',
  odd: '单周',
  even: '双周',
  custom: '指定周',
}

/** 从请求错误中取出可直接展示给用户的说明。 */
export function errorMessage(error: unknown): string {
  const response = (error as { response?: { data?: { detail?: string; title?: string } } }).response
  const detail = response?.data?.detail || response?.data?.title
  if (detail) return String(detail)
  const message = (error as { message?: string })?.message
  return message ? String(message) : '请求失败，请稍后重试'
}

/** 写入类操作成功后的统一提示。 */
export const QUEUED_MESSAGE = '已提交到 Stellora 同步队列，App 同步后生效'

const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六']

/** 按当前时刻返回问候语，例如「下午好」。 */
export function greeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  if (hour < 23) return '晚上好'
  return '夜深了'
}

/** 「2026 年 12 月 5 日 · 星期六」 */
export function dateLine(date = new Date()): string {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · 星期${WEEKDAY_NAMES[date.getDay()]}`
}

/** ISO-8601 周数。 */
export function weekNumber(date = new Date()): number {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  return Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

/** 信息流中的日期分组标题：今天 / 昨天 / 明天 / 12 月 3 日（更早的年份会带上年份）。 */
export function dayGroupLabel(date?: string | null): string {
  if (!date) return '更早'
  const value = toDate(date)
  const now = new Date(`${today()}T00:00:00`)
  const target = new Date(`${value}T00:00:00`)
  if (Number.isNaN(target.getTime())) return value
  const diff = Math.round((now.getTime() - target.getTime()) / 86400000)
  if (diff === 0) return '今天'
  if (diff === 1) return '昨天'
  if (diff === 2) return '前天'
  if (diff === -1) return '明天'
  if (diff === -2) return '后天'
  const [, month, day] = value.split('-')
  return target.getFullYear() === now.getFullYear()
    ? `${Number(month)} 月 ${Number(day)} 日`
    : value
}

/** 简短的日期写法，例如「12 月 5 日」；用于与「今天 / 明天」并列展示。 */
export function shortDate(date?: string | null): string {
  if (!date) return ''
  const [, month, day] = toDate(date).split('-')
  if (!month || !day) return toDate(date)
  return `${Number(month)} 月 ${Number(day)} 日`
}

/** 某个日期是星期几，例如「周五」。 */
export function weekdayName(date?: string | null): string {
  if (!date) return ''
  const target = new Date(`${toDate(date)}T00:00:00`)
  if (Number.isNaN(target.getTime())) return ''
  return `周${WEEKDAY_NAMES[target.getDay()]}`
}

/** 时间流中用到的时刻，例如「11:12」。 */
export function timeLabel(value?: string | null): string {
  return value ? value.slice(11, 16) : ''
}
