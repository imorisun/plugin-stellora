<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { VAlert, VButton, VLoading, VPageHeader, VPagination } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiCheckboxCircleLine from '~icons/ri/checkbox-circle-line'
import RiDeleteBinLine from '~icons/ri/delete-bin-line'
import RiPencilLine from '~icons/ri/pencil-line'
import { stelloraApi } from '@/api/client'
import type { Todo } from '@/api/types'
import TodoEditingModal from '@/components/modals/TodoEditingModal.vue'
import StDateRangeFilter from '@/components/StDateRangeFilter.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import {
  dayGroupLabel,
  presetRange,
  REPEAT_RULE_LABELS,
  shortDate,
  today,
  weekdayName,
  type DatePreset,
} from '@/utils/format'

const { status, configured, load } = useStelloraStatus()
const { submitting, run } = useAction()

const statusFilter = ref('')
const preset = ref<DatePreset>('')
const statusTabs = [
  { id: '', label: '全部' },
  { id: 'pending', label: '未完成' },
  { id: 'done', label: '已完成' },
]

const { items, total, page, pageSize, loading, error, fetchList, reload } = usePagedList<Todo>(
  (params) =>
    stelloraApi.todos.list({ ...params, status: statusFilter.value, ...presetRange(preset.value) }),
)

const modalVisible = ref(false)
const editing = ref<Todo | null>(null)
const completing = ref<string | null>(null)
const doneToday = ref(0)

interface TodoGroup {
  key: string
  label: string
  detail: string
  items: Todo[]
  pending: number
}

/** 按日期分组：同一天的待办放在同一张卡片里，未排期的归到最后一组。 */
const groups = computed<TodoGroup[]>(() => {
  const sorted = [...items.value].sort((left, right) => {
    const leftDate = left.date ?? '9999-12-31'
    const rightDate = right.date ?? '9999-12-31'
    if (leftDate !== rightDate) return leftDate < rightDate ? -1 : 1
    if (left.done !== right.done) return left.done ? 1 : -1
    return (left.time ?? '').localeCompare(right.time ?? '')
  })

  const result: TodoGroup[] = []
  sorted.forEach((todo) => {
    const key = todo.date ?? ''
    const last = result[result.length - 1]
    if (last && last.key === key) {
      last.items.push(todo)
      if (!todo.done) last.pending += 1
      return
    }
    const label = key ? dayGroupLabel(key) : '未安排日期'
    result.push({
      key: key || 'none',
      label,
      detail: key ? (label === shortDate(key) ? weekdayName(key) : `${shortDate(key)} · ${weekdayName(key)}`) : '还没有写入日期',
      items: [todo],
      pending: todo.done ? 0 : 1,
    })
  })
  return result
})

const pendingCount = computed(() => items.value.filter((todo) => !todo.done).length)

/** 页头显示的「今日已完成」数量，与 App 待办页右上角一致。 */
async function loadDoneToday() {
  try {
    const result = await stelloraApi.todos.list({
      date: today(),
      status: 'done',
      page: 1,
      page_size: 1,
    })
    doneToday.value = result.total ?? 0
  } catch {
    doneToday.value = 0
  }
}

onMounted(() => {
  load().then(fetchList)
  loadDoneToday()
})

watch([statusFilter, preset], reload)

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}

function openCreate() {
  editing.value = null
  modalVisible.value = true
}

function openEdit(todo: Todo) {
  editing.value = todo
  modalVisible.value = true
}

async function onSave(data: Record<string, unknown>) {
  const id = editing.value?.id
  const payload = { ...data }
  // 新建接口不接受 category；编辑时只在值发生变化时提交，避免把空串写回上游
  if (!id || String(payload.category ?? '') === (editing.value?.category ?? '')) {
    delete payload.category
  }
  const success = await run(() =>
    id ? stelloraApi.todos.update(id, payload) : stelloraApi.todos.create(payload),
  )
  if (success) {
    modalVisible.value = false
    await fetchList()
  }
}

function onDelete(todo: Todo) {
  if (!todo.id) return
  confirmDelete(`确定删除待办「${todo.title}」吗？删除后不可恢复。`, async () => {
    await stelloraApi.todos.remove(todo.id as string)
    await fetchList()
  })
}

/** Stellora 暂未提供「取消完成」接口，已完成的待办不能再改回未完成。 */
async function onComplete(todo: Todo) {
  if (!todo.id || todo.done) return
  completing.value = todo.id
  const success = await run(() => stelloraApi.todos.complete(todo.id as string), '已标记为完成')
  completing.value = null
  if (success) {
    await loadDoneToday()
    await fetchList()
  }
}

function repeatLabel(todo: Todo): string {
  if (!todo.repeat_rule || todo.repeat_rule === 'none') return ''
  return REPEAT_RULE_LABELS[todo.repeat_rule] ?? todo.repeat_rule
}

/**
 * 分类与标签常常是同一个值，重复展示反而干扰阅读，因此相同就只显示标签。
 * 分类只能通过 PATCH 修改（新建接口暂不支持），因此这里仅做展示。
 */
function categoryLabel(todo: Todo): string {
  const category = (todo.category ?? '').trim()
  if (!category) return ''
  return category === (todo.tag ?? '').trim() ? '' : category
}
</script>

<template>
  <VPageHeader title="待办">
    <template #icon>
      <RiCheckboxCircleLine class="mr-2" />
    </template>
    <template #actions>
      <VButton v-if="configured" type="secondary" @click="openCreate">
        <template #icon>
          <RiAddLine />
        </template>
        新建待办
      </VButton>
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="ui-page">
    <div class="ui-toolbar">
      <div class="ui-seg">
        <button
          v-for="tab in statusTabs"
          :key="tab.id"
          type="button"
          class="ui-seg__item"
          :class="{ 'ui-seg__item--active': statusFilter === tab.id }"
          @click="statusFilter = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
      <span class="flex-1" />
      <span class="text-xs text-gray-400">
        <template v-if="pendingCount">待完成 <span class="ui-num">{{ pendingCount }}</span> 项 ·</template>
        今日已完成 <span class="ui-num">{{ doneToday }}</span> 件
      </span>
      <StDateRangeFilter v-model="preset" label="时间" />
    </div>

    <VAlert v-if="error" type="error" title="待办加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">没有符合条件的待办</span>
        <VButton type="secondary" @click="openCreate">新建待办</VButton>
      </div>
    </div>

    <template v-else>
      <section v-for="group in groups" :key="group.key" class="ui-card">
        <header class="ui-subhd">
          <span class="text-[13px] font-medium text-gray-900">{{ group.label }}</span>
          <span class="text-xs text-gray-400">{{ group.detail }}</span>
          <span class="flex-1" />
          <span v-if="group.pending" class="ui-chip">
            {{ group.pending }} 项待完成
          </span>
          <span v-else class="ui-chip ui-chip--accent">已全部完成</span>
        </header>

        <div
          v-for="todo in group.items"
          :key="todo.id ?? todo.title"
          class="ui-row"
          :class="todo.done ? 'opacity-60' : ''"
        >
          <input
            type="checkbox"
            class="ui-check"
            :checked="todo.done"
            :disabled="todo.done || completing === todo.id"
            :title="todo.done ? '已完成' : '标记为完成'"
            @change="onComplete(todo)"
          />

          <div class="ui-row__main">
            <div class="flex min-w-0 items-center gap-2">
              <span
                class="ui-row__title"
                :class="todo.done ? 'text-gray-400 line-through' : ''"
              >
                {{ todo.title }}
              </span>
              <span v-if="todo.priority === 2" class="ui-chip ui-chip--danger">紧急</span>
              <span v-else-if="todo.priority === 1" class="ui-chip ui-chip--warn">重要</span>
            </div>
            <div v-if="todo.note" class="ui-row__desc">{{ todo.note }}</div>
          </div>

          <span class="ui-num w-12 flex-none text-right text-xs text-gray-400">
            {{ todo.time }}
          </span>
          <span v-if="repeatLabel(todo)" class="ui-chip">{{ repeatLabel(todo) }}</span>
          <span v-if="categoryLabel(todo)" class="ui-chip">{{ categoryLabel(todo) }}</span>
          <span v-if="todo.tag" class="ui-chip">#{{ todo.tag }}</span>

          <div class="ui-row__actions">
            <button type="button" class="ui-icon-btn" title="编辑" @click="openEdit(todo)">
              <RiPencilLine />
            </button>
            <button
              type="button"
              class="ui-icon-btn hover:!text-[#e5484d]"
              title="删除"
              @click="onDelete(todo)"
            >
              <RiDeleteBinLine />
            </button>
          </div>
        </div>
      </section>

      <div v-if="total > pageSize" class="flex items-center justify-between px-1">
        <span class="text-xs text-gray-400">共 <span class="ui-num">{{ total }}</span> 项</span>
        <VPagination
          :page="page"
          :size="pageSize"
          :total="total"
          :size-options="[10, 20, 50, 100]"
          @change="onPageChange"
        />
      </div>
    </template>
  </div>

  <TodoEditingModal
    v-if="modalVisible"
    :key="editing?.id ?? 'new'"
    :todo="editing"
    :submitting="submitting"
    @close="modalVisible = false"
    @submit="onSave"
  />
</template>
