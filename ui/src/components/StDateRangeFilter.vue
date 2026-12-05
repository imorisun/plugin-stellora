<script setup lang="ts">
import { computed } from 'vue'
import type { DatePreset } from '@/utils/format'

const props = defineProps<{ modelValue?: DatePreset; label?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: DatePreset] }>()

const items = [
  { label: '全部时间', value: '' },
  { label: '今天', value: 'today' },
  { label: '本周', value: 'thisWeek' },
  { label: '本月', value: 'thisMonth' },
  { label: '未来 7 天', value: 'next7' },
]

const selected = computed({
  get: () => props.modelValue ?? '',
  set: (value: string | number | boolean) =>
    emit('update:modelValue', String(value ?? '') as DatePreset),
})
</script>

<template>
  <FilterDropdown v-model="selected" :label="props.label ?? '时间'" :items="items" />
</template>
