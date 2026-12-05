<script setup lang="ts">
import { computed } from 'vue'
import type { Subscription } from '@/api/types'
import { today } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ subscription: Subscription | null; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const cycleOptions = [
  { label: '按月', value: 'month' },
  { label: '按年', value: 'year' },
  { label: '自定义', value: 'custom' },
]

const initial = computed(() => ({
  name: props.subscription?.name ?? '',
  amount: props.subscription?.amount ?? '',
  next_renewal: props.subscription?.next_renewal ?? today(),
  cycle: props.subscription?.cycle || 'month',
  remind_days_before: props.subscription?.remind_days_before ?? 3,
  bound_account: props.subscription?.bound_account ?? '',
  note: props.subscription?.note ?? '',
}))
</script>

<template>
  <StFormModal
    :title="props.subscription ? '编辑订阅' : '新建订阅'"
    form-id="stellora-subscription-form"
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
      placeholder="例如：云盘会员"
    />
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <FormKit
        name="amount"
        type="number"
        label="金额"
        step="0.01"
        min="0"
        validation="required|min:0"
      />
      <FormKit name="next_renewal" type="date" label="下次续费日" validation="required" />
      <FormKit name="cycle" type="select" label="周期" :options="cycleOptions" />
      <FormKit name="remind_days_before" type="number" label="提前提醒（天）" min="0" max="90" />
    </div>
    <FormKit name="bound_account" type="text" label="绑定账号" />
    <FormKit name="note" type="textarea" label="备注" rows="3" />
  </StFormModal>
</template>
