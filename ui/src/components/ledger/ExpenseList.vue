<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { VAlert, VButton, VPagination } from '@halo-dev/components'
import RiDeleteBinLine from '~icons/ri/delete-bin-line'
import RiPencilLine from '~icons/ri/pencil-line'
import { stelloraApi } from '@/api/client'
import type { Expense, ExpenseSummary } from '@/api/types'
import ExpenseEditingModal from '@/components/modals/ExpenseEditingModal.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { dayGroupLabel, formatMoney, shortDate, weekdayName } from '@/utils/format'

const props = defineProps<{ month?: string }>()

const summary = ref<ExpenseSummary | null>(null)
const summaryError = ref('')
const { submitting, run } = useAction()

const { items, total, page, pageSize, loading, error, fetchList, reload } = usePagedList<Expense>(
  (params) => stelloraApi.expenses.list({ ...params, month: props.month ?? '' }),
)

const categories = computed(() => summary.value?.by_category ?? [])
const maxCategory = computed(() =>
  categories.value.reduce((max, item) => Math.max(max, item.amount), 0),
)

/** 按天分组，并在组头给出当天的支出合计，方便核对每日开销。 */
const groups = computed(() => {
  const result: {
    key: string
    label: string
    detail: string
    items: Expense[]
    spent: number
    income: number
  }[] = []
  const sorted = [...items.value].sort((left, right) =>
    (right.date ?? '').localeCompare(left.date ?? ''),
  )
  sorted.forEach((expense) => {
    const key = expense.date ?? ''
    const last = result[result.length - 1]
    if (last && last.key === key) {
      last.items.push(expense)
      if (expense.is_income) last.income += expense.amount ?? 0
      else last.spent += expense.amount ?? 0
      return
    }
    const label = key ? dayGroupLabel(key) : '未记录日期'
    result.push({
      key: key || 'none',
      label,
      detail: key
        ? label === shortDate(key)
          ? weekdayName(key)
          : `${shortDate(key)} · ${weekdayName(key)}`
        : '',
      items: [expense],
      spent: expense.is_income ? 0 : (expense.amount ?? 0),
      income: expense.is_income ? (expense.amount ?? 0) : 0,
    })
  })
  return result
})

const editing = ref<Expense | null>(null)
const editingVisible = ref(false)

async function loadSummary() {
  summaryError.value = ''
  try {
    summary.value = await stelloraApi.expenses.summary({ month: props.month ?? '' })
  } catch {
    summaryError.value = '暂时无法读取汇总'
  }
}

onMounted(() => {
  fetchList()
  loadSummary()
})

watch(
  () => props.month,
  () => {
    reload()
    loadSummary()
  },
)

function openCreate() {
  editing.value = null
  editingVisible.value = true
}

function openEdit(expense: Expense) {
  editing.value = expense
  editingVisible.value = true
}

async function onSave(data: Record<string, unknown>) {
  const id = editing.value?.id
  const success = await run(() =>
    id ? stelloraApi.expenses.update(id, data) : stelloraApi.expenses.create(data),
  )
  if (success) {
    editingVisible.value = false
    await Promise.all([fetchList(), loadSummary()])
  }
}

function onDelete(expense: Expense) {
  if (!expense.id) return
  confirmDelete(`确定删除账目「${expense.purpose}」吗？删除后不可恢复。`, async () => {
    await stelloraApi.expenses.remove(expense.id as string)
    await Promise.all([fetchList(), loadSummary()])
  })
}

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}

function categoryColor(index: number): string {
  const palette = ['#5b8def', '#10b981', '#f59e0b', '#f472b6', '#8b5cf6', '#14b8a6', '#eab308', '#94a3b8']
  return palette[index % palette.length] ?? '#94a3b8'
}

defineExpose({ openCreate })
</script>

<template>
  <div class="flex flex-col gap-4">
    <VAlert v-if="summaryError" type="warning" :description="summaryError" />

    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div class="ui-card px-[18px] py-4">
        <div class="text-xs text-gray-500">支出总额</div>
        <div class="ui-metric__value mt-1 text-[24px]">
          {{ formatMoney(summary?.total_amount ?? 0) }}
        </div>
        <div class="ui-metric__label">{{ props.month || '本月' }} · 仅统计支出</div>
      </div>

      <div class="ui-card px-[18px] py-4">
        <div class="text-xs text-gray-500">支出笔数</div>
        <div class="ui-metric__value mt-1 text-[24px]">{{ summary?.count ?? '—' }}</div>
        <div class="ui-metric__label">不含收入记录</div>
      </div>

      <div class="ui-card px-[18px] py-4">
        <div class="text-xs text-gray-500">分类分布</div>
        <div v-if="categories.length" class="mt-3 space-y-2">
          <div
            v-for="(item, index) in categories.slice(0, 3)"
            :key="item.category"
            class="flex items-center gap-2"
          >
            <span class="w-14 flex-none truncate text-xs text-gray-600">{{ item.category }}</span>
            <div class="ui-bar ui-bar--lg flex-1">
              <div
                class="ui-bar__fill"
                :style="{
                  width: `${maxCategory ? (item.amount / maxCategory) * 100 : 0}%`,
                  backgroundColor: categoryColor(index),
                }"
              />
            </div>
            <span class="ui-num w-16 flex-none text-right text-xs text-gray-500">
              {{ formatMoney(item.amount) }}
            </span>
          </div>
        </div>
        <div v-else class="ui-metric__label">本月暂无支出</div>
      </div>
    </div>

    <VAlert v-if="error" type="error" title="账目加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">{{ props.month || '本月' }}还没有账目</span>
        <VButton type="secondary" @click="openCreate">记一笔</VButton>
      </div>
    </div>

    <template v-else>
      <section v-for="group in groups" :key="group.key" class="ui-card">
        <header class="ui-subhd">
          <span class="text-[13px] font-medium text-gray-900">{{ group.label }}</span>
          <span class="text-xs text-gray-400">{{ group.detail }}</span>
          <span class="flex-1" />
          <span v-if="group.spent" class="ui-num text-xs text-gray-500">
            支出 {{ formatMoney(group.spent) }}
          </span>
          <span v-if="group.income" class="ui-num text-xs text-[#067a58]">
            收入 +{{ formatMoney(group.income) }}
          </span>
        </header>

        <div v-for="expense in group.items" :key="expense.id ?? expense.purpose" class="ui-row">
          <span
            class="h-7 w-1 flex-none rounded-full"
            :style="{
              backgroundColor: categoryColor(
                categories.findIndex((item) => item.category === expense.category),
              ),
            }"
          />
          <div class="ui-row__main">
            <div class="flex min-w-0 items-center gap-2">
              <span class="ui-row__title">{{ expense.purpose }}</span>
              <span v-if="expense.is_income" class="ui-chip ui-chip--accent">收入</span>
            </div>
            <div class="ui-row__desc">
              {{ [expense.category, expense.subcategory].filter(Boolean).join(' · ') || '未分类' }}
            </div>
          </div>

          <span
            class="ui-num w-24 flex-none text-right text-[13px] font-medium"
            :class="expense.is_income ? 'text-[#067a58]' : 'text-gray-900'"
          >
            {{ expense.is_income ? '+' : '-' }}{{ formatMoney(expense.amount) }}
          </span>

          <div class="ui-row__actions">
            <button type="button" class="ui-icon-btn" title="编辑" @click="openEdit(expense)">
              <RiPencilLine />
            </button>
            <button
              type="button"
              class="ui-icon-btn hover:!text-[#e5484d]"
              title="删除"
              @click="onDelete(expense)"
            >
              <RiDeleteBinLine />
            </button>
          </div>
        </div>
      </section>

      <div v-if="total > pageSize" class="flex items-center justify-between px-1">
        <span class="text-xs text-gray-400">共 <span class="ui-num">{{ total }}</span> 笔</span>
        <VPagination
          :page="page"
          :size="pageSize"
          :total="total"
          :size-options="[10, 20, 50, 100]"
          @change="onPageChange"
        />
      </div>
    </template>

    <ExpenseEditingModal
      v-if="editingVisible"
      :key="editing?.id ?? 'new'"
      :expense="editing"
      :submitting="submitting"
      @close="editingVisible = false"
      @submit="onSave"
    />
  </div>
</template>
