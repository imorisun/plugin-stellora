<script setup lang="ts">
import { computed } from 'vue'
import type { Expense } from '@/api/types'
import { today } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ expense: Expense | null; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const initial = computed(() => ({
  amount: props.expense?.amount ?? '',
  purpose: props.expense?.purpose ?? '',
  category: props.expense?.category ?? '',
  date: props.expense?.date ?? today(),
}))
</script>

<template>
  <StFormModal
    :title="props.expense ? '编辑账目' : '记一笔'"
    form-id="stellora-expense-form"
    :submitting="props.submitting"
    :initial="initial"
    @close="emit('close')"
    @submit="emit('submit', $event)"
  >
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <FormKit
        name="amount"
        type="number"
        label="金额"
        step="0.01"
        min="0.01"
        validation="required|min:0.01"
      />
      <FormKit name="date" type="date" label="日期" />
    </div>
    <FormKit
      name="purpose"
      type="text"
      label="用途"
      validation="required|max:500"
      placeholder="例如：午餐"
    />
    <FormKit
      name="category"
      type="text"
      label="分类"
      help="留空时归入「餐饮」"
      placeholder="例如：餐饮、交通、购物"
    />
  </StFormModal>
</template>
