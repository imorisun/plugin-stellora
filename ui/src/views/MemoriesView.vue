<script setup lang="ts">
import { ref } from 'vue'
import { VButton, VLoading, VPageHeader } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiHandHeartLine from '~icons/ri/hand-heart-line'
import StMonthFilter from '@/components/StMonthFilter.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import AnniversaryList from '@/components/memories/AnniversaryList.vue'
import DailyAnswerList from '@/components/memories/DailyAnswerList.vue'
import TimeCapsuleList from '@/components/memories/TimeCapsuleList.vue'
import { useStelloraStatus } from '@/composables/useStelloraStatus'

const { status, configured, load } = useStelloraStatus()
load()

const tab = ref<'anniversaries' | 'daily' | 'capsules'>('anniversaries')
const month = ref('')
const tabs: { id: 'anniversaries' | 'daily' | 'capsules'; label: string }[] = [
  { id: 'anniversaries', label: '纪念日' },
  { id: 'daily', label: '每日一问' },
  { id: 'capsules', label: '时光胶囊' },
]

const createLabels: Record<string, string> = {
  anniversaries: '新建纪念日',
  daily: '写下回答',
  capsules: '新建胶囊',
}

const anniversaries = ref<{ openCreate: () => void } | null>(null)
const dailyAnswers = ref<{ openCreate: () => void } | null>(null)
const capsules = ref<{ openCreate: () => void } | null>(null)

function openCreate() {
  if (tab.value === 'anniversaries') anniversaries.value?.openCreate()
  else if (tab.value === 'daily') dailyAnswers.value?.openCreate()
  else capsules.value?.openCreate()
}
</script>

<template>
  <VPageHeader title="回顾">
    <template #icon>
      <RiHandHeartLine class="mr-2" />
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
      <StMonthFilter v-if="tab === 'daily'" v-model="month" />
      <VButton type="secondary" size="sm" @click="openCreate">
        <template #icon>
          <RiAddLine />
        </template>
        {{ createLabels[tab] }}
      </VButton>
    </div>

    <AnniversaryList v-if="tab === 'anniversaries'" ref="anniversaries" />
    <DailyAnswerList v-else-if="tab === 'daily'" ref="dailyAnswers" :month="month" />
    <TimeCapsuleList v-else ref="capsules" />
  </div>
</template>
