<script setup lang="ts">
import { computed } from 'vue'
import type { Todo } from '@/api/types'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ todo: Todo | null; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const priorityOptions = [
  { label: '普通', value: 0 },
  { label: '中', value: 1 },
  { label: '高', value: 2 },
]

const repeatOptions = [
  { label: '不重复', value: 'none' },
  { label: '每日', value: 'daily' },
  { label: '每周', value: 'weekly' },
  { label: '每月', value: 'monthly' },
]

const initial = computed(() => ({
  title: props.todo?.title ?? '',
  date: props.todo?.date ?? '',
  time: props.todo?.time ?? '',
  tag: props.todo?.tag ?? '',
  priority: props.todo?.priority ?? 0,
  repeat_rule: props.todo?.repeat_rule ?? 'none',
  note: props.todo?.note ?? '',
}))
</script>

<template>
  <StFormModal
    :title="props.todo ? '编辑待办' : '新建待办'"
    form-id="stellora-todo-form"
    :submitting="props.submitting"
    :initial="initial"
    @close="emit('close')"
    @submit="emit('submit', $event)"
  >
    <FormKit name="title" type="text" label="标题" validation="required|max:500" />
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <FormKit name="date" type="date" label="日期" help="留空时按当天处理" />
      <FormKit name="time" type="time" label="时间" />
      <FormKit name="tag" type="text" label="标签" />
      <FormKit name="priority" type="select" label="优先级" :options="priorityOptions" />
      <FormKit name="repeat_rule" type="select" label="重复" :options="repeatOptions" />
    </div>
    <FormKit name="note" type="textarea" label="备注" rows="3" />
  </StFormModal>
</template>
