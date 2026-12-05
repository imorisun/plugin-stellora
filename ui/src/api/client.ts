import { axiosInstance } from '@halo-dev/api-client'
import type {
  Anniversary,
  DailyAnswer,
  Expense,
  ExpenseSummary,
  Habit,
  HabitLog,
  InventoryCategory,
  InventoryItem,
  Moment,
  MomentDetail,
  MonthlyReceipt,
  MoodYear,
  Page,
  Queued,
  Schedules,
  StelloraStatus,
  Subscription,
  TimeCapsule,
  Todo,
  UploadedFile,
  VerifyResult,
  Course,
} from './types'

/**
 * 插件后端（Stellora 代理接口）的根路径。
 *
 * 所有请求都经过 Halo 服务端转发，Stellora 密钥不会出现在浏览器中。
 */
const BASE = '/apis/console.api.stellora.puresky.top/v1alpha1'

type Params = Record<string, string | number | boolean | null | undefined>
type Body = Record<string, unknown>

function clean(params?: Params) {
  const result: Record<string, string | number | boolean> = {}
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      result[key] = value
    }
  })
  return result
}

async function get<T>(path: string, params?: Params): Promise<T> {
  const { data } = await axiosInstance.get<T>(`${BASE}${path}`, { params: clean(params) })
  return data
}

async function send<T>(method: 'post' | 'patch' | 'delete', path: string, body?: Body): Promise<T> {
  const { data } = await axiosInstance.request<T>({
    method,
    url: `${BASE}${path}`,
    data: body,
  })
  return data
}

/**
 * 账号内文件的访问地址，可直接用于图片等标签。
 */
export function fileUrl(fileId?: string | null): string {
  return fileId ? `${BASE}/files/${fileId}` : ''
}

export const stelloraApi = {
  status: {
    get: () => get<StelloraStatus>('/status'),
    verify: () => send<VerifyResult>('post', '/status/verify'),
  },
  files: {
    async upload(file: File): Promise<UploadedFile> {
      const form = new FormData()
      form.append('file', file)
      const { data } = await axiosInstance.post<UploadedFile>(`${BASE}/files`, form)
      return data
    },
  },
  moments: {
    list: (params: Params) => get<Page<Moment>>('/moments', params),
    get: (id: string) => get<MomentDetail>(`/moments/${id}`),
    create: (body: Body) => send<Queued>('post', '/moments', body),
    update: (id: string, body: Body) => send<Queued>('patch', `/moments/${id}`, body),
    remove: (id: string) => send<{ ok: boolean }>('delete', `/moments/${id}`),
    append: (id: string, body: string) => send<Queued>('post', `/moments/${id}/appends`, { body }),
  },
  todos: {
    list: (params: Params) => get<Page<Todo>>('/todos', params),
    create: (body: Body) => send<Queued>('post', '/todos', body),
    update: (id: string, body: Body) => send<Queued>('patch', `/todos/${id}`, body),
    complete: (id: string) => send<Queued>('post', `/todos/${id}/complete`),
    remove: (id: string) => send<Queued>('delete', `/todos/${id}`),
  },
  habits: {
    list: (params: Params) => get<Page<Habit>>('/habits', params),
    create: (body: Body) => send<Queued>('post', '/habits', body),
    update: (id: string, body: Body) => send<Queued>('patch', `/habits/${id}`, body),
    remove: (id: string) => send<Queued>('delete', `/habits/${id}`),
    logs: (id: string, params: Params) => get<Page<HabitLog>>(`/habits/${id}/logs`, params),
    log: (id: string, body: Body) => send<Queued>('post', `/habits/${id}/logs`, body),
    removeLog: (id: string, date: string) => send<Queued>('delete', `/habits/${id}/logs/${date}`),
  },
  subscriptions: {
    list: (params: Params) => get<Page<Subscription>>('/subscriptions', params),
    upcoming: (params: Params) => get<Page<Subscription>>('/subscriptions/upcoming', params),
    create: (body: Body) => send<Queued>('post', '/subscriptions', body),
    update: (id: string, body: Body) => send<Queued>('patch', `/subscriptions/${id}`, body),
    remove: (id: string) => send<Queued>('delete', `/subscriptions/${id}`),
  },
  expenses: {
    list: (params: Params) => get<Page<Expense>>('/expenses', params),
    summary: (params: Params) => get<ExpenseSummary>('/expenses/summary', params),
    create: (body: Body) => send<Queued>('post', '/expenses', body),
    update: (id: string, body: Body) => send<Queued>('patch', `/expenses/${id}`, body),
    remove: (id: string) => send<Queued>('delete', `/expenses/${id}`),
  },
  anniversaries: {
    list: (params: Params) => get<Page<Anniversary>>('/anniversaries', params),
    create: (body: Body) => send<Queued>('post', '/anniversaries', body),
    update: (id: string, body: Body) => send<Queued>('patch', `/anniversaries/${id}`, body),
    remove: (id: string) => send<Queued>('delete', `/anniversaries/${id}`),
  },
  dailyAnswers: {
    list: (params: Params) => get<Page<DailyAnswer>>('/daily-answers', params),
    create: (body: Body) => send<Queued>('post', '/daily-answers', body),
  },
  timeCapsules: {
    list: (params: Params) => get<Page<TimeCapsule>>('/time-capsules', params),
    create: (body: Body) => send<Queued>('post', '/time-capsules', body),
  },
  courses: {
    list: (params: Params) => get<Page<Course>>('/courses', params),
    create: (body: Body) => send<Queued>('post', '/courses', body),
    update: (id: string, body: Body) => send<Queued>('patch', `/courses/${id}`, body),
    remove: (id: string) => send<Queued>('delete', `/courses/${id}`),
    schedules: () => get<Schedules>('/schedules'),
  },
  inventory: {
    categories: () => get<Page<InventoryCategory>>('/inventory/categories'),
    items: (params: Params) => get<Page<InventoryItem>>('/inventory/items', params),
    expiring: (params: Params) => get<Page<InventoryItem>>('/inventory/expiring', params),
  },
  stats: {
    monthlyReceipt: (params: Params) => get<MonthlyReceipt>('/stats/monthly-receipt', params),
    moodYear: (params: Params) => get<MoodYear>('/stats/mood-year', params),
  },
}
