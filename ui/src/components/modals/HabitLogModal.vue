<script setup lang="ts">
import { computed } from 'vue'
import type { Habit } from '@/api/types'
import { today } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ habit: Habit; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const initial = computed(() => ({
  date: today(),
  value: props.habit.input_mode === 'manual' ? Math.max(props.habit.daily_target ?? 1, 1) : 1,
}))
</script>

<template>
  <StFormModal
    :title="`记录「${props.habit.name}」打卡`"
    form-id="stellora-habit-log-form"
    :width="460"
    :submitting="props.submitting"
    :initial="initial"
    submit-text="记录"
    @close="emit('close')"
    @submit="emit('submit', $event)"
  >
    <FormKit name="date" type="date" label="日期" validation="required" />
    <FormKit name="value" type="number" label="打卡值" min="1" validation="required|min:1" />
    <p class="text-xs text-gray-500">
      该习惯的打卡单位为「{{ props.habit.unit || '次' }}」，每日目标
      {{ props.habit.daily_target }}。
    </p>
  </StFormModal>
</template>
