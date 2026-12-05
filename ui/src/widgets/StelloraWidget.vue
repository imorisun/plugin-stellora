<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { VAlert, VLoading } from '@halo-dev/components'
import { useRouter } from 'vue-router'
import { stelloraApi } from '@/api/client'
import type { MonthlyReceipt } from '@/api/types'
import { errorMessage, formatMoney, moodOf, MOODS } from '@/utils/format'
import type { Mood } from '@/api/types'

defineProps<{
  editMode?: boolean
  previewMode?: boolean
  config?: Record<string, unknown>
}>()

const router = useRouter()
const receipt = ref<MonthlyReceipt | null>(null)
const loading = ref(true)
const message = ref('')

onMounted(async () => {
  try {
    receipt.value = await stelloraApi.stats.monthlyReceipt({})
    message.value = ''
  } catch (error) {
    message.value = errorMessage(error)
  } finally {
    loading.value = false
  }
})

const stats = [
  { key: 'moments', label: '瞬间' },
  { key: 'recorded_days', label: '记录天数' },
  { key: 'completed_todos', label: '完成待办' },
] as const

const moodOrder: Mood[] = ['great', 'good', 'okay', 'bad', 'awful']
</script>

<template>
  <WidgetCard v-bind="$attrs" title="Stellora 月度概览">
    <div v-if="previewMode" class="flex h-full items-center justify-center text-sm text-gray-500">
      展示 Stellora 本月记录概况
    </div>
    <div v-else class="flex h-full flex-col gap-3 p-4">
      <VLoading v-if="loading" />
      <VAlert
        v-else-if="message"
        type="warning"
        title="暂时无法读取 Stellora 数据"
        :description="message"
      />
      <template v-else-if="receipt">
        <div class="grid grid-cols-3 gap-2">
          <div v-for="stat in stats" :key="stat.key" class="rounded-lg bg-gray-50 py-2 text-center">
            <div class="text-lg font-semibold text-gray-900">{{ receipt[stat.key] }}</div>
            <div class="text-xs text-gray-500">{{ stat.label }}</div>
          </div>
        </div>
        <div class="flex flex-1 items-end justify-between gap-3">
          <div>
            <div class="text-xs text-gray-500">本月支出</div>
            <div class="text-xl font-semibold text-gray-900">
              {{ formatMoney(receipt.spending) }}
            </div>
          </div>
          <div class="flex items-center gap-1.5">
            <span
              v-for="mood in moodOrder"
              :key="mood"
              class="h-2.5 w-2.5 rounded-full"
              :style="{
                backgroundColor: MOODS[mood].color,
                opacity: receipt.mood_days?.[mood] ? 1 : 0.25,
              }"
              :title="`${moodOf(mood)?.label} ${receipt.mood_days?.[mood] ?? 0} 天`"
            />
          </div>
        </div>
      </template>
      <div class="text-xs">
        <button
          type="button"
          class="text-secondary hover:underline"
          @click="router.push('/stellora')"
        >
          查看完整概览
        </button>
      </div>
    </div>
  </WidgetCard>
</template>
