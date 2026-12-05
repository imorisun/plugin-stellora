<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { VAlert, VButton, VPagination } from '@halo-dev/components'
import RiDeleteBinLine from '~icons/ri/delete-bin-line'
import RiPencilLine from '~icons/ri/pencil-line'
import { stelloraApi } from '@/api/client'
import type { Subscription } from '@/api/types'
import SubscriptionEditingModal from '@/components/modals/SubscriptionEditingModal.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { daysUntil, formatMoney, SUBSCRIPTION_CYCLE_LABELS } from '@/utils/format'

const upcoming = ref<Subscription[]>([])
const upcomingError = ref('')
const { submitting, run } = useAction()

const { items, total, page, pageSize, loading, error, fetchList } = usePagedList<Subscription>(
  (params) => stelloraApi.subscriptions.list(params),
)

const upcomingTotal = () => upcoming.value.reduce((sum, item) => sum + (item.amount ?? 0), 0)

async function loadUpcoming() {
  upcomingError.value = ''
  try {
    upcoming.value =
      (await stelloraApi.subscriptions.upcoming({ within_days: 30, page_size: 100 })).items ?? []
  } catch {
    upcomingError.value = '暂时无法读取即将续费的订阅'
  }
}

onMounted(() => {
  fetchList()
  loadUpcoming()
})

watch(items, loadUpcoming)

const editing = ref<Subscription | null>(null)
const editingVisible = ref(false)

function openCreate() {
  editing.value = null
  editingVisible.value = true
}

function openEdit(subscription: Subscription) {
  editing.value = subscription
  editingVisible.value = true
}

async function onSave(data: Record<string, unknown>) {
  const id = editing.value?.id
  const success = await run(() =>
    id ? stelloraApi.subscriptions.update(id, data) : stelloraApi.subscriptions.create(data),
  )
  if (success) {
    editingVisible.value = false
    await fetchList()
  }
}

function onDelete(subscription: Subscription) {
  if (!subscription.id) return
  confirmDelete(`确定删除订阅「${subscription.name}」吗？删除后不可恢复。`, async () => {
    await stelloraApi.subscriptions.remove(subscription.id as string)
    await fetchList()
  })
}

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}

/** 续费日已经进入提醒窗口或已过期时给出提示。 */
function isUrgent(subscription: Subscription): boolean {
  const days = daysUntil(subscription.next_renewal)
  return days !== null && days <= (subscription.remind_days_before ?? 0)
}

/** 距离续费还剩几天，正数表示未来，负数表示已过期。 */
function dueText(subscription: Subscription): string {
  const days = daysUntil(subscription.next_renewal)
  if (days === null) return '未设置续费日'
  if (days < 0) return `已过期 ${-days} 天`
  if (days === 0) return '今天续费'
  return `还有 ${days} 天`
}

defineExpose({ openCreate })
</script>

<template>
  <div class="flex flex-col gap-4">
    <VAlert v-if="upcomingError" type="warning" :description="upcomingError" />

    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div class="ui-card px-[18px] py-4">
        <div class="text-xs text-gray-500">未来 30 天续费</div>
        <div class="ui-metric__value mt-1 text-[24px]">{{ upcoming.length }} 笔</div>
        <div class="ui-metric__label">合计 {{ formatMoney(upcomingTotal()) }}</div>
      </div>

      <div class="ui-card px-[18px] py-4 md:col-span-2">
        <div class="flex items-center justify-between">
          <span class="text-xs text-gray-500">最近需要处理的订阅</span>
          <span class="text-xs text-gray-400">按续费日排序</span>
        </div>
        <div v-if="upcoming.length" class="mt-3 flex flex-wrap gap-2">
          <span
            v-for="item in upcoming.slice(0, 8)"
            :key="item.id ?? item.name"
            class="ui-chip"
            :class="isUrgent(item) ? 'ui-chip--danger' : ''"
          >
            {{ item.name }} · {{ dueText(item) }}
          </span>
        </div>
        <div v-else class="ui-metric__label mt-2">30 天内没有需要续费的订阅</div>
      </div>
    </div>

    <VAlert v-if="error" type="error" title="订阅加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">还没有订阅，添加后可以统一管理续费</span>
        <VButton type="secondary" @click="openCreate">新建订阅</VButton>
      </div>
    </div>

    <section v-else class="ui-card">
      <header class="ui-subhd">
        <span class="text-[13px] font-medium text-gray-900">全部订阅</span>
        <span class="text-xs text-gray-400">{{ total }} 项</span>
      </header>

      <div v-for="subscription in items" :key="subscription.id ?? subscription.name" class="ui-row">
        <div class="ui-row__main">
          <div class="flex min-w-0 items-center gap-2">
            <span class="ui-row__title">{{ subscription.name }}</span>
            <span class="ui-chip">
              {{ SUBSCRIPTION_CYCLE_LABELS[subscription.cycle] ?? subscription.cycle }}
            </span>
          </div>
          <div class="ui-row__desc">
            {{ [subscription.bound_account, subscription.note].filter(Boolean).join(' · ') || '未填写账号说明' }}
          </div>
        </div>

        <div class="w-[150px] flex-none text-right">
          <div class="ui-num text-xs text-gray-500">
            {{ subscription.next_renewal || '未设置续费日' }}
          </div>
          <div
            class="text-xs"
            :class="isUrgent(subscription) ? 'font-medium text-[#b43a3e]' : 'text-gray-400'"
          >
            {{ dueText(subscription) }}
          </div>
        </div>

        <span class="ui-num w-20 flex-none text-right text-[13px] font-medium text-gray-900">
          {{ formatMoney(subscription.amount) }}
        </span>

        <div class="ui-row__actions">
          <button type="button" class="ui-icon-btn" title="编辑" @click="openEdit(subscription)">
            <RiPencilLine />
          </button>
          <button
            type="button"
            class="ui-icon-btn hover:!text-[#e5484d]"
            title="删除"
            @click="onDelete(subscription)"
          >
            <RiDeleteBinLine />
          </button>
        </div>
      </div>
    </section>

    <div v-if="total > pageSize" class="flex items-center justify-between px-1">
      <span class="text-xs text-gray-400">共 <span class="ui-num">{{ total }}</span> 项</span>
      <VPagination
        :page="page"
        :size="pageSize"
        :total="total"
        :size-options="[10, 20, 50, 100]"
        @change="onPageChange"
      />
    </div>

    <SubscriptionEditingModal
      v-if="editingVisible"
      :key="editing?.id ?? 'new'"
      :subscription="editing"
      :submitting="submitting"
      @close="editingVisible = false"
      @submit="onSave"
    />
  </div>
</template>
