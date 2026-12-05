<script setup lang="ts">
import { computed } from 'vue'
import type { Habit } from '@/api/types'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ habit: Habit | null; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const inputModeOptions = [
  { label: '点击打卡', value: 'tap' },
  { label: '手动录入', value: 'manual' },
]

const initial = computed(() => ({
  name: props.habit?.name ?? '',
  unit: props.habit?.unit ?? '',
  daily_target: props.habit?.daily_target ?? 1,
  reminder_time: props.habit?.reminder_time ?? '',
  input_mode: props.habit?.input_mode || 'tap',
  note: props.habit?.note ?? '',
}))
</script>

<template>
  <StFormModal
    :title="props.habit ? '编辑习惯' : '新建习惯'"
    form-id="stellora-habit-form"
    :submitting="props.submitting"
    :initial="initial"
    @close="emit('close')"
    @submit="emit('submit', $event)"
  >
    <FormKit
      name="name"
      type="text"
      label="名称"
      validation="required|max:200"
      placeholder="例如：阅读"
    />
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <FormKit
        name="daily_target"
        type="number"
        label="每日目标"
        min="1"
        validation="required|min:1"
      />
      <FormKit name="unit" type="text" label="单位" help="留空时为「次」" />
      <FormKit name="reminder_time" type="time" label="提醒时间" help="留空表示不提醒" />
      <FormKit name="input_mode" type="select" label="打卡方式" :options="inputModeOptions" />
    </div>
    <FormKit name="note" type="textarea" label="备注" rows="3" />
  </StFormModal>
</template>
