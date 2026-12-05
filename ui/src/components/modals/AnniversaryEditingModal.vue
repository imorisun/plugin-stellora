<script setup lang="ts">
import { computed } from 'vue'
import type { Anniversary } from '@/api/types'
import { today } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ anniversary: Anniversary | null; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const initial = computed(() => ({
  name: props.anniversary?.name ?? '',
  date: props.anniversary?.date ?? today(),
  yearly_repeat: props.anniversary?.yearly_repeat ?? true,
  remind_days_before: props.anniversary?.remind_days_before ?? 7,
}))
</script>

<template>
  <StFormModal
    :title="props.anniversary ? '编辑纪念日' : '新建纪念日'"
    form-id="stellora-anniversary-form"
    :width="480"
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
      placeholder="例如：第一次露营"
    />
    <FormKit name="date" type="date" label="日期" validation="required" />
    <FormKit name="yearly_repeat" type="checkbox" label="每年重复" />
    <FormKit
      name="remind_days_before"
      type="number"
      label="提前提醒（天）"
      min="0"
      max="365"
      validation="min:0|max:365"
    />
  </StFormModal>
</template>
