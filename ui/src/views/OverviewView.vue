<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  VAlert,
  VButton,
  VCard,
  VEntity,
  VEntityContainer,
  VEntityField,
  VLoading,
  VPageHeader,
  VSpace,
  VStatusDot,
  VTag,
} from '@halo-dev/components'
import { useRouter } from 'vue-router'
import RiDashboardLine from '~icons/ri/dashboard-line'
import RiRefreshLine from '~icons/ri/refresh-line'
import { stelloraApi } from '@/api/client'
import type { MonthlyReceipt, MoodYear, Subscription, Todo, VerifyResult } from '@/api/types'
import StMonthFilter from '@/components/StMonthFilter.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import { buildYearGrid, countMoods, longestStreak, monthLabels } from '@/utils/calendar'
import {
  currentMonth,
  currentYear,
  dayLabel,
  errorMessage,
  formatDate,
  formatMoney,
  formatNumber,
  MOODS,
  toDate,
} from '@/utils/format'
import type { InventoryItem } from '@/api/types'
import type { Mood } from '@/api/types'

const router = useRouter()
const { status, configured, load } = useStelloraStatus()

const month = ref(currentMonth())
const receipt = ref<MonthlyReceipt | null>(null)
const receiptError = ref('')
const receiptLoading = ref(false)

const verifyResult = ref<VerifyResult | null>(null)
const verifying = ref(false)

const moodYear = ref<MoodYear | null>(null)
const moodError = ref('')
const moodLoading = ref(false)

const todos = ref<Todo[]>([])
const subscriptions = ref<Subscription[]>([])
const expiring = ref<InventoryItem[]>([])
const listsError = ref('')
const listsLoading = ref(false)

async function loadReceipt() {
  receiptLoading.value = true
  receiptError.value = ''
  try {
    receipt.value = await stelloraApi.stats.monthlyReceipt({ month: month.value })
  } catch (error) {
    receipt.value = null
    receiptError.value = errorMessage(error)
  } finally {
    receiptLoading.value = false
  }
}

async function loadMoodYear() {
  moodLoading.value = true
  moodError.value = ''
  try {
    moodYear.value = await stelloraApi.stats.moodYear({ year: Number(month.value.slice(0, 4)) })
  } catch (error) {
    moodYear.value = null
    moodError.value = errorMessage(error)
  } finally {
    moodLoading.value = false
  }
}

/** 某个月的自然日起止范围。 */
function monthRange(value: string) {
  const year = Number(value.slice(0, 4))
  const monthIndex = Number(value.slice(5, 7))
  return { from: `${value}-01`, to: formatDate(new Date(year, monthIndex, 0)) }
}

async function loadLists() {
  listsLoading.value = true
  listsError.value = ''
  const results = await Promise.allSettled([
    stelloraApi.todos.list({ status: 'pending', ...monthRange(month.value), page_size: 5 }),
    stelloraApi.subscriptions.upcoming({ within_days: 30, page_size: 5 }),
    stelloraApi.inventory.expiring({ within_days: 30, page_size: 5 }),
  ])
  const [todoResult, subscriptionResult, expiringResult] = results
  todos.value = todoResult.status === 'fulfilled' ? (todoResult.value.items ?? []) : []
  subscriptions.value =
    subscriptionResult.status === 'fulfilled' ? (subscriptionResult.value.items ?? []) : []
  expiring.value = expiringResult.status === 'fulfilled' ? (expiringResult.value.items ?? []) : []
  const failed = results.filter((result) => result.status === 'rejected')
  listsError.value = failed.length ? '部分数据暂时无法读取' : ''
  listsLoading.value = false
}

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

async function loadAll() {
  await Promise.all([loadReceipt(), loadMoodYear(), loadLists()])
}

onMounted(async () => {
  await load()
  if (!configured.value) return
  await Promise.all([verify(), loadAll()])
})

watch(month, loadAll)

const receiptCards = computed(() => {
  const data = receipt.value
  return [
    { label: '瞬间', value: formatNumber(data?.moments) },
    { label: '记录天数', value: formatNumber(data?.recorded_days) },
    {
      label: '心情记录',
      value: formatNumber(
        data?.mood_days
          ? Object.values(data.mood_days).reduce((sum, n) => sum + (n ?? 0), 0)
          : null,
      ),
    },
    { label: '完成打卡', value: formatNumber(data?.completed_check_ins) },
    { label: '完成待办', value: formatNumber(data?.completed_todos) },
    {
      label: 'AI 任务',
      value:
        data?.ai_tasks === null || data?.ai_tasks === undefined ? '—' : formatNumber(data.ai_tasks),
    },
  ]
})

const moodCounts = computed(() => countMoods(moodYear.value?.days ?? {}))
const streak = computed(() => longestStreak(moodYear.value?.days ?? {}))
const moodGrid = computed(() =>
  buildYearGrid(Number(moodYear.value?.year ?? currentYear()), moodYear.value?.days ?? {}),
)
const gridLabels = computed(() => monthLabels(moodGrid.value))

/** SVG 网格尺寸：格子 12px，间距 3px。 */
const CELL = 12
const STEP = 15
const gridWidth = computed(() => 30 + moodGrid.value.length * STEP)
const gridHeight = 20 + 7 * STEP
const moodOrder: Mood[] = ['great', 'good', 'okay', 'bad', 'awful']

function cellTitle(cell: { date: string; mood: Mood | null }) {
  return cell.mood ? `${cell.date} · ${MOODS[cell.mood].label}` : cell.date
}

const connection = computed(() => {
  if (!verifyResult.value) return { state: 'default' as const, text: '尚未检查' }
  if (verifyResult.value.valid) return { state: 'success' as const, text: '已连接 Stellora' }
  return { state: 'error' as const, text: '连接失败' }
})

interface PanelRow {
  key: string
  title: string
  description?: string
  hint?: string
  value?: string
  tag?: string
  tone?: 'default' | 'primary' | 'secondary' | 'danger'
}

/** 首页三块「近期事项」卡片，统一成同一种行结构以便共用模板。 */
const panels = computed(() => [
  {
    title: '本月待办',
    path: '/stellora/todos',
    empty: '本月没有未完成的待办',
    rows: todos.value.map<PanelRow>((todo) => ({
      key: todo.id ?? todo.title,
      title: todo.title,
      description: todo.date || undefined,
      hint: todo.time || undefined,
      tag: todo.priority === 2 ? '高' : undefined,
      tone: 'danger' as const,
    })),
  },
  {
    title: '30 天内续费',
    path: '/stellora/ledger',
    empty: '30 天内没有需要续费的订阅',
    rows: subscriptions.value.map<PanelRow>((subscription) => ({
      key: subscription.id ?? subscription.name,
      title: subscription.name,
      hint: dayLabel(subscription.next_renewal),
      value: formatMoney(subscription.amount),
    })),
  },
  {
    title: '30 天内到期物品',
    path: '/stellora/inventory',
    empty: '30 天内没有到期的物品',
    rows: expiring.value.map<PanelRow>((item) => ({
      key: item.id ?? item.name,
      title: item.name,
      description: item.location || undefined,
      hint: `${toDate(item.expires_at)} 到期 · ${dayLabel(item.expires_at)}`,
    })),
  },
])
</script>

<template>
  <VPageHeader title="概览">
    <template #icon>
      <RiDashboardLine class="mr-2" />
    </template>
    <template #actions>
      <StMonthFilter v-model="month" />
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="m-0 flex flex-col gap-4 md:m-4">
    <!-- 连接状态 -->
    <VCard :body-class="['!px-4 !py-3']">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <VStatusDot :state="connection.state" :text="connection.text" />
          <span v-if="verifyResult?.message" class="text-xs text-gray-500">{{
            verifyResult.message
          }}</span>
        </div>
        <VButton size="sm" type="default" :loading="verifying" @click="verify">
          <template #icon>
            <RiRefreshLine />
          </template>
          重新检查
        </VButton>
      </div>
    </VCard>

    <VAlert
      v-if="verifyResult && !verifyResult.valid"
      type="error"
      title="无法读取 Stellora 数据"
      :description="verifyResult.message || '请检查插件设置中的 API 密钥'"
    />

    <!-- 月度小票 -->
    <VCard :body-class="['!p-4']">
      <template #header>
        <div class="flex items-center justify-between px-4 py-3">
          <span class="text-base font-semibold text-gray-900">月度小票</span>
          <span class="text-xs text-gray-500">{{ month }}</span>
        </div>
      </template>
      <VLoading v-if="receiptLoading" />
      <VAlert
        v-else-if="receiptError"
        type="error"
        title="月度小票加载失败"
        :description="receiptError"
      >
        <template #actions>
          <VButton size="sm" @click="loadReceipt">重试</VButton>
        </template>
      </VAlert>
      <template v-else-if="receipt">
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div
            v-for="card in receiptCards"
            :key="card.label"
            class="rounded-lg bg-gray-50 px-3 py-2.5"
          >
            <div class="text-xl font-semibold tabular-nums text-gray-900">{{ card.value }}</div>
            <div class="text-xs text-gray-500">{{ card.label }}</div>
          </div>
        </div>
        <div
          class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2.5"
        >
          <div class="flex items-baseline gap-3">
            <span class="text-xs text-gray-500">本月支出</span>
            <span class="text-2xl font-semibold tabular-nums text-gray-900">{{
              formatMoney(receipt.spending)
            }}</span>
          </div>
          <VSpace>
            <span
              v-for="mood in moodOrder"
              :key="mood"
              class="flex items-center gap-1 text-xs text-gray-600"
            >
              <span
                class="h-2.5 w-2.5 rounded-full"
                :style="{ backgroundColor: MOODS[mood].color }"
              />
              {{ MOODS[mood].label }} {{ receipt.mood_days?.[mood] ?? 0 }}
            </span>
          </VSpace>
        </div>
      </template>
    </VCard>

    <!-- 心情年历 -->
    <VCard :body-class="['!p-4']">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-baseline gap-3">
          <span class="text-base font-semibold text-gray-900">心情年历</span>
          <span class="text-xs text-gray-500">{{ moodYear?.year ?? month.slice(0, 4) }}</span>
        </div>
        <div v-if="moodYear" class="flex flex-wrap items-center gap-3 text-xs text-gray-600">
          <span
            >记录
            <b class="tabular-nums text-gray-900">{{ Object.keys(moodYear.days).length }}</b>
            天</span
          >
          <span
            >最长连续 <b class="tabular-nums text-gray-900">{{ streak }}</b> 天</span
          >
          <span v-for="mood in moodOrder" :key="mood" class="flex items-center gap-1">
            <span
              class="h-2.5 w-2.5 rounded-full"
              :style="{ backgroundColor: MOODS[mood].color }"
            />
            {{ MOODS[mood].label }} {{ moodCounts[mood] }}
          </span>
        </div>
      </div>
      <VLoading v-if="moodLoading" />
      <VAlert v-else-if="moodError" type="error" title="心情年历加载失败" :description="moodError">
        <template #actions>
          <VButton size="sm" @click="loadMoodYear">重试</VButton>
        </template>
      </VAlert>
      <div v-else class="mt-3 overflow-x-auto">
        <svg
          class="block h-auto"
          :viewBox="`0 0 ${gridWidth} ${gridHeight}`"
          :style="{ maxWidth: `${gridWidth}px` }"
          role="img"
          aria-label="心情年历"
        >
          <text
            v-for="label in gridLabels"
            :key="label.index"
            :x="30 + label.index * STEP"
            y="12"
            class="fill-gray-500 text-[10px]"
          >
            {{ label.label }}
          </text>
          <template v-for="(short, row) in ['一', '', '三', '', '五', '', '日']" :key="row">
            <text v-if="short" x="0" :y="20 + row * STEP + 10" class="fill-gray-500 text-[10px]">
              {{ short }}
            </text>
          </template>
          <g>
            <template v-for="(week, column) in moodGrid" :key="column">
              <rect
                v-for="(cell, row) in week"
                :key="cell.date"
                :x="30 + column * STEP"
                :y="20 + row * STEP"
                :width="CELL"
                :height="CELL"
                rx="2"
                :fill="cell.mood ? MOODS[cell.mood].color : cell.inYear ? '#e5e7eb' : 'transparent'"
                :class="cell.inYear ? 'cursor-pointer' : ''"
              >
                <title>{{ cellTitle(cell) }}</title>
              </rect>
            </template>
          </g>
        </svg>
      </div>
    </VCard>

    <!-- 近期事项 -->
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <VCard v-for="panel in panels" :key="panel.title" :body-class="['!p-0']">
        <template #header>
          <div class="flex items-center justify-between px-4 py-3">
            <span class="text-base font-semibold text-gray-900">{{ panel.title }}</span>
            <button
              type="button"
              class="text-xs text-secondary hover:underline"
              @click="router.push(panel.path)"
            >
              查看全部
            </button>
          </div>
        </template>
        <VLoading v-if="listsLoading" />
        <VAlert
          v-else-if="listsError && !panel.rows.length"
          type="warning"
          :description="listsError"
        />
        <div v-else-if="!panel.rows.length" class="px-4 py-6 text-center text-sm text-gray-500">
          {{ panel.empty }}
        </div>
        <VEntityContainer v-else>
          <VEntity v-for="row in panel.rows" :key="row.key">
            <template #start>
              <VEntityField :title="row.title" :description="row.description" />
            </template>
            <template #end>
              <VSpace>
                <VTag v-if="row.tag" :theme="row.tone">{{ row.tag }}</VTag>
                <span v-if="row.hint" class="text-xs text-gray-500">{{ row.hint }}</span>
                <span
                  v-if="row.value"
                  class="text-sm font-medium tabular-nums"
                  :class="row.tone === 'danger' ? 'text-red-500' : 'text-gray-900'"
                >
                  {{ row.value }}
                </span>
              </VSpace>
            </template>
          </VEntity>
        </VEntityContainer>
      </VCard>
    </div>
  </div>
</template>
