/**
 * 本地预览用的 fixture：覆盖插件用到的全部接口，便于在浏览器里核对视觉效果。
 */
import type { Mood } from '@/api/types'

const recentDays = (count: number, start = 0) => {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (count - 1 - index) - start)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  })
}

const page = <T>(items: T[], extra: Record<string, unknown> = {}) => ({
  ok: true,
  items,
  total: items.length,
  page: 1,
  page_size: 20,
  ...extra,
})

export const habits = [
  { id: 'h1', name: '早起', note: '七点前起床', unit: '次', daily_target: 1, today_count: 1, icon: null, reminder_time: '07:00', input_mode: 'tap' },
  { id: 'h2', name: '阅读 30 分钟', note: '睡前阅读', unit: '分钟', daily_target: 30, today_count: 20, icon: null, reminder_time: '22:00', input_mode: 'manual' },
  { id: 'h3', name: '喝水', note: '', unit: '杯', daily_target: 8, today_count: 8, icon: null, reminder_time: null, input_mode: 'tap' },
  { id: 'h4', name: '运动', note: '跑步或力量训练', unit: '次', daily_target: 1, today_count: 0, icon: null, reminder_time: '19:30', input_mode: 'tap' },
  { id: 'h5', name: '写日记', note: '', unit: '次', daily_target: 1, today_count: 0, icon: null, reminder_time: null, input_mode: 'manual' },
]

const today = new Date()
const iso = (offset = 0, hour = 9, minute = 0) => {
  const date = new Date(today)
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+08:00`
}

export const todos = [
  { id: 't1', title: '给产品周报补充数据', note: '重点写留存与转化', date: iso(0).slice(0, 10), time: '10:00', tag: '工作', category: '工作', priority: 2, done: false, repeat_rule: 'none', remind_at: null, due_date: null },
  { id: 't2', title: '买咖啡豆', note: '', date: iso(0).slice(0, 10), time: '', tag: '生活', category: '采购', priority: 0, done: false, repeat_rule: 'none', remind_at: null, due_date: null },
  { id: 't3', title: '预约牙科复查', note: '上次医生说三个月后', date: iso(0).slice(0, 10), time: '15:30', tag: '生活', category: '健康', priority: 1, done: false, repeat_rule: 'none', remind_at: null, due_date: null },
  { id: 't4', title: '整理季度账单', note: '', date: iso(0).slice(0, 10), time: '', tag: '管理', category: '财务', priority: 1, done: false, repeat_rule: 'monthly', remind_at: null, due_date: null },
  { id: 't5', title: '背 20 个单词', note: '', date: iso(0).slice(0, 10), time: '', tag: '学习', category: '学习', priority: 0, done: false, repeat_rule: 'daily', remind_at: null, due_date: null },
  { id: 't6', title: '提交报销单', note: '', date: iso(0).slice(0, 10), time: '17:00', tag: '工作', category: '财务', priority: 0, done: true, repeat_rule: 'none', remind_at: null, due_date: null },
]

export const moments = [
  {
    id: 'm1',
    body: '下午在街角的咖啡馆写完了这周的最后一份文档，窗外的光刚好落在桌上。',
    tags: ['工作', '碎碎念'],
    mood: 'good',
    happened_at: iso(0, 16, 20),
    created_at: iso(0, 16, 20),
    updated_at: iso(0, 16, 20),
    images: [{ blobId: 'p1' }, { blobId: 'p2' }],
    appends: [{ id: 1, body: '补一句：咖啡是浅烘的，酸度很舒服。', created_at: iso(0, 17, 2) }],
  },
  {
    id: 'm2',
    body: '早起跑步三公里，风有点凉。回来路上买了一个刚出炉的面包。',
    tags: ['运动'],
    mood: 'great',
    happened_at: iso(0, 7, 12),
    created_at: iso(0, 7, 12),
    updated_at: iso(0, 7, 12),
    images: [{ blobId: 'p3' }],
    appends: [],
  },
  {
    id: 'm3',
    body: '开完会才发现自己一直在用「我们」而不是「我」，有点想把这句话记下来。',
    tags: ['工作', '成长'],
    mood: 'okay',
    happened_at: iso(-1, 21, 5),
    created_at: iso(-1, 21, 5),
    updated_at: iso(-1, 21, 5),
    images: [],
    appends: [],
  },
  {
    id: 'm4',
    body: '和朋友吃了火锅，聊到很晚。很久没这么放松过了。',
    tags: ['朋友'],
    mood: 'great',
    happened_at: iso(-1, 19, 30),
    created_at: iso(-1, 19, 30),
    updated_at: iso(-1, 19, 30),
    images: [{ blobId: 'p4' }, { blobId: 'p5' }, { blobId: 'p6' }],
    appends: [],
  },
  {
    id: 'm5',
    body: '改了三版方案还是不满意，晚上干脆放下电脑去散步。',
    tags: ['工作', '碎碎念'],
    mood: 'bad',
    happened_at: iso(-2, 22, 40),
    created_at: iso(-2, 22, 40),
    updated_at: iso(-2, 22, 40),
    images: [],
    appends: [],
  },
  {
    id: 'm6',
    body: '今天的晚霞是橘粉色的，像橘子汽水。',
    tags: ['碎碎念'],
    mood: 'good',
    happened_at: iso(-3, 18, 10),
    created_at: iso(-3, 18, 10),
    updated_at: iso(-3, 18, 10),
    images: [{ blobId: 'p7' }],
    appends: [],
  },
]

export const courses = [
  { id: 'c1', name: '高等数学', weekday: 1, week_mode: 'all', week_list: [], color_index: 0, start_period: 1, end_period: 2, start_time: '08:00', end_time: '09:40', location: '教三 201', note: '' },
  { id: 'c2', name: '数据结构', weekday: 1, week_mode: 'all', week_list: [], color_index: 1, start_period: 3, end_period: 4, start_time: '10:00', end_time: '11:40', location: '教二 105', note: '' },
  { id: 'c3', name: '英语口语', weekday: 2, week_mode: 'odd', week_list: [], color_index: 2, start_period: 5, end_period: 6, start_time: '14:00', end_time: '15:40', location: '外语楼 302', note: '' },
  { id: 'c4', name: '计算机网络', weekday: 3, week_mode: 'all', week_list: [], color_index: 3, start_period: 2, end_period: 3, start_time: '09:00', end_time: '10:40', location: '教三 108', note: '' },
  { id: 'c5', name: '体育（羽毛球）', weekday: 4, week_mode: 'all', week_list: [], color_index: 4, start_period: 7, end_period: 8, start_time: '16:00', end_time: '17:40', location: '体育馆', note: '' },
  { id: 'c6', name: '选修：摄影基础', weekday: 5, week_mode: 'custom', week_list: [3, 6, 9], color_index: 5, start_period: 5, end_period: 6, start_time: '14:00', end_time: '15:40', location: '艺术楼 401', note: '带相机' },
  { id: 'c7', name: '算法实验', weekday: 4, week_mode: 'even', week_list: [], color_index: 6, start_period: 3, end_period: 4, start_time: '10:00', end_time: '11:40', location: '机房 2', note: '' },
]

export const schedules = {
  ok: true,
  active_profile_id: 'sp1',
  schedule_settings: {
    schedule_mode: 'period',
    term_start_date: iso(-49).slice(0, 10),
    total_weeks: 18,
    show_inactive_week_courses: true,
    show_weekend: false,
    week_start_day: 1,
    week_offset: 0,
  },
  items: [
    {
      id: 'sp1',
      name: '学期作息',
      is_active: true,
      morning_count: 4,
      afternoon_count: 4,
      evening_count: 2,
      periods: [
        { period: 1, start_minutes: 480, end_minutes: 525, start_time: '08:00', end_time: '08:45' },
        { period: 2, start_minutes: 535, end_minutes: 580, start_time: '08:55', end_time: '09:40' },
        { period: 3, start_minutes: 600, end_minutes: 645, start_time: '10:00', end_time: '10:45' },
        { period: 4, start_minutes: 655, end_minutes: 700, start_time: '10:55', end_time: '11:40' },
        { period: 5, start_minutes: 840, end_minutes: 885, start_time: '14:00', end_time: '14:45' },
        { period: 6, start_minutes: 895, end_minutes: 940, start_time: '14:55', end_time: '15:40' },
        { period: 7, start_minutes: 960, end_minutes: 1005, start_time: '16:00', end_time: '16:45' },
        { period: 8, start_minutes: 1015, end_minutes: 1060, start_time: '16:55', end_time: '17:40' },
        { period: 9, start_minutes: 1140, end_minutes: 1185, start_time: '19:00', end_time: '19:45' },
        { period: 10, start_minutes: 1195, end_minutes: 1240, start_time: '19:55', end_time: '20:40' },
      ],
    },
  ],
}

export const subscriptions = [
  { id: 's1', name: 'Spotify 家庭版', amount: 18, cycle: 'month', next_renewal: iso(4).slice(0, 10), bound_account: 'hi@example.com', remind_days_before: 3, note: '' },
  { id: 's2', name: 'iCloud 200GB', amount: 21, cycle: 'month', next_renewal: iso(11).slice(0, 10), bound_account: 'hi@example.com', remind_days_before: 3, note: '' },
  { id: 's3', name: 'Notion Plus', amount: 480, cycle: 'year', next_renewal: iso(26).slice(0, 10), bound_account: '', remind_days_before: 7, note: '年付更划算' },
  { id: 's4', name: '腾讯视频', amount: 25, cycle: 'month', next_renewal: iso(-3).slice(0, 10), bound_account: '', remind_days_before: 1, note: '' },
  { id: 's5', name: '某设计工具', amount: 88, cycle: 'month', next_renewal: iso(18).slice(0, 10), bound_account: '', remind_days_before: 5, note: '' },
]

export const expenses = [
  { id: 'e1', amount: 32, category: '餐饮', subcategory: '午餐', purpose: '公司楼下简餐', is_income: false, date: iso(0).slice(0, 10) },
  { id: 'e2', amount: 18, category: '餐饮', subcategory: '咖啡', purpose: '冰美式', is_income: false, date: iso(0).slice(0, 10) },
  { id: 'e3', amount: 128, category: '日用', subcategory: '家居', purpose: '收纳盒', is_income: false, date: iso(-1).slice(0, 10) },
  { id: 'e4', amount: 268, category: '交通', subcategory: '打车', purpose: '加班回家', is_income: false, date: iso(-1).slice(0, 10) },
  { id: 'e5', amount: 480, category: '订阅', subcategory: '软件', purpose: 'Notion 年费', is_income: false, date: iso(-2).slice(0, 10) },
  { id: 'e6', amount: 64, category: '餐饮', subcategory: '聚餐', purpose: '和朋友吃火锅', is_income: false, date: iso(-2).slice(0, 10) },
  { id: 'e7', amount: 12000, category: '收入', subcategory: '工资', purpose: '十二月工资', is_income: true, date: iso(-5).slice(0, 10) },
  { id: 'e8', amount: 89, category: '娱乐', subcategory: '电影', purpose: '两张 IMAX', is_income: false, date: iso(-3).slice(0, 10) },
]

export const anniversaries = [
  { id: 'a1', name: '在一起纪念日', date: '2021-12-18', yearly_repeat: true, remind_days_before: 7, next_occurrence: iso(13).slice(0, 10), days_until: 13, is_lunar: false },
  { id: 'a2', name: '妈妈生日', date: '1968-12-09', yearly_repeat: true, remind_days_before: 3, next_occurrence: iso(4).slice(0, 10), days_until: 4, is_lunar: true },
  { id: 'a3', name: '入职五周年', date: '2021-12-01', yearly_repeat: true, remind_days_before: 7, next_occurrence: iso(-4).slice(0, 10), days_until: -4, is_lunar: false },
  { id: 'a4', name: '搬家', date: '2023-06-20', yearly_repeat: false, remind_days_before: 0, next_occurrence: '2023-06-20', days_until: -900, is_lunar: false },
]

export const dailyAnswers = [
  { id: 'd1', day: recentDays(1)[0], question: '最近一次让你觉得「值得」的小事是什么？', answer: '把拖了两周的文档写完了，虽然还是第三版。', created_at: iso(0, 22, 10), updated_at: iso(0, 22, 10) },
  { id: 'd2', day: recentDays(2)[0], question: '今天有好好吃饭吗？', answer: '吃了，还加了一个蛋。', created_at: iso(-1, 21, 0), updated_at: iso(-1, 21, 0) },
  { id: 'd3', day: recentDays(3)[0], question: '如果今天可以重来，你想改变什么？', answer: '想早点关电脑。', created_at: iso(-2, 23, 0), updated_at: iso(-2, 23, 0) },
]

export const capsules = [
  { id: 'k1', open_at: iso(30).slice(0, 10), created_at: iso(-10, 20, 0), opened_at: null, state: 'sealed', content: null, mood: null },
  { id: 'k2', open_at: iso(-1).slice(0, 10), created_at: iso(-400, 20, 0), opened_at: null, state: 'ready', content: null, mood: null },
  { id: 'k3', open_at: iso(-200).slice(0, 10), created_at: iso(-560, 20, 0), opened_at: iso(-200, 9, 0), state: 'opened', content: '给一年后的自己：希望你已经不那么焦虑了。', mood: 'good' },
]

export const categories = [
  { id: 'cat1', name: '食品', icon_key: 'food', sort_order: 1 },
  { id: 'cat2', name: '日用', icon_key: 'daily', sort_order: 2 },
  { id: 'cat3', name: '药品', icon_key: 'medicine', sort_order: 3 },
  { id: 'cat4', name: '数码', icon_key: 'digital', sort_order: 4 },
]

export const inventoryItems = [
  { id: 'i1', category_id: 'cat1', name: '牛奶', icon_type: 'emoji', icon_key: '🥛', blobId: null, quantity: 2, specification: '1L', location: '冰箱', purchased_at: iso(-5).slice(0, 10), opened_at: iso(-2).slice(0, 10), expires_at: iso(4).slice(0, 10), unopened: false, note: '', status: 'consuming', created_at: null, updated_at: null, days_until_expiry: 4 },
  { id: 'i2', category_id: 'cat1', name: '鸡蛋', icon_type: 'emoji', icon_key: '🥚', blobId: null, quantity: 8, specification: '10 枚装', location: '冰箱', purchased_at: iso(-6).slice(0, 10), opened_at: null, expires_at: iso(12).slice(0, 10), unopened: true, note: '', status: 'consuming', created_at: null, updated_at: null, days_until_expiry: 12 },
  { id: 'i3', category_id: 'cat3', name: '布洛芬', icon_type: 'emoji', icon_key: '💊', blobId: null, quantity: 1, specification: '20 片', location: '药箱', purchased_at: iso(-300).slice(0, 10), opened_at: iso(-60).slice(0, 10), expires_at: iso(3).slice(0, 10), unopened: false, note: '', status: 'consuming', created_at: null, updated_at: null, days_until_expiry: 3 },
  { id: 'i4', category_id: 'cat2', name: '洗手液', icon_type: 'emoji', icon_key: '🧴', blobId: null, quantity: 1, specification: '500ml', location: '卫生间', purchased_at: iso(-40).slice(0, 10), opened_at: iso(-30).slice(0, 10), expires_at: null, unopened: false, note: '', status: 'consuming', created_at: null, updated_at: null },
  { id: 'i5', category_id: 'cat2', name: '抽纸', icon_type: 'emoji', icon_key: '🧻', blobId: null, quantity: 0, specification: '3 层', location: '客厅', purchased_at: iso(-60).slice(0, 10), opened_at: iso(-40).slice(0, 10), expires_at: null, unopened: false, note: '', status: 'consumed', created_at: null, updated_at: null },
  { id: 'i6', category_id: 'cat4', name: '相机电池', icon_type: 'emoji', icon_key: '🔋', blobId: null, quantity: 2, specification: 'NP-FZ100', location: '书桌抽屉', purchased_at: iso(-200).slice(0, 10), opened_at: null, expires_at: null, unopened: true, note: '', status: 'consuming', created_at: null, updated_at: null },
]

const moodPool: Mood[] = ['great', 'good', 'good', 'okay', 'okay', 'bad']
const moodDays: Record<string, Mood> = {}
recentDays(210).forEach((day, index) => {
  if (index % 7 === 3) return
  moodDays[day] = moodPool[index % moodPool.length] as Mood
})

export const moodYear = {
  ok: true,
  year: new Date().getFullYear(),
  days: moodDays,
}

export const monthlyReceipt = {
  ok: true,
  month: iso(0).slice(0, 7),
  moments: 42,
  recorded_days: 21,
  mood_days: { great: 8, good: 9, okay: 4, bad: 2, awful: 1 },
  completed_check_ins: 96,
  completed_todos: 37,
  spending: 2384.5,
  ai_tasks: 12,
}

export const expenseSummary = {
  ok: true,
  month: iso(0).slice(0, 7),
  total_amount: 13099,
  count: 8,
  by_category: [
    { category: '餐饮', amount: 114, count: 3 },
    { category: '交通', amount: 268, count: 1 },
    { category: '订阅', amount: 480, count: 1 },
    { category: '日用', amount: 128, count: 1 },
    { category: '娱乐', amount: 89, count: 1 },
    { category: '收入', amount: 12000, count: 1 },
  ],
}

export const habitLogs = recentDays(12).reverse().map((day, index) => ({
  id: `l${index}`,
  habit_id: 'h3',
  date: day,
  value: index % 3 === 0 ? 8 : 5,
}))

export { page, iso, recentDays }
