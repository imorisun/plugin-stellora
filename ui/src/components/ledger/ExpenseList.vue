<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { VButton, VCard, VEntity, VEntityField, VSpace, VTag } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import { stelloraApi } from '@/api/client'
import type { Expense, ExpenseSummary } from '@/api/types'
import ExpenseEditingModal from '@/components/modals/ExpenseEditingModal.vue'
import StListCard from '@/components/StListCard.vue'
import StMonthFilter from '@/components/StMonthFilter.vue'
import StRowActions from '@/components/StRowActions.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { formatMoney } from '@/utils/format'

const props = defineProps<{ configured: boolean }>()

const month = ref('')
const summary = ref<ExpenseSummary | null>(null)
const summaryError = ref('')
const { submitting, run } = useAction()

const { items, total, page, pageSize, loading, error, fetchList, reload } = usePagedList<Expense>(
  (params) => stelloraApi.expenses.list({ ...params, month: month.value }),
)

const categories = computed(() => summary.value?.by_category ?? [])
const totalAmount = computed(() => summary.value?.total_amount ?? 0)
/** 分类占比条的配色，与 Stellora 模块主色保持一致的中性色阶。 */
const CATEGORY_COLORS = [
  '#3b82f6',
  '#22c55e',
  '#f97316',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#eab308',
  '#64748b',
]

const editing = ref<Expense | null>(null)
const editingVisible = ref(false)

async function loadSummary() {
  summaryError.value = ''
  try {
    summary.value = await stelloraApi.expenses.summary({ month: month.value })
  } catch {
    summaryError.value = '暂时无法读取本月汇总'
  }
}

onMounted(() => {
  fetchList()
  loadSummary()
})

watch(month, () => {
  reload()
  loadSummary()
})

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
</script>

<template>
  <div class="flex flex-col gap-4">
    <StSyncHint class="mb-0" />

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <VCard>
        <div class="text-xs text-gray-500">支出总额</div>
        <div class="mt-1 text-2xl font-semibold text-gray-900">
          {{ summary ? formatMoney(summary.total_amount) : '—' }}
        </div>
        <div v-if="summaryError" class="mt-1 text-xs text-red-500">{{ summaryError }}</div>
      </VCard>
      <VCard>
        <div class="text-xs text-gray-500">支出笔数</div>
        <div class="mt-1 text-2xl font-semibold text-gray-900">{{ summary?.count ?? '—' }}</div>
        <div class="mt-1 text-xs text-gray-500">仅统计支出，不含收入</div>
      </VCard>
      <VCard>
        <div class="text-xs text-gray-500">分类分布</div>
        <div
          v-if="categories.length"
          class="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-gray-100"
        >
          <div
            v-for="(item, index) in categories"
            :key="item.category"
            :title="`${item.category} ${formatMoney(item.amount)}`"
            :style="{
              width: totalAmount ? `${(item.amount / totalAmount) * 100}%` : '0%',
              backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
            }"
          />
        </div>
        <div v-else class="mt-2 text-sm text-gray-500">本月暂无支出</div>
        <ul
          v-if="categories.length"
          class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600"
        >
          <li
            v-for="(item, index) in categories"
            :key="item.category"
            class="flex items-center gap-1.5"
          >
            <span
              class="h-2 w-2 rounded-full"
              :style="{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }"
            />
            {{ item.category }}
            <span class="text-gray-500">{{ formatMoney(item.amount) }}</span>
          </li>
        </ul>
      </VCard>
    </div>

    <StListCard
      v-model:page="page"
      v-model:page-size="pageSize"
      :loading="loading"
      :error="error"
      :total="total"
      empty-title="本月暂无账目"
      empty-message="记下第一笔支出或收入"
      @refresh="fetchList"
    >
      <template #filters>
        <StMonthFilter v-model="month" />
        <VButton v-if="props.configured" size="sm" type="secondary" @click="openCreate">
          <template #icon>
            <RiAddLine />
          </template>
          记一笔
        </VButton>
      </template>
      <template #empty-actions>
        <VButton v-if="props.configured" type="secondary" @click="openCreate">记一笔</VButton>
      </template>

      <VEntity v-for="expense in items" :key="expense.id ?? expense.purpose">
        <template #start>
          <VEntityField
            :title="expense.purpose"
            :description="
              [expense.category, expense.subcategory].filter(Boolean).join(' · ') || undefined
            "
          />
        </template>
        <template #end>
          <VSpace>
            <VTag v-if="expense.is_income" theme="secondary">收入</VTag>
            <span class="text-xs text-gray-500">{{ expense.date }}</span>
            <span
              class="text-sm font-medium tabular-nums"
              :class="expense.is_income ? 'text-green-600' : 'text-gray-900'"
            >
              {{ expense.is_income ? '+' : '-' }}{{ formatMoney(expense.amount) }}
            </span>
          </VSpace>
        </template>
        <template #dropdownItems>
          <StRowActions @edit="openEdit(expense)" @delete="onDelete(expense)" />
        </template>
      </VEntity>
    </StListCard>
  </div>

  <ExpenseEditingModal
    v-if="editingVisible"
    :key="editing?.id ?? 'new'"
    :expense="editing"
    :submitting="submitting"
    @close="editingVisible = false"
    @submit="onSave"
  />
</template>
