/**
 * 心情年历（类 GitHub 贡献图）的数据构建。
 */

import type { Mood } from '@/api/types'
import { formatDate } from './format'

export interface MoodCell {
  date: string
  mood: Mood | null
  /** 是否属于目标年份，用于区分补齐首尾的空白格。 */
  inYear: boolean
}

const DAY_MS = 86400000

/** 以周一为一周起点，返回该日期所在周的周一。 */
function startOfWeek(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (result.getDay() + 6) % 7
  result.setDate(result.getDate() - offset)
  return result
}

/**
 * 把一年整理成按周排列的列，每列固定 7 个格子（周一到周日），
 * 首尾用相邻年份的日期补齐。
 */
export function buildYearGrid(year: number, days: Record<string, Mood>): MoodCell[][] {
  const weeks: MoodCell[][] = []
  const cursor = startOfWeek(new Date(year, 0, 1))
  const end = new Date(year, 11, 31)
  while (cursor.getTime() <= end.getTime()) {
    const week: MoodCell[] = []
    for (let index = 0; index < 7; index += 1) {
      const date = formatDate(cursor)
      week.push({ date, mood: days[date] ?? null, inYear: cursor.getFullYear() === year })
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  }
  return weeks
}

/** 统计每种心情出现的天数，顺序与 MOODS 一致。 */
export function countMoods(days: Record<string, Mood>): Record<Mood, number> {
  const result: Record<Mood, number> = { awful: 0, bad: 0, okay: 0, good: 0, great: 0 }
  Object.values(days).forEach((mood) => {
    if (mood in result) result[mood] += 1
  })
  return result
}

/** 计算连续记录心情的最长天数。 */
export function longestStreak(days: Record<string, Mood>): number {
  const sorted = Object.keys(days).sort()
  let longest = 0
  let current = 0
  let previous: number | null = null
  sorted.forEach((date) => {
    const time = new Date(`${date}T00:00:00`).getTime()
    current = previous !== null && time - previous === DAY_MS ? current + 1 : 1
    longest = Math.max(longest, current)
    previous = time
  })
  return longest
}

/** 每列顶部显示的月份标签：该列第一天落在本月 1~7 号时标记。 */
export function monthLabels(weeks: MoodCell[][]): { index: number; label: string }[] {
  const labels: { index: number; label: string }[] = []
  let seen = -1
  weeks.forEach((week, index) => {
    const first = week.find((cell) => cell.inYear)
    if (!first) return
    const month = Number(first.date.slice(5, 7))
    if (month !== seen && Number(first.date.slice(8, 10)) <= 7) {
      labels.push({ index, label: `${month}月` })
      seen = month
    }
  })
  return labels
}
