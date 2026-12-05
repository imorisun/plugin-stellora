<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { VAlert, VButton, VLoading, VPageHeader, VPagination } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiDeleteBinLine from '~icons/ri/delete-bin-line'
import RiPencilLine from '~icons/ri/pencil-line'
import RiFileListLine from '~icons/ri/file-list-line'
import RiRepeat2Line from '~icons/ri/repeat-2-line'
import { stelloraApi } from '@/api/client'
import type { Habit } from '@/api/types'
import HabitEditingModal from '@/components/modals/HabitEditingModal.vue'
import HabitLogModal from '@/components/modals/HabitLogModal.vue'
import HabitLogsModal from '@/components/modals/HabitLogsModal.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { useStelloraStatus } from '@/composables/useStelloraStatus'

const { status, configured, load } = useStelloraStatus()
const { submitting, run } = useAction()

const { items, total, page, pageSize, loading, error, fetchList } = usePagedList<Habit>((params) =>
  stelloraApi.habits.list(params),
)

const editing = ref<Habit | null>(null)
const editingVisible = ref(false)
const logging = ref<Habit | null>(null)
const logsHabit = ref<Habit | null>(null)
const quickLogging = ref<string | null>(null)

const achievedCount = computed(
  () => items.value.filter((habit) => (habit.today_count ?? 0) >= (habit.daily_target || 1)).length,
)

const overallProgress = computed(() =>
  items.value.length ? Math.round((achievedCount.value / items.value.length) * 100) : 0,
)

onMounted(() => {
  load().then(fetchList)
})

function progress(habit: Habit): number {
  const target = habit.daily_target || 1
  return Math.min(100, Math.round(((habit.today_count ?? 0) / target) * 100))
}

function unitLabel(habit: Habit): string {
  return habit.unit || '次'
}

function achieved(habit: Habit): boolean {
  return (habit.today_count ?? 0) >= (habit.daily_target || 1)
}

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}

function openCreate() {
  editing.value = null
  editingVisible.value = true
}

function openEdit(habit: Habit) {
  editing.value = habit
  editingVisible.value = true
}

async function onSave(data: Record<string, unknown>) {
  const id = editing.value?.id
  const success = await run(() =>
    id ? stelloraApi.habits.update(id, data) : stelloraApi.habits.create(data),
  )
  if (success) {
    editingVisible.value = false
    await fetchList()
  }
}

function onDelete(habit: Habit) {
  if (!habit.id) return
  confirmDelete(`确定删除习惯「${habit.name}」及其全部打卡记录吗？删除后不可恢复。`, async () => {
    await stelloraApi.habits.remove(habit.id as string)
    await fetchList()
  })
}

async function onLog(data: Record<string, unknown>) {
  const habit = logging.value
  if (!habit?.id) return
  const success = await run(() => stelloraApi.habits.log(habit.id as string, data))
  if (success) {
    logging.value = null
    await fetchList()
  }
}

/** 点击打卡类习惯可直接记 1 次；手动录入类习惯打开录入弹窗。 */
async function onQuickLog(habit: Habit) {
  if (!habit.id) return
  if (habit.input_mode === 'manual') {
    logging.value = habit
    return
  }
  quickLogging.value = habit.id
  const success = await run(() => stelloraApi.habits.log(habit.id as string, {}), '已记录今日打卡')
  quickLogging.value = null
  if (success) await fetchList()
}
</script>

<template>
  <VPageHeader title="习惯">
    <template #icon>
      <RiRepeat2Line class="mr-2" />
    </template>
    <template #actions>
      <VButton v-if="configured" type="secondary" @click="openCreate">
        <template #icon>
          <RiAddLine />
        </template>
        新建习惯
      </VButton>
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="ui-page">
    <div class="ui-toolbar">
      <span class="text-[13px] text-gray-700">
        今日已达成
        <span class="ui-num font-medium text-gray-900">{{ achievedCount }}</span>
        <span class="text-gray-400">/</span>
        <span class="ui-num">{{ items.length }}</span>
      </span>
      <div class="ui-bar w-[140px]">
        <div class="ui-bar__fill" :style="{ width: `${overallProgress}%` }" />
      </div>
      <span class="flex-1" />
      <span class="text-xs text-gray-400">
        「今日」数据来自 App 最近一次同步，Halo 中的打卡会排队等待同步
      </span>
    </div>

    <VAlert v-if="error" type="error" title="习惯加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">还没有习惯，先建一个每天要做的小事</span>
        <VButton type="secondary" @click="openCreate">新建习惯</VButton>
      </div>
    </div>

    <section v-else class="ui-card">
      <header class="ui-subhd">
        <span class="text-[13px] font-medium text-gray-900">今日打卡</span>
        <span class="text-xs text-gray-400">{{ items.length }} 个习惯</span>
        <span class="flex-1" />
        <span class="text-xs text-gray-400">点「打卡」立即记录，也可查看历史记录</span>
      </header>

      <div v-for="habit in items" :key="habit.id ?? habit.name" class="ui-row">
        <div class="ui-row__main">
          <div class="flex min-w-0 items-center gap-2">
            <span class="ui-row__title">{{ habit.name }}</span>
            <span v-if="achieved(habit)" class="ui-chip ui-chip--accent">已达成</span>
            <span v-if="habit.input_mode === 'manual'" class="ui-chip">手动录入</span>
          </div>
          <div v-if="habit.note || habit.reminder_time" class="ui-row__desc">
            <template v-if="habit.note">{{ habit.note }}</template>
            <template v-if="habit.note && habit.reminder_time"> · </template>
            <template v-if="habit.reminder_time">{{ habit.reminder_time }} 提醒</template>
          </div>
        </div>

        <div class="w-[124px] flex-none">
          <div class="flex items-baseline justify-between text-xs">
            <span class="ui-num text-gray-600">
              {{ habit.today_count ?? 0 }}
              <span class="text-gray-400">/ {{ habit.daily_target || 1 }} {{ unitLabel(habit) }}</span>
            </span>
          </div>
          <div class="ui-bar mt-1.5">
            <div class="ui-bar__fill" :style="{ width: `${progress(habit)}%` }" />
          </div>
        </div>

        <VButton
          size="sm"
          type="secondary"
          :loading="quickLogging === habit.id"
          @click="onQuickLog(habit)"
        >
          {{ habit.input_mode === 'manual' ? '录入' : '打卡' }}
        </VButton>

        <div class="ui-row__actions">
          <button type="button" class="ui-icon-btn" title="编辑习惯" @click="openEdit(habit)">
            <RiPencilLine />
          </button>
          <button type="button" class="ui-icon-btn" title="打卡记录" @click="logsHabit = habit">
            <RiFileListLine />
          </button>
          <button
            type="button"
            class="ui-icon-btn hover:!text-[#e5484d]"
            title="删除"
            @click="onDelete(habit)"
          >
            <RiDeleteBinLine />
          </button>
        </div>
      </div>
    </section>

    <div v-if="total > pageSize" class="flex items-center justify-between px-1">
      <span class="text-xs text-gray-400">共 <span class="ui-num">{{ total }}</span> 个习惯</span>
      <VPagination
        :page="page"
        :size="pageSize"
        :total="total"
        :size-options="[10, 20, 50, 100]"
        @change="onPageChange"
      />
    </div>
  </div>

  <HabitEditingModal
    v-if="editingVisible"
    :key="editing?.id ?? 'new'"
    :habit="editing"
    :submitting="submitting"
    @close="editingVisible = false"
    @submit="onSave"
  />
  <HabitLogModal
    v-if="logging"
    :habit="logging"
    :submitting="submitting"
    @close="logging = null"
    @submit="onLog"
  />
  <HabitLogsModal v-if="logsHabit" :habit="logsHabit" @close="logsHabit = null" />
</template>
