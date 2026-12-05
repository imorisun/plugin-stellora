<script setup lang="ts">
import { ref } from 'vue'
import { VButton, VLoading, VPageHeader } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiCalendarScheduleLine from '~icons/ri/calendar-schedule-line'
import ScheduleProfiles from '@/components/schedule/ScheduleProfiles.vue'
import CourseBoard from '@/components/schedule/CourseBoard.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { useStelloraStatus } from '@/composables/useStelloraStatus'

const { status, configured, load } = useStelloraStatus()
load()

const tab = ref<'courses' | 'routines'>('courses')
const tabs: { id: 'courses' | 'routines'; label: string }[] = [
  { id: 'courses', label: '课程' },
  { id: 'routines', label: '作息' },
]

const board = ref<{ openCreate: () => void } | null>(null)
</script>

<template>
  <VPageHeader title="课表">
    <template #icon>
      <RiCalendarScheduleLine class="mr-2" />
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
      <span v-if="tab === 'routines'" class="text-xs text-gray-400">
        作息表由 App 维护，这里仅作查看
      </span>
      <VButton v-else type="secondary" size="sm" @click="board?.openCreate()">
        <template #icon>
          <RiAddLine />
        </template>
        新建课程
      </VButton>
    </div>

    <CourseBoard v-if="tab === 'courses'" ref="board" />
    <ScheduleProfiles v-else />
  </div>
</template>
