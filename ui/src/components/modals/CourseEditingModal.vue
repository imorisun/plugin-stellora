<script setup lang="ts">
import { computed } from 'vue'
import type { Course } from '@/api/types'
import { COURSE_COLORS, WEEKDAYS, WEEK_MODE_LABELS } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ course: Course | null; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const weekdayOptions = WEEKDAYS.map((label, index) => ({ label, value: index + 1 }))
const weekModeOptions = Object.entries(WEEK_MODE_LABELS).map(([value, label]) => ({ label, value }))
const colorOptions = COURSE_COLORS.map((color, index) => ({
  label: `颜色 ${index + 1}`,
  value: index,
}))

function toTimeInput(value: string | null): string {
  return value ? value.slice(0, 5) : ''
}

const initial = computed(() => ({
  name: props.course?.name ?? '',
  weekday: props.course?.weekday ?? 1,
  start_period: props.course?.start_period ?? 1,
  end_period: props.course?.end_period ?? 2,
  start_time: toTimeInput(props.course?.start_time ?? null),
  end_time: toTimeInput(props.course?.end_time ?? null),
  location: props.course?.location ?? '',
  note: props.course?.note ?? '',
  week_mode: props.course?.week_mode || 'all',
  week_list: props.course?.week_list?.join(', ') ?? '',
  color_index: props.course?.color_index ?? 0,
}))

/** 修正节次：结束节次不应早于起始节次。 */
function normalize(data: Record<string, unknown>) {
  const start = Number(data.start_period) || 1
  const end = Number(data.end_period) || start
  return {
    ...data,
    start_period: start,
    end_period: Math.max(end, start),
  }
}
</script>

<template>
  <StFormModal
    :title="props.course ? '编辑课程' : '新建课程'"
    form-id="stellora-course-form"
    :width="640"
    :submitting="props.submitting"
    :initial="initial"
    @close="emit('close')"
    @submit="emit('submit', normalize($event))"
  >
    <FormKit name="name" type="text" label="课程名称" validation="required|max:200" />
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <FormKit name="weekday" type="select" label="星期" :options="weekdayOptions" />
      <FormKit name="week_mode" type="select" label="周模式" :options="weekModeOptions" />
      <FormKit
        name="start_period"
        type="number"
        label="起始节次"
        min="1"
        validation="required|min:1"
      />
      <FormKit
        name="end_period"
        type="number"
        label="结束节次"
        min="1"
        validation="required|min:1"
      />
      <FormKit name="start_time" type="time" label="开始时间" help="留空表示未指定" />
      <FormKit name="end_time" type="time" label="结束时间" help="留空表示未指定" />
      <FormKit
        name="week_list"
        type="text"
        label="上课周次"
        help="仅周模式为「指定周」时生效，多个周次用逗号分隔，例如 1, 3, 5"
        placeholder="1, 3, 5"
      />
      <FormKit name="color_index" type="select" label="颜色" :options="colorOptions" />
    </div>
    <FormKit name="location" type="text" label="上课地点" />
    <FormKit name="note" type="textarea" label="备注" rows="3" />
  </StFormModal>
</template>
