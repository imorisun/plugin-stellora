<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { VAlert, VButton } from '@halo-dev/components'
import RiDeleteBinLine from '~icons/ri/delete-bin-line'
import RiPencilLine from '~icons/ri/pencil-line'
import { stelloraApi } from '@/api/client'
import type { Course, SchedulePeriod, Schedules } from '@/api/types'
import CourseEditingModal from '@/components/modals/CourseEditingModal.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { courseColor, errorMessage, WEEK_MODE_LABELS, WEEKDAY_OPTIONS } from '@/utils/format'

/** 今天是周几（1 = 周一），用于在周视图中高亮当天的列。 */
const todayWeekday = new Date().getDay() || 7

type WeekFilter = 'all' | 'odd' | 'even'
type ViewMode = 'grid' | 'list'

const courses = ref<Course[]>([])
const schedules = ref<Schedules | null>(null)
const loading = ref(true)
const error = ref('')

const view = ref<ViewMode>('grid')
const weekFilter = ref<WeekFilter>('all')
const showWeekend = ref(true)

const { submitting, run } = useAction()
const editing = ref<Course | null>(null)
const editingVisible = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result: Course[] = []
    // 课程总数通常不多，逐页读取直到取完（最多 10 页，避免异常数据导致死循环）。
    for (let page = 1; page <= 10; page += 1) {
      const chunk = await stelloraApi.courses.list({ page, page_size: 100 })
      result.push(...(chunk.items ?? []))
      if (result.length >= (chunk.total ?? 0) || !chunk.items?.length) break
    }
    courses.value = result
    schedules.value = await stelloraApi.courses.schedules()
    showWeekend.value = schedules.value?.schedule_settings?.show_weekend ?? true
  } catch (requestError) {
    error.value = errorMessage(requestError)
  } finally {
    loading.value = false
  }
}

onMounted(load)

const activeProfile = computed(() => {
  const data = schedules.value
  if (!data) return null
  return data.items?.find((item) => item.is_active || item.id === data.active_profile_id) ?? null
})

/** 当前作息表的节次，用于在课表左侧显示每节的时间。 */
const periods = computed<SchedulePeriod[]>(() => activeProfile.value?.periods ?? [])

const periodCount = computed(() =>
  Math.max(1, periods.value.length, ...courses.value.map((course) => course.end_period ?? 1)),
)

function minutesToTime(minutes?: number | null): string {
  if (minutes === undefined || minutes === null) return ''
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function periodLabel(index: number): string {
  const period = periods.value.find((item) => item.period === index)
  return period?.start_time || minutesToTime(period?.start_minutes) || ''
}

/** 按周模式筛选：单双周课程在「全部」中始终显示。 */
function visibleByWeek(course: Course): boolean {
  if (weekFilter.value === 'all') return true
  if (course.week_mode === 'odd') return weekFilter.value === 'odd'
  if (course.week_mode === 'even') return weekFilter.value === 'even'
  return true
}

const visibleCourses = computed(() => courses.value.filter(visibleByWeek))

const weekdays = computed(() =>
  WEEKDAY_OPTIONS.filter((option) => showWeekend.value || option.value <= 5),
)

function coursesOfDay(weekday: number): Course[] {
  return visibleCourses.value
    .filter((course) => (course.weekday ?? 1) === weekday)
    .sort((a, b) => (a.start_period ?? 1) - (b.start_period ?? 1))
}

const listGroups = computed(() =>
  WEEKDAY_OPTIONS.map((option) => ({
    ...option,
    courses: coursesOfDay(option.value),
  })).filter((group) => group.courses.length > 0),
)

const weekModeOptions: { id: WeekFilter; label: string }[] = [
  { id: 'all', label: '全部周次' },
  { id: 'odd', label: '单周' },
  { id: 'even', label: '双周' },
]

const viewOptions: { id: ViewMode; label: string }[] = [
  { id: 'grid', label: '周视图' },
  { id: 'list', label: '列表' },
]

function blockStyle(course: Course) {
  const color = courseColor(course.color_index)
  const start = Math.max(1, course.start_period ?? 1)
  const end = Math.max(start, course.end_period ?? start)
  return {
    gridRow: `${start} / ${end + 1}`,
    backgroundColor: `${color}14`,
    borderLeftColor: color,
  }
}

function courseTime(course: Course): string {
  if (course.start_time || course.end_time) {
    return `${course.start_time?.slice(0, 5) ?? ''}–${course.end_time?.slice(0, 5) ?? ''}`
  }
  const start = periodLabel(course.start_period ?? 1)
  const end = periods.value.find((item) => item.period === course.end_period)?.end_time
  return start ? `${start}–${end ?? ''}` : ''
}

function weekModeText(course: Course): string {
  if (course.week_mode === 'custom' && course.week_list?.length) {
    return `第 ${course.week_list.join('、')} 周`
  }
  return WEEK_MODE_LABELS[course.week_mode] ?? course.week_mode
}

function openCreate() {
  editing.value = null
  editingVisible.value = true
}

function openEdit(course: Course) {
  editing.value = course
  editingVisible.value = true
}

async function onSave(data: Record<string, unknown>) {
  const id = editing.value?.id
  const success = await run(() =>
    id ? stelloraApi.courses.update(id, data) : stelloraApi.courses.create(data),
  )
  if (success) {
    editingVisible.value = false
    await load()
  }
}

function onDelete(course: Course) {
  if (!course.id) return
  confirmDelete(`确定删除课程「${course.name}」吗？删除后不可恢复。`, async () => {
    await stelloraApi.courses.remove(course.id as string)
    await load()
  })
}

defineExpose({ openCreate })
</script>

<template>
  <div class="flex flex-col gap-4">
    <VAlert v-if="error" type="error" title="课表加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="load">重试</VButton>
      </template>
    </VAlert>

    <div v-else-if="loading" class="ui-card">
      <div class="ui-empty">正在加载课表…</div>
    </div>

    <div v-else-if="!courses.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">暂无课程，可在 App 中同步或在这里新建</span>
        <VButton type="secondary" @click="openCreate">新建课程</VButton>
      </div>
    </div>

    <section v-else class="ui-card">
      <header class="ui-subhd !min-h-[52px]">
        <span class="text-[13px] font-medium text-gray-900">课程表</span>
        <span class="text-xs text-gray-400">{{ visibleCourses.length }} 门课</span>
        <span class="flex-1" />
        <div class="ui-seg">
          <button
            v-for="option in weekModeOptions"
            :key="option.id"
            type="button"
            class="ui-seg__item"
            :class="{ 'ui-seg__item--active': weekFilter === option.id }"
            @click="weekFilter = option.id"
          >
            {{ option.label }}
          </button>
        </div>
        <div class="ui-seg">
          <button
            v-for="option in viewOptions"
            :key="option.id"
            type="button"
            class="ui-seg__item"
            :class="{ 'ui-seg__item--active': view === option.id }"
            @click="view = option.id"
          >
            {{ option.label }}
          </button>
        </div>
      </header>

      <!-- 周视图：按星期分列，按节次分行 -->
      <div v-if="view === 'grid'" class="overflow-x-auto">
        <div class="min-w-[760px]">
          <div
            class="grid border-b border-[var(--ui-line-soft)] bg-[#fbfbfc] text-[11px] font-medium text-gray-500"
            :style="{ gridTemplateColumns: `64px repeat(${weekdays.length}, minmax(0, 1fr))` }"
          >
            <div class="py-2 text-center">节次</div>
            <div
              v-for="day in weekdays"
              :key="day.value"
              class="py-2 text-center"
              :class="day.value === todayWeekday ? 'text-[13px] font-semibold text-gray-900' : ''"
            >
              {{ day.label }}
              <span v-if="day.value === todayWeekday" class="ml-1 text-[10px] text-gray-400">
                今天
              </span>
            </div>
          </div>

          <div
            class="grid"
            :style="{ gridTemplateColumns: `64px repeat(${weekdays.length}, minmax(0, 1fr))` }"
          >
            <div class="grid gap-1 py-1" :style="{ gridTemplateRows: `repeat(${periodCount}, 62px)` }">
              <div
                v-for="index in periodCount"
                :key="index"
                class="flex flex-col items-center justify-center"
              >
                <span class="ui-num text-xs text-gray-500">{{ index }}</span>
                <span v-if="periodLabel(index)" class="ui-num text-[10px] text-gray-400">
                  {{ periodLabel(index) }}
                </span>
              </div>
            </div>
            <div
              v-for="day in weekdays"
              :key="day.value"
              class="grid gap-1 border-l border-[var(--ui-line-soft)] p-1"
              :style="{ gridTemplateRows: `repeat(${periodCount}, 62px)` }"
            >
              <button
                v-for="course in coursesOfDay(day.value)"
                :key="course.id ?? course.name"
                type="button"
                class="flex min-h-0 flex-col justify-center gap-0.5 overflow-hidden rounded-[10px] border-l-[3px] px-2.5 py-1.5 text-left transition-opacity hover:opacity-75"
                :style="blockStyle(course)"
                :title="[course.name, course.location, courseTime(course)].filter(Boolean).join(' · ')"
                @click="course.id ? openEdit(course) : undefined"
              >
                <span class="truncate text-[12.5px] font-semibold text-gray-900">
                  {{ course.name }}
                </span>
                <span v-if="course.location" class="truncate text-[11px] text-gray-500">
                  {{ course.location }}
                </span>
                <span class="ui-num truncate text-[10px] text-gray-400">
                  {{ courseTime(course) }}
                  <template v-if="course.week_mode && course.week_mode !== 'all'">
                    · {{ weekModeText(course) }}
                  </template>
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 列表视图：按星期分组 -->
      <div v-else>
        <div v-if="listGroups.length">
          <div v-for="group in listGroups" :key="group.value">
            <header class="ui-subhd">
              <span class="text-[12px] font-medium text-gray-700">{{ group.label }}</span>
              <span class="text-xs text-gray-400">{{ group.courses.length }} 门</span>
            </header>
            <div v-for="course in group.courses" :key="course.id ?? course.name" class="ui-row">
              <span
                class="h-6 w-1 flex-none rounded-full"
                :style="{ backgroundColor: courseColor(course.color_index) }"
              />
              <div class="ui-row__main">
                <div class="flex min-w-0 items-center gap-2">
                  <span class="ui-row__title">{{ course.name }}</span>
                  <span
                    v-if="course.week_mode && course.week_mode !== 'all'"
                    class="ui-chip"
                  >
                    {{ weekModeText(course) }}
                  </span>
                </div>
                <div class="ui-row__desc">
                  {{ course.note || course.location || '未填写地点' }}
                </div>
              </div>

              <span class="ui-num flex-none text-xs text-gray-500">
                第 {{ course.start_period }}–{{ course.end_period }} 节
              </span>
              <span class="ui-num w-20 flex-none text-right text-xs text-gray-400">
                {{ courseTime(course) }}
              </span>

              <div class="ui-row__actions">
                <button type="button" class="ui-icon-btn" title="编辑" @click="openEdit(course)">
                  <RiPencilLine />
                </button>
                <button
                  type="button"
                  class="ui-icon-btn hover:!text-[#e5484d]"
                  title="删除"
                  @click="onDelete(course)"
                >
                  <RiDeleteBinLine />
                </button>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="ui-empty">当前筛选条件下没有课程</div>
      </div>
    </section>

    <CourseEditingModal
      v-if="editingVisible"
      :key="editing?.id ?? 'new'"
      :course="editing"
      :submitting="submitting"
      @close="editingVisible = false"
      @submit="onSave"
    />
  </div>
</template>
