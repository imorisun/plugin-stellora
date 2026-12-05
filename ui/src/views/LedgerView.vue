<script setup lang="ts">
import { ref } from 'vue'
import { VLoading, VPageHeader, VTabbar } from '@halo-dev/components'
import RiWallet3Line from '~icons/ri/wallet-3-line'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import ExpenseList from '@/components/ledger/ExpenseList.vue'
import SubscriptionList from '@/components/ledger/SubscriptionList.vue'
const { status, configured, load } = useStelloraStatus()
load()

const tab = ref('expenses')
const tabs = [
  { id: 'expenses', label: '支出' },
  { id: 'subscriptions', label: '订阅' },
]
</script>

<template>
  <VPageHeader title="账本">
    <template #icon>
      <RiWallet3Line class="mr-2" />
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="m-0 md:m-4">
    <VTabbar
      v-model:active-id="tab"
      :items="tabs"
      class="w-full !rounded-none border-b border-gray-200 bg-white pt-3"
      type="outline"
    />
    <div class="mt-4">
      <ExpenseList v-if="tab === 'expenses'" :configured="configured" />
      <SubscriptionList v-else-if="tab === 'subscriptions'" :configured="configured" />
    </div>
  </div>
</template>
