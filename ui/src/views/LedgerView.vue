<script setup lang="ts">
import { ref } from 'vue'
import { VButton, VLoading, VPageHeader } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiWallet3Line from '~icons/ri/wallet-3-line'
import StMonthFilter from '@/components/StMonthFilter.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import ExpenseList from '@/components/ledger/ExpenseList.vue'
import SubscriptionList from '@/components/ledger/SubscriptionList.vue'
import { useStelloraStatus } from '@/composables/useStelloraStatus'

const { status, configured, load } = useStelloraStatus()
load()

const tab = ref<'expenses' | 'subscriptions'>('expenses')
const month = ref('')
const tabs: { id: 'expenses' | 'subscriptions'; label: string }[] = [
  { id: 'expenses', label: '支出' },
  { id: 'subscriptions', label: '订阅' },
]

const expenseList = ref<{ openCreate: () => void } | null>(null)
const subscriptionList = ref<{ openCreate: () => void } | null>(null)

/** 新建动作放在页面工具栏里，由当前页签对应的列表组件处理。 */
function openCreate() {
  if (tab.value === 'expenses') expenseList.value?.openCreate()
  else subscriptionList.value?.openCreate()
}
</script>

<template>
  <VPageHeader title="账本">
    <template #icon>
      <RiWallet3Line class="mr-2" />
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="ui-page">
    <div class="ui-toolbar">
      <div class="ui-seg">
        <button
          v-for="item in tabs"
          :key="item.id"
          type="button"
          class="ui-seg__item"
          :class="{ 'ui-seg__item--active': tab === item.id }"
          @click="tab = item.id"
        >
          {{ item.label }}
        </button>
      </div>
      <span class="flex-1" />
      <StMonthFilter v-if="tab === 'expenses'" v-model="month" />
      <VButton type="secondary" size="sm" @click="openCreate">
        <template #icon>
          <RiAddLine />
        </template>
        {{ tab === 'expenses' ? '记一笔' : '新建订阅' }}
      </VButton>
    </div>

    <ExpenseList v-if="tab === 'expenses'" ref="expenseList" :month="month" />
    <SubscriptionList v-else ref="subscriptionList" />
  </div>
</template>
