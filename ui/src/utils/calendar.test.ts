import { describe, expect, it } from 'vitest'
import type { Mood } from '@/api/types'
import { buildYearGrid, countMoods, longestStreak, monthLabels } from './calendar'
import { presetRange } from './format'

describe('buildYearGrid', () => {
  it('以周一为起点并按周分列，每列 7 格', () => {
    const weeks = buildYearGrid(2026, {})
    const first = weeks[0]!
    expect(first[0]?.date).toBe('2025-12-29') // 2026-01-01 是周四
    expect(first[3]?.date).toBe('2026-01-01')
    expect(first[3]?.inYear).toBe(true)
    expect(first[0]?.inYear).toBe(false)
    expect(weeks.every((week) => week.length === 7)).toBe(true)
    expect(weeks.at(-1)?.at(-1)?.date).toBe('2027-01-03')
  })

  it('把心情填入对应日期', () => {
    const weeks = buildYearGrid(2026, { '2026-01-01': 'great' as Mood })
    const first = weeks[0]!
    expect(first[3]?.mood).toBe('great')
    expect(first[4]?.mood).toBeNull()
  })
})

describe('countMoods / longestStreak', () => {
  it('统计每种心情的天数', () => {
    expect(
      countMoods({ a: 'good', b: 'good', c: 'bad' } as unknown as Record<string, Mood>),
    ).toEqual({
      awful: 0,
      bad: 1,
      okay: 0,
      good: 2,
      great: 0,
    })
  })

  it('计算最长连续天数', () => {
    expect(
      longestStreak({ '2026-01-01': 'good', '2026-01-02': 'good', '2026-01-04': 'good' }),
    ).toBe(2)
    expect(longestStreak({})).toBe(0)
  })
})

describe('monthLabels', () => {
  it('只在每月第一周标记月份', () => {
    const labels = monthLabels(buildYearGrid(2026, {}))
    expect(labels[0]).toEqual({ index: 0, label: '1月' })
    expect(labels.map((item) => item.label)).toHaveLength(12)
  })
})

describe('presetRange', () => {
  it('返回可被后端接受的自然日范围', () => {
    const week = presetRange('thisWeek')
    expect(week.from).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(week.to).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(presetRange('today')).toHaveProperty('date')
    expect(presetRange('')).toEqual({})
  })
})
