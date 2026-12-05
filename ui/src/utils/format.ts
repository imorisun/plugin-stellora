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
  awful: { label: '很糟糕', color: '#ef4444' },
  bad: { label: '不佳', color: '#f97316' },
  okay: { label: '一般', color: '#eab308' },
  good: { label: '不错', color: '#22c55e' },
  great: { label: '很好', color: '#3b82f6' },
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

export const PRIORITY_LABELS: Record<number, string> = { 0: '普通', 1: '中', 2: '高' }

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
