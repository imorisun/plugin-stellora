<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  VButton,
  VDropdownItem,
  VEntity,
  VEntityField,
  VLoading,
  VPageHeader,
  VSpace,
  VStatusDot,
  VTag,
} from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiRepeat2Line from '~icons/ri/repeat-2-line'
import { stelloraApi } from '@/api/client'
import type { Habit } from '@/api/types'
import HabitEditingModal from '@/components/modals/HabitEditingModal.vue'
import HabitLogModal from '@/components/modals/HabitLogModal.vue'
import HabitLogsModal from '@/components/modals/HabitLogsModal.vue'
import StListCard from '@/components/StListCard.vue'
import StRowActions from '@/components/StRowActions.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import StSyncHint from '@/components/StSyncHint.vue'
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
        新建
      </VButton>
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="m-0 md:m-4">
    <StSyncHint class="px-4 md:px-0">
      「今日」数据来自 App 最近一次同步的快照；在 Halo 中记录的打卡会进入同步队列，App 同步后生效。
    </StSyncHint>
    <StListCard
      v-model:page="page"
      v-model:page-size="pageSize"
      :loading="loading"
      :error="error"
      :total="total"
      empty-title="暂无习惯"
      empty-message="新建一个习惯，开始每天记录"
      @refresh="fetchList"
    >
      <template #empty-actions>
        <VButton type="secondary" @click="openCreate">新建习惯</VButton>
      </template>

      <VEntity v-for="habit in items" :key="habit.id ?? habit.name">
        <template #start>
          <VEntityField :title="habit.name" :description="habit.note || undefined">
            <template #extra>
              <VStatusDot
                v-if="(habit.today_count ?? 0) >= (habit.daily_target || 1)"
                state="success"
                text="今日已达成"
              />
            </template>
          </VEntityField>
        </template>
        <template #end>
          <VSpace>
            <div class="flex items-center gap-2">
              <div class="h-1.5 w-20 overflow-hidden rounded-full bg-gray-200">
                <div
                  class="h-full rounded-full transition-all"
                  :class="progress(habit) >= 100 ? 'bg-green-500' : 'bg-secondary'"
                  :style="{ width: `${progress(habit)}%` }"
                />
              </div>
              <span class="text-xs text-gray-600">
                {{ habit.today_count ?? 0 }} / {{ habit.daily_target || 1 }} {{ unitLabel(habit) }}
              </span>
            </div>
            <span v-if="habit.reminder_time" class="text-xs text-gray-500">
              {{ habit.reminder_time }} 提醒
            </span>
            <VTag v-if="habit.input_mode === 'manual'" theme="secondary">手动录入</VTag>
            <VButton
              size="sm"
              type="secondary"
              :loading="quickLogging === habit.id"
              @click="onQuickLog(habit)"
            >
              打卡
            </VButton>
          </VSpace>
        </template>
        <template #dropdownItems>
          <StRowActions @edit="openEdit(habit)" @delete="onDelete(habit)">
            <VDropdownItem @click="logging = habit">记录打卡</VDropdownItem>
            <VDropdownItem @click="logsHabit = habit">打卡记录</VDropdownItem>
          </StRowActions>
        </template>
      </VEntity>
    </StListCard>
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
