<script setup lang="ts">
import { ref } from 'vue'
import { VLoading, VPageHeader, VTabbar } from '@halo-dev/components'
import RiHandHeartLine from '~icons/ri/hand-heart-line'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import AnniversaryList from '@/components/memories/AnniversaryList.vue'
import DailyAnswerList from '@/components/memories/DailyAnswerList.vue'
import TimeCapsuleList from '@/components/memories/TimeCapsuleList.vue'
const { status, configured, load } = useStelloraStatus()
load()

const tab = ref('anniversaries')
const tabs = [
  { id: 'anniversaries', label: '纪念日' },
  { id: 'daily', label: '每日一问' },
  { id: 'capsules', label: '时光胶囊' },
]
</script>

<template>
  <VPageHeader title="回顾">
    <template #icon>
      <RiHandHeartLine class="mr-2" />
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
      <AnniversaryList v-if="tab === 'anniversaries'" :configured="configured" />
      <DailyAnswerList v-else-if="tab === 'daily'" :configured="configured" />
      <TimeCapsuleList v-else-if="tab === 'capsules'" :configured="configured" />
    </div>
  </div>
</template>
