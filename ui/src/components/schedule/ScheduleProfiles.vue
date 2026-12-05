<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { VAlert, VButton } from '@halo-dev/components'
import { stelloraApi } from '@/api/client'
import type { SchedulePeriod, ScheduleProfile, Schedules } from '@/api/types'
import { errorMessage, formatNumber } from '@/utils/format'

const schedules = ref<Schedules | null>(null)
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    schedules.value = await stelloraApi.courses.schedules()
  } catch (requestError) {
    error.value = errorMessage(requestError)
  } finally {
    loading.value = false
  }
}

onMounted(load)

function minutesToTime(minutes?: number | null): string {
  if (minutes === undefined || minutes === null) return ''
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function periodTime(period: SchedulePeriod) {
  const start = period.start_time || minutesToTime(period.start_minutes)
  const end = period.end_time || minutesToTime(period.end_minutes)
  return start && end ? `${start.slice(0, 5)}–${end.slice(0, 5)}` : start || end
}

/** 把节次按上午 / 下午 / 晚上拆分，便于分段展示。 */
function sections(profile: ScheduleProfile) {
  const periods = [...(profile.periods ?? [])].sort((a, b) => a.period - b.period)
  const morning = periods.slice(0, profile.morning_count || 0)
  const afternoon = periods.slice(
    profile.morning_count || 0,
    (profile.morning_count || 0) + profile.afternoon_count,
  )
  const evening = periods.slice((profile.morning_count || 0) + profile.afternoon_count)
  return [
    { title: '上午', periods: morning },
    { title: '下午', periods: afternoon },
    { title: '晚上', periods: evening },
  ].filter((section) => section.periods.length > 0)
}

const settings = computed(() => schedules.value?.schedule_settings)

const WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
</script>

<template>
  <div class="flex flex-col gap-4">
    <VAlert v-if="error" type="error" title="作息表加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="load">重试</VButton>
      </template>
    </VAlert>

    <div v-else-if="loading" class="ui-card">
      <div class="ui-empty">正在加载作息表…</div>
    </div>

    <template v-else-if="schedules">
      <div v-if="settings" class="ui-card px-[18px] py-4">
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <div class="text-xs text-gray-500">学期开始</div>
            <div class="ui-num mt-1 text-[13px] font-medium text-gray-900">
              {{ settings.term_start_date || '未设置' }}
            </div>
          </div>
          <div>
            <div class="text-xs text-gray-500">学期总周数</div>
            <div class="ui-num mt-1 text-[13px] font-medium text-gray-900">
              {{ formatNumber(settings.total_weeks) }} 周
            </div>
          </div>
          <div>
            <div class="text-xs text-gray-500">每周起始</div>
            <div class="mt-1 text-[13px] font-medium text-gray-900">
              {{ WEEK_LABELS[settings.week_start_day] ?? '—' }}
            </div>
          </div>
          <div>
            <div class="text-xs text-gray-500">周末显示</div>
            <div class="mt-1 text-[13px] font-medium text-gray-900">
              {{ settings.show_weekend ? '显示' : '隐藏' }}
            </div>
          </div>
        </div>
      </div>

      <div v-if="schedules.items?.length" class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section v-for="profile in schedules.items" :key="profile.id ?? profile.name" class="ui-card">
          <header class="ui-card__hd">
            <div class="flex min-w-0 items-center gap-2">
              <h3 class="ui-card__title truncate">{{ profile.name }}</h3>
              <span
                v-if="profile.is_active || profile.id === schedules.active_profile_id"
                class="ui-chip ui-chip--accent"
              >
                使用中
              </span>
            </div>
            <span class="ui-card__meta">
              {{ (profile.periods ?? []).length }} 节
            </span>
          </header>

          <div class="px-[18px] py-3">
            <div
              v-for="section in sections(profile)"
              :key="section.title"
              class="border-b border-[var(--ui-line-soft)] py-2 last:border-0"
            >
              <div class="mb-1.5 text-[11px] font-medium text-gray-400">{{ section.title }}</div>
              <div class="grid grid-cols-1 gap-1 sm:grid-cols-2">
                <div
                  v-for="period in section.periods"
                  :key="period.period"
                  class="flex items-center justify-between rounded-[8px] bg-[#fafafb] px-2.5 py-1"
                >
                  <span class="text-xs text-gray-600">第 {{ period.period }} 节</span>
                  <span class="ui-num text-xs text-gray-500">
                    {{ periodTime(period) || '未设置' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div v-else class="ui-card">
        <div class="ui-empty">App 中还没有创建作息表</div>
      </div>
    </template>
  </div>
</template>
