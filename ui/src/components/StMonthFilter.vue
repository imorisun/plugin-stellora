<script setup lang="ts">
import { computed } from 'vue'
import { recentMonths } from '@/utils/format'

const props = defineProps<{ modelValue?: string; count?: number }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const items = computed(() => [{ label: '全部月份', value: '' }, ...recentMonths(props.count ?? 12)])

const selected = computed({
  get: () => props.modelValue ?? '',
  set: (value: string | number | boolean) => emit('update:modelValue', String(value ?? '')),
})
</script>

<template>
  <FilterDropdown v-model="selected" label="月份" :items="items" />
</template>
