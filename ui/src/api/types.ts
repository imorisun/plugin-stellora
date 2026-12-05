/**
 * 与插件后端（Stellora 代理接口）对应的数据模型，字段名与 Stellora REST 接口保持一致。
 */

export interface Page<T> {
  ok: boolean
  items: T[]
  total: number
  page: number
  page_size: number
}

/** 写入类接口的返回：操作已进入 App 同步队列。 */
export interface Queued {
  ok: boolean
  queued: boolean
  inbox_id: number
}

export interface StelloraStatus {
  configured: boolean
  secretName?: string | null
}

export interface VerifyResult {
  configured: boolean
  valid: boolean
  message?: string | null
}

export interface MomentImage {
  blobId?: string
  path?: string
}

/** 待提交的瞬间图片：id 为 Stellora 文件 ID，preview 用于本地预览。 */
export interface MomentImageDraft {
  id: string
  preview: string
}

export interface MomentAppend {
  id: number
  body: string
  created_at: string
}

export type Mood = 'awful' | 'bad' | 'okay' | 'good' | 'great'

export interface Moment {
  id: string | null
  body: string
  tags: string[]
  mood: string | null
  happened_at: string | null
  created_at: string | null
  updated_at: string | null
  images: MomentImage[]
  appends: MomentAppend[]
}

export interface MomentDetail {
  moment: Moment
}

export interface UploadedFile {
  ok: boolean
  file_id: string
  compressed: boolean
  original_size: number
  stored_size: number
}

export type TodoRepeatRule = 'none' | 'daily' | 'weekly' | 'monthly'

export interface Todo {
  id: string | null
  title: string
  note: string
  date: string | null
  time: string | null
  tag: string
  category: string | null
  priority: number
  done: boolean
  repeat_rule: TodoRepeatRule | string
  remind_at: string | null
  due_date: string | null
}

export interface Habit {
  id: string | null
  name: string
  note: string
  unit: string
  daily_target: number
  today_count: number
  icon: string | null
  reminder_time: string | null
  input_mode: string | null
}

export interface HabitLog {
  id: string | null
  habit_id: string | null
  date: string | null
  value: number
}

export type SubscriptionCycle = 'month' | 'year' | 'custom'

export interface Subscription {
  id: string | null
  name: string
  amount: number
  cycle: string
  next_renewal: string | null
  bound_account: string
  remind_days_before: number
  note: string
}

export interface Expense {
  id: string | null
  amount: number
  category: string
  subcategory: string | null
  purpose: string
  is_income: boolean
  date: string | null
}

export interface ExpenseSummary {
  ok: boolean
  month: string
  total_amount: number
  count: number
  by_category: { category: string; amount: number; count: number }[]
}

export interface Anniversary {
  id: string | null
  name: string
  date: string | null
  yearly_repeat: boolean
  remind_days_before: number
  next_occurrence: string | null
  days_until: number | null
  is_lunar?: boolean
}

export interface DailyAnswer {
  id: string | null
  day: string | null
  question: string
  answer: string
  created_at: string | null
  updated_at: string | null
}

export type TimeCapsuleState = 'sealed' | 'ready' | 'opened'

export interface TimeCapsule {
  id: string | null
  open_at: string | null
  created_at: string | null
  opened_at: string | null
  state: TimeCapsuleState | string
  content: string | null
  mood: string | null
}

export interface Course {
  id: string | null
  name: string
  weekday: number | null
  week_mode: string
  week_list: number[]
  color_index: number
  start_period: number | null
  end_period: number | null
  start_time: string | null
  end_time: string | null
  location: string | null
  note: string | null
}

export interface SchedulePeriod {
  period: number
  start_minutes: number
  end_minutes: number
  start_time: string | null
  end_time: string | null
}

export interface ScheduleProfile {
  id: string | null
  name: string
  is_active: boolean
  morning_count: number
  afternoon_count: number
  evening_count: number
  periods: SchedulePeriod[]
}

export interface Schedules {
  ok: boolean
  active_profile_id: string | null
  schedule_settings: {
    schedule_mode: string
    term_start_date: string | null
    total_weeks: number
    show_inactive_week_courses: boolean
    show_weekend: boolean
    week_start_day: number
    week_offset: number
  } | null
  items: ScheduleProfile[]
}

export interface InventoryCategory {
  id: string | null
  name: string
  icon_key: string
  sort_order: number
}

export interface InventoryItem {
  id: string | null
  category_id: string | null
  name: string
  icon_type: string
  icon_key: string | null
  blobId: string | null
  quantity: number
  specification: string | null
  location: string | null
  purchased_at: string | null
  opened_at: string | null
  expires_at: string | null
  unopened: boolean
  note: string | null
  status: string
  created_at: string | null
  updated_at: string | null
  days_until_expiry?: number
}

export interface MonthlyReceipt {
  ok: boolean
  month: string
  moments: number
  recorded_days: number
  mood_days: Partial<Record<Mood, number>>
  completed_check_ins: number
  completed_todos: number
  spending: number
  ai_tasks: number | null
}

export interface MoodYear {
  ok: boolean
  year: number
  days: Record<string, Mood>
}
