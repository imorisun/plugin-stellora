<script setup lang="ts">
import { ref } from 'vue'
import { VLoading, VPageHeader, VTabbar } from '@halo-dev/components'
import RiCalendarScheduleLine from '~icons/ri/calendar-schedule-line'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import CourseBoard from '@/components/schedule/CourseBoard.vue'
import ScheduleProfiles from '@/components/schedule/ScheduleProfiles.vue'
const { status, configured, load } = useStelloraStatus()
load()

const tab = ref('courses')
const tabs = [
  { id: 'courses', label: '课程' },
  { id: 'routines', label: '作息' },
]
</script>

<template>
  <VPageHeader title="课表">
    <template #icon>
      <RiCalendarScheduleLine class="mr-2" />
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
      <CourseBoard v-if="tab === 'courses'" :configured="configured" />
      <ScheduleProfiles v-else-if="tab === 'routines'" :configured="configured" />
    </div>
  </div>
</template>
