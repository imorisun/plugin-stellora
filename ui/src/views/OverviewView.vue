<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { VAlert, VButton, VLoading, VPageHeader, VTag } from '@halo-dev/components'
import { useRouter } from 'vue-router'
import RiAddLine from '~icons/ri/add-line'
import RiArrowRightSLine from '~icons/ri/arrow-right-s-line'
import RiDashboardLine from '~icons/ri/dashboard-line'
import RiGiftLine from '~icons/ri/gift-line'
import RiRefreshLine from '~icons/ri/refresh-line'
import RiWallet3Line from '~icons/ri/wallet-3-line'
import { stelloraApi } from '@/api/client'
import type {
  Anniversary,
  Course,
  Habit,
  MonthlyReceipt,
  Mood,
  MoodYear,
  SchedulePeriod,
  Subscription,
  Todo,
  VerifyResult,
} from '@/api/types'
import StCard from '@/components/StCard.vue'
import StEmpty from '@/components/StEmpty.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { useAction } from '@/composables/useAction'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import { buildYearGrid, countMoods, longestStreak, monthLabels } from '@/utils/calendar'
import {
  currentMonth,
  currentYear,
  dayLabel,
  errorMessage,
  formatDate,
  formatMoney,
  MOODS,
  toDate,
  WEEK_MODE_LABELS,
} from '@/utils/format'

const router = useRouter()
const { status, configured, load } = useStelloraStatus()
const { run } = useAction()

const loading = ref(true)
const loadError = ref('')
const verifyResult = ref<VerifyResult | null>(null)
const verifying = ref(false)

const receipt = ref<MonthlyReceipt | null>(null)
const moodYear = ref<MoodYear | null>(null)
const habits = ref<Habit[]>([])
const courses = ref<Course[]>([])
const periods = ref<SchedulePeriod[]>([])
const todos = ref<Todo[]>([])
const doneToday = ref(0)
const subscriptions = ref<Subscription[]>([])
const anniversaries = ref<Anniversary[]>([])

const day = formatDate(new Date())
const month = currentMonth()

async function verify() {
  verifying.value = true
  try {
    verifyResult.value = await stelloraApi.status.verify()
  } catch (error) {
    verifyResult.value = { configured: true, valid: false, message: errorMessage(error) }
  } finally {
    verifying.value = false
  }
}

/** 概览由多个独立区块组成，单项失败时按空数据处理。 */
async function loadAll() {
  loading.value = true
  const results = await Promise.allSettled([
    stelloraApi.stats.monthlyReceipt({ month }),
    stelloraApi.stats.moodYear({ year: currentYear() }),
    stelloraApi.habits.list({ page: 1, page_size: 100 }),
    stelloraApi.courses.list({ page: 1, page_size: 100 }),
    stelloraApi.courses.schedules(),
    stelloraApi.todos.list({ date: day, status: 'pending', page: 1, page_size: 50 }),
    stelloraApi.todos.list({ date: day, status: 'done', page: 1, page_size: 1 }),
    stelloraApi.subscriptions.upcoming({ within_days: 30, page_size: 50 }),
    stelloraApi.anniversaries.list({ page: 1, page_size: 100 }),
  ])
  loadError.value = results.some((result) => result.status === 'rejected')
    ? '部分数据暂时无法读取'
    : ''

  const [
    receiptResult,
    moodResult,
    habitResult,
    courseResult,
    scheduleResult,
    todoResult,
    doneResult,
    renewalResult,
    anniversaryResult,
  ] = results
  receipt.value = receiptResult.status === 'fulfilled' ? receiptResult.value : null
  moodYear.value = moodResult.status === 'fulfilled' ? moodResult.value : null
  habits.value = habitResult.status === 'fulfilled' ? (habitResult.value.items ?? []) : []
  courses.value = courseResult.status === 'fulfilled' ? (courseResult.value.items ?? []) : []
  periods.value =
    (scheduleResult.status === 'fulfilled'
      ? scheduleResult.value.items?.find(
          (item) => item.is_active || item.id === scheduleResult.value.active_profile_id,
        )
      : null)?.periods ?? []
  todos.value = todoResult.status === 'fulfilled' ? (todoResult.value.items ?? []) : []
  doneToday.value = doneResult.status === 'fulfilled' ? (doneResult.value.total ?? 0) : 0
  subscriptions.value = renewalResult.status === 'fulfilled' ? (renewalResult.value.items ?? []) : []
  anniversaries.value = (
    anniversaryResult.status === 'fulfilled' ? (anniversaryResult.value.items ?? []) : []
  )
    .filter((item) => (item.days_until ?? 0) >= 0)
    .sort((a, b) => (a.days_until ?? 0) - (b.days_until ?? 0))
  loading.value = false
}

onMounted(async () => {
  await load()
  if (!configured.value) return
  await Promise.all([verify(), loadAll()])
})

async function refresh() {
  await Promise.all([verify(), loadAll()])
}

/* ---------- 本月指标 ---------- */
/** 加载中显示占位符，避免把「还没读到」显示成 0。 */
const metrics = computed(() => [
  {
    label: '完成待办',
    value: loading.value ? '—' : String(receipt.value?.completed_todos ?? 0),
    unit: '件',
    hint: '本月累计',
    path: '/stellora/todos',
  },
  {
    label: '完成打卡',
    value: loading.value ? '—' : String(receipt.value?.completed_check_ins ?? 0),
    unit: '次',
    hint: '本月累计',
    path: '/stellora/habits',
  },
  {
    label: '记录瞬间',
    value: loading.value ? '—' : String(receipt.value?.moments ?? 0),
    unit: '条',
    hint: `${receipt.value?.recorded_days ?? 0} 天有记录`,
    path: '/stellora/moments',
  },
  {
    label: '本月支出',
    value: loading.value ? '—' : formatMoney(receipt.value?.spending),
    unit: '',
    hint: '不含收入项',
    path: '/stellora/ledger',
  },
])

/* ---------- 今日打卡 ---------- */
const habitsDone = computed(
  () => habits.value.filter((item) => (item.today_count ?? 0) >= (item.daily_target || 1)).length,
)

function progress(habit: Habit): number {
  return Math.min(100, Math.round(((habit.today_count ?? 0) / (habit.daily_target || 1)) * 100))
}

/** 概览只展示前 5 条，卡片高度可控；完整列表在对应页面查看。 */
const OVERVIEW_LIMIT = 5
const visibleTodos = computed(() => todos.value.slice(0, OVERVIEW_LIMIT))
const visibleHabits = computed(() => habits.value.slice(0, OVERVIEW_LIMIT))
const hiddenTodos = computed(() => Math.max(0, todos.value.length - OVERVIEW_LIMIT))
const hiddenHabits = computed(() => Math.max(0, habits.value.length - OVERVIEW_LIMIT))

const quickLogging = ref<string | null>(null)

async function onQuickLog(habit: Habit) {
  if (!habit.id) return
  if (habit.input_mode === 'manual') {
    router.push('/stellora/habits')
    return
  }
  quickLogging.value = habit.id
  const success = await run(() => stelloraApi.habits.log(habit.id as string, {}), '已记录今日打卡')
  quickLogging.value = null
  if (success) await loadAll()
}

/* ---------- 今日课程 ---------- */
function minutesToTime(minutes?: number | null): string {
  if (minutes === undefined || minutes === null) return ''
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function periodTime(period: number): string {
  const item = periods.value.find((entry) => entry.period === period)
  return item?.start_time || minutesToTime(item?.start_minutes) || ''
}

function courseTime(course: Course): string {
  if (course.start_time || course.end_time) {
    return `${(course.start_time ?? '').slice(0, 5)}–${(course.end_time ?? '').slice(0, 5)}`
  }
  const start = periodTime(course.start_period ?? 1)
  const end = periods.value.find((item) => item.period === course.end_period)?.end_time
  return start ? `${start.slice(0, 5)}–${(end ?? '').slice(0, 5)}` : '—'
}

const todayCourses = computed(() => {
  const weekday = new Date().getDay() || 7
  return courses.value
    .filter((course) => (course.weekday ?? 1) === weekday)
    .sort((a, b) => (a.start_period ?? 1) - (b.start_period ?? 1))
})

/* ---------- 今日待办 ---------- */
const completing = ref<string | null>(null)

async function onComplete(todo: Todo) {
  if (!todo.id) return
  completing.value = todo.id
  const success = await run(() => stelloraApi.todos.complete(todo.id as string), '已标记为完成')
  completing.value = null
  if (success) await loadAll()
}

/* ---------- 心情年历 ---------- */
const moodTotal = computed(() =>
  Object.values(receipt.value?.mood_days ?? {}).reduce((sum, count) => sum + (count ?? 0), 0),
)
const moodCounts = computed(() => countMoods(moodYear.value?.days ?? {}))
const streak = computed(() => longestStreak(moodYear.value?.days ?? {}))
const moodGrid = computed(() =>
  buildYearGrid(moodYear.value?.year ?? currentYear(), moodYear.value?.days ?? {}),
)
const gridLabels = computed(() => monthLabels(moodGrid.value))
const CELL = 13
const STEP = 16
const gridWidth = computed(() => 26 + moodGrid.value.length * STEP)
const gridHeight = 20 + 7 * STEP
const moodOrder: Mood[] = ['awful', 'bad', 'okay', 'good', 'great']

/** 年历使用低饱和度的柔和色，避免大面积高饱和色块干扰阅读。 */
const MOOD_TINTS: Record<Mood, string> = {
  great: '#cfe6fb',
  good: '#d3f1e1',
  okay: '#f7eec9',
  bad: '#fae0cc',
  awful: '#f8d5d5',
}

function cellTitle(cell: { date: string; mood: Mood | null }) {
  return cell.mood ? `${cell.date} · ${MOODS[cell.mood].label}` : cell.date
}

/* ---------- 即将到来 ---------- */
const upcomingRows = computed(() => [
  ...subscriptions.value.slice(0, 3).map((item) => ({
    key: `renewal-${item.id ?? item.name}`,
    icon: RiWallet3Line,
    title: item.name,
    description: `${toDate(item.next_renewal)} 续费`,
    value: formatMoney(item.amount),
    hint: dayLabel(item.next_renewal),
  })),
  ...anniversaries.value.slice(0, 2).map((item) => ({
    key: `anniversary-${item.id ?? item.name}`,
    icon: RiGiftLine,
    title: item.name,
    description: item.next_occurrence ?? '',
    value: dayLabel(item.next_occurrence),
    hint: item.days_until === 0 ? '就是今天' : '',
  })),
])
</script>

<template>
  <VPageHeader title="概览">
    <template #icon>
      <RiDashboardLine class="mr-2" />
    </template>
    <template #actions>
      <span
        v-if="verifyResult"
        class="mr-1 hidden items-center gap-1.5 text-xs text-gray-500 sm:flex"
      >
        <span
          class="h-1.5 w-1.5 rounded-full"
          :class="verifyResult.valid ? 'bg-[var(--ui-accent)]' : 'bg-red-500'"
        />
        {{ verifyResult.valid ? '已连接' : '连接异常' }}
      </span>
      <VButton :loading="verifying || loading" @click="refresh">
        <template #icon>
          <RiRefreshLine />
        </template>
        刷新
      </VButton>
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="ui-page">
    <VAlert
      v-if="verifyResult && !verifyResult.valid"
      type="error"
      title="无法读取 Stellora 数据"
      :description="verifyResult.message || '请检查插件设置中的 API 密钥'"
    />
    <VAlert v-else-if="loadError" type="warning" :description="loadError">
      <template #actions>
        <VButton size="sm" @click="loadAll">重试</VButton>
      </template>
    </VAlert>

    <!-- 本月指标 -->
    <div class="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <button
        v-for="metric in metrics"
        :key="metric.label"
        type="button"
        class="ui-card group px-5 py-4 text-left transition-shadow hover:shadow-[0_8px_24px_-16px_rgba(20,22,26,0.3)]"
        @click="router.push(metric.path)"
      >
        <div class="ui-metric__label">{{ metric.label }}</div>
        <div class="mt-1.5 flex items-baseline gap-1">
          <span class="ui-metric__value">{{ metric.value }}</span>
          <span v-if="metric.unit" class="text-xs text-gray-400">{{ metric.unit }}</span>
        </div>
        <div class="mt-1 flex items-center justify-between gap-2 text-[11px] leading-4 text-gray-400">
          <span class="truncate">{{ metric.hint }}</span>
          <RiArrowRightSLine class="flex-none text-gray-300 transition-colors group-hover:text-[var(--ui-accent)]" />
        </div>
      </button>
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <!-- 今日待办 -->
      <StCard
        class="xl:col-span-7"
        title="今日待办"
        :meta="
          todos.length ? `还剩 ${todos.length} 件 · 已完成 ${doneToday}` : `已完成 ${doneToday}`
        "
      >
        <template #actions>
          <button
            type="button"
            class="text-xs text-gray-400 transition-colors hover:text-gray-900"
            @click="router.push('/stellora/todos')"
          >
            全部待办
          </button>
        </template>

        <StEmpty v-if="!todos.length" :loading="loading" fill text="今天的待办都完成了" />
        <div v-else>
          <div v-for="todo in visibleTodos" :key="todo.id ?? todo.title" class="ui-row">
            <input
              type="checkbox"
              class="h-4 w-4 flex-none rounded border-gray-300 text-secondary focus:ring-secondary disabled:cursor-not-allowed"
              :disabled="!todo.id || completing === todo.id"
              title="标记为完成"
              @change="onComplete(todo)"
            />
            <div class="ui-row__main">
              <div class="ui-row__title">{{ todo.title }}</div>
              <div v-if="todo.note" class="ui-row__desc">{{ todo.note }}</div>
            </div>
            <span
              v-if="todo.priority"
              class="h-1.5 w-1.5 flex-none rounded-full"
              :class="todo.priority === 2 ? 'bg-[var(--ui-danger)]' : 'bg-[var(--ui-warn)]'"
              :title="todo.priority === 2 ? '紧急' : '重要'"
            />
            <span v-if="todo.time" class="ui-num text-xs text-gray-400">{{ todo.time }}</span>
            <span v-if="todo.tag" class="ui-chip">{{ todo.tag }}</span>
          </div>
          <div v-if="hiddenTodos" class="px-[18px] pt-1 text-[11px] text-gray-400">
            另有 {{ hiddenTodos }} 件今天要做的事
          </div>
        </div>

        <template #footer>
          <button
            type="button"
            class="flex items-center gap-1.5 text-xs text-gray-400 transition-colors hover:text-gray-900"
            @click="router.push('/stellora/todos')"
          >
            <RiAddLine />
            去「待办」记一件今天要做的事
          </button>
          <span>{{ day }}</span>
        </template>
      </StCard>

      <!-- 今日打卡 -->
      <StCard
        class="xl:col-span-5"
        title="今日打卡"
        :meta="habits.length ? `${habitsDone} / ${habits.length} 已达成` : ''"
      >
        <template #actions>
          <button
            type="button"
            class="text-xs text-gray-400 transition-colors hover:text-gray-900"
            @click="router.push('/stellora/habits')"
          >
            全部习惯
          </button>
        </template>

        <StEmpty v-if="!habits.length" :loading="loading" fill text="还没有打卡习惯" />
        <div v-else>
          <div v-for="habit in visibleHabits" :key="habit.id ?? habit.name" class="ui-row">
            <div class="ui-row__main">
              <div class="flex items-center gap-2">
                <span class="ui-row__title">{{ habit.name }}</span>
                <span v-if="progress(habit) >= 100" class="ui-chip ui-chip--accent">已达成</span>
              </div>
              <div class="mt-1.5 flex items-center gap-2">
                <div class="ui-bar w-24 flex-none">
                  <div class="ui-bar__fill" :style="{ width: `${progress(habit)}%` }" />
                </div>
                <span class="ui-num text-[11px] text-gray-400">
                  {{ habit.today_count ?? 0 }} / {{ habit.daily_target || 1 }}
                  {{ habit.unit || '次' }}
                </span>
              </div>
            </div>
            <VButton
              v-if="habit.id && progress(habit) < 100"
              size="sm"
              type="secondary"
              :loading="quickLogging === habit.id"
              @click="onQuickLog(habit)"
            >
              {{ habit.input_mode === 'manual' ? '录入' : '打卡' }}
            </VButton>
          </div>
          <div v-if="hiddenHabits" class="px-[18px] pt-1 text-[11px] text-gray-400">
            另有 {{ hiddenHabits }} 个习惯
          </div>
        </div>
      </StCard>

      <!-- 今日课程 -->
      <StCard
        class="xl:col-span-4"
        title="今日课程"
        :meta="todayCourses.length ? `${todayCourses.length} 节` : ''"
      >
        <template #actions>
          <button
            type="button"
            class="text-xs text-gray-400 transition-colors hover:text-gray-900"
            @click="router.push('/stellora/schedule')"
          >
            课表
          </button>
        </template>

        <StEmpty v-if="!todayCourses.length" fill :loading="loading" text="今天没有课">
          <button
            v-if="!loading"
            type="button"
            class="text-xs text-gray-400 underline-offset-2 hover:text-gray-900 hover:underline"
            @click="router.push('/stellora/schedule')"
          >
            查看本周课表
          </button>
        </StEmpty>
        <div v-else>
          <div v-for="course in todayCourses" :key="course.id ?? course.name" class="ui-row">
            <span class="ui-num w-[86px] flex-none text-xs text-gray-500">{{ courseTime(course) }}</span>
            <div class="ui-row__main">
              <div class="ui-row__title">{{ course.name }}</div>
              <div v-if="course.location" class="ui-row__desc">{{ course.location }}</div>
            </div>
            <VTag v-if="course.week_mode && course.week_mode !== 'all'" theme="secondary">
              {{ WEEK_MODE_LABELS[course.week_mode] ?? course.week_mode }}
            </VTag>
          </div>
        </div>
      </StCard>

      <!-- 即将到来 -->
      <StCard class="xl:col-span-4" title="即将到来" meta="未来 30 天">
        <StEmpty v-if="!upcomingRows.length" :loading="loading" fill text="近期没有续费与纪念日" />
        <div v-else>
          <div v-for="row in upcomingRows" :key="row.key" class="ui-row">
            <span class="ui-icon-btn">
              <component :is="row.icon" />
            </span>
            <div class="ui-row__main">
              <div class="ui-row__title">{{ row.title }}</div>
              <div class="ui-row__desc">{{ row.description }}</div>
            </div>
            <div class="text-right">
              <div class="ui-num text-[13px] font-medium text-gray-900">{{ row.value }}</div>
              <div v-if="row.hint" class="text-[11px] text-gray-400">{{ row.hint }}</div>
            </div>
          </div>
        </div>
      </StCard>

      <!-- 月度小结 -->
      <StCard class="xl:col-span-4" title="月度小结" :meta="month">
        <div class="flex flex-1 flex-col px-5 py-4">
          <div class="flex items-center justify-between border-b border-[var(--ui-line-soft)] pb-2.5 text-[13px]">
            <span class="text-gray-500">有记录的日子</span>
            <span class="ui-num font-medium text-gray-900">{{ receipt?.recorded_days ?? 0 }} 天</span>
          </div>
          <div class="flex items-center justify-between border-b border-[var(--ui-line-soft)] py-2.5 text-[13px]">
            <span class="text-gray-500">AI 任务</span>
            <span class="ui-num font-medium text-gray-900">{{ receipt?.ai_tasks ?? '—' }}</span>
          </div>
          <div class="mt-auto pt-3">
            <div class="mb-2 text-[11px] text-gray-400">心情分布</div>
            <div class="flex h-2 overflow-hidden rounded-full bg-gray-100">
              <span
                v-for="mood in moodOrder"
                :key="mood"
                :style="{
                  width: `${((receipt?.mood_days?.[mood] ?? 0) / Math.max(1, moodTotal)) * 100}%`,
                  backgroundColor: MOOD_TINTS[mood],
                }"
              />
            </div>
            <div class="mt-2 flex flex-wrap gap-x-3 gap-y-1">
              <span v-for="mood in moodOrder" :key="mood" class="ui-mood-legend">
                <span class="h-1.5 w-1.5 rounded-full" :style="{ backgroundColor: MOOD_TINTS[mood] }" />
                {{ MOODS[mood].label }}
                <span class="ui-num text-gray-400">{{ receipt?.mood_days?.[mood] ?? 0 }}</span>
              </span>
            </div>
          </div>
        </div>
      </StCard>

      <!-- 心情年历 -->
      <StCard
        class="xl:col-span-12"
        title="心情年历"
        :meta="
          moodYear
            ? `${moodYear.year} 年 · ${Object.keys(moodYear.days).length} 天有记录 · 最长连续 ${streak} 天`
            : ''
        "
      >
        <div v-if="moodYear" class="overflow-x-auto px-5 py-4">
          <svg
            class="block h-auto w-full"
            :viewBox="`0 0 ${gridWidth} ${gridHeight}`"
            role="img"
            aria-label="心情年历"
          >
            <text
              v-for="label in gridLabels"
              :key="label.index"
              :x="26 + label.index * STEP"
              y="10"
              class="fill-gray-400 text-[10px]"
            >
              {{ label.label }}
            </text>
            <template v-for="(short, row) in ['一', '', '三', '', '五', '', '日']" :key="row">
              <text v-if="short" x="0" :y="20 + row * STEP + 10" class="fill-gray-400 text-[10px]">
                {{ short }}
              </text>
            </template>
            <template v-for="(week, column) in moodGrid" :key="column">
              <rect
                v-for="(cell, row) in week"
                :key="cell.date"
                :x="26 + column * STEP"
                :y="20 + row * STEP"
                :width="CELL"
                :height="CELL"
                rx="3"
                :fill="cell.mood ? MOOD_TINTS[cell.mood] : cell.inYear ? '#f1f1f4' : 'transparent'"
              >
                <title>{{ cellTitle(cell) }}</title>
              </rect>
            </template>
          </svg>
        </div>
        <StEmpty v-else :loading="loading" fill text="今年还没有心情记录" />
        <template #footer>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span v-for="mood in moodOrder" :key="mood" class="ui-mood-legend">
              <span class="h-2 w-2 rounded-[3px]" :style="{ backgroundColor: MOOD_TINTS[mood] }" />
              {{ MOODS[mood].label }}
              <span class="ui-num text-gray-400">{{ moodCounts[mood] }}</span>
            </span>
          </div>
          <span>来自 App 最近一次同步</span>
        </template>
      </StCard>
    </div>
  </div>
</template>
