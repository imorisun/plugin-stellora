<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { VButton, VCard, VEntity, VEntityField, VSpace, VTag } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import { stelloraApi } from '@/api/client'
import type { Subscription } from '@/api/types'
import SubscriptionEditingModal from '@/components/modals/SubscriptionEditingModal.vue'
import StListCard from '@/components/StListCard.vue'
import StRowActions from '@/components/StRowActions.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { dayLabel, daysUntil, formatMoney, SUBSCRIPTION_CYCLE_LABELS } from '@/utils/format'

const props = defineProps<{ configured: boolean }>()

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

/** 续费日已经进入提醒窗口或已过期时给出提示。 */
function isUrgent(subscription: Subscription): boolean {
  const days = daysUntil(subscription.next_renewal)
  return days !== null && days <= (subscription.remind_days_before ?? 0)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <StSyncHint class="mb-0" />

    <VCard>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div class="text-xs text-gray-500">未来 30 天需续费</div>
          <div class="mt-1 text-2xl font-semibold text-gray-900">
            {{ upcoming.length ? `${upcoming.length} 笔` : '—' }}
          </div>
          <div v-if="upcomingError" class="mt-1 text-xs text-red-500">{{ upcomingError }}</div>
        </div>
        <div class="text-sm text-gray-600">
          合计
          <span class="font-medium tabular-nums text-gray-900">{{
            formatMoney(upcomingTotal())
          }}</span>
        </div>
      </div>
      <ul v-if="upcoming.length" class="mt-3 flex flex-wrap gap-2">
        <li
          v-for="item in upcoming"
          :key="item.id ?? item.name"
          class="flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700"
        >
          {{ item.name }}
          <span :class="isUrgent(item) ? 'font-medium text-red-500' : 'text-gray-500'">
            {{ dayLabel(item.next_renewal) }}
          </span>
        </li>
      </ul>
    </VCard>

    <StListCard
      v-model:page="page"
      v-model:page-size="pageSize"
      :loading="loading"
      :error="error"
      :total="total"
      empty-title="暂无订阅"
      empty-message="添加订阅后可以在这里统一管理续费时间"
      @refresh="fetchList"
    >
      <template #filters>
        <VButton v-if="props.configured" size="sm" type="secondary" @click="openCreate">
          <template #icon>
            <RiAddLine />
          </template>
          新建
        </VButton>
      </template>
      <template #empty-actions>
        <VButton v-if="props.configured" type="secondary" @click="openCreate">新建订阅</VButton>
      </template>

      <VEntity v-for="subscription in items" :key="subscription.id ?? subscription.name">
        <template #start>
          <VEntityField
            :title="subscription.name"
            :description="
              [subscription.bound_account, subscription.note].filter(Boolean).join(' · ') ||
              undefined
            "
          />
        </template>
        <template #end>
          <VSpace>
            <VTag>{{ SUBSCRIPTION_CYCLE_LABELS[subscription.cycle] ?? subscription.cycle }}</VTag>
            <span
              class="text-xs"
              :class="isUrgent(subscription) ? 'font-medium text-red-500' : 'text-gray-500'"
            >
              {{ subscription.next_renewal || '未设置续费日' }}
              <template v-if="subscription.next_renewal"
                >（{{ dayLabel(subscription.next_renewal) }}）</template
              >
            </span>
            <span class="text-sm font-medium tabular-nums text-gray-900">
              {{ formatMoney(subscription.amount) }}
            </span>
          </VSpace>
        </template>
        <template #dropdownItems>
          <StRowActions @edit="openEdit(subscription)" @delete="onDelete(subscription)" />
        </template>
      </VEntity>
    </StListCard>
  </div>

  <SubscriptionEditingModal
    v-if="editingVisible"
    :key="editing?.id ?? 'new'"
    :subscription="editing"
    :submitting="submitting"
    @close="editingVisible = false"
    @submit="onSave"
  />
</template>
