<script setup lang="ts">
import { computed } from 'vue'
import OverviewView from '@/views/OverviewView.vue'
import MomentsView from '@/views/MomentsView.vue'
import TodosView from '@/views/TodosView.vue'
import HabitsView from '@/views/HabitsView.vue'
import LedgerView from '@/views/LedgerView.vue'
import MemoriesView from '@/views/MemoriesView.vue'
import ScheduleView from '@/views/ScheduleView.vue'
import InventoryView from '@/views/InventoryView.vue'

const views = {
  overview: OverviewView,
  moments: MomentsView,
  todos: TodosView,
  habits: HabitsView,
  ledger: LedgerView,
  memories: MemoriesView,
  schedule: ScheduleView,
  inventory: InventoryView,
} as const

const page = computed(() => {
  const value = new URLSearchParams(location.search).get('page') ?? 'overview'
  return value in views ? (value as keyof typeof views) : 'overview'
})
</script>

<template>
  <component :is="views[page]" />
</template>
