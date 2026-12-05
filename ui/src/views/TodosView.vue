<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import {
  VButton,
  VDropdownItem,
  VEntity,
  VEntityField,
  VLoading,
  VPageHeader,
  VSpace,
  VTabbar,
  VTag,
} from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiCheckboxCircleLine from '~icons/ri/checkbox-circle-line'
import { stelloraApi } from '@/api/client'
import type { Todo } from '@/api/types'
import TodoEditingModal from '@/components/modals/TodoEditingModal.vue'
import StDateRangeFilter from '@/components/StDateRangeFilter.vue'
import StListCard from '@/components/StListCard.vue'
import StRowActions from '@/components/StRowActions.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import { presetRange, REPEAT_RULE_LABELS, type DatePreset } from '@/utils/format'

const { status, configured, load } = useStelloraStatus()
const { submitting, run } = useAction()

const statusFilter = ref('')
const preset = ref<DatePreset>('')
const tabs = [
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

onMounted(() => {
  load().then(fetchList)
})

watch([statusFilter, preset], reload)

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
  const success = await run(() =>
    id ? stelloraApi.todos.update(id, data) : stelloraApi.todos.create(data),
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
  if (success) await fetchList()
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
        新建
      </VButton>
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <template v-else>
    <div class="m-0 md:m-4">
      <StSyncHint class="px-4 md:px-0" />
      <VTabbar
        v-model:active-id="statusFilter"
        :items="tabs"
        class="w-full !rounded-none border-b border-gray-200 bg-white pt-3"
        type="outline"
      />
      <StListCard
        v-model:page="page"
        v-model:page-size="pageSize"
        :loading="loading"
        :error="error"
        :total="total"
        empty-title="暂无待办"
        empty-message="App 同步后的待办会显示在这里"
        @refresh="fetchList"
      >
        <template #filters>
          <StDateRangeFilter v-model="preset" label="时间" />
        </template>
        <template #empty-actions>
          <VButton type="secondary" @click="openCreate">新建待办</VButton>
        </template>

        <VEntity v-for="todo in items" :key="todo.id ?? todo.title">
          <template #checkbox>
            <input
              type="checkbox"
              class="h-4 w-4 rounded border-gray-300 text-secondary focus:ring-secondary disabled:cursor-not-allowed"
              :checked="todo.done"
              :disabled="todo.done || completing === todo.id"
              :title="todo.done ? '已完成' : '标记为完成'"
              @change="onComplete(todo)"
            />
          </template>
          <template #start>
            <VEntityField :description="todo.note || undefined">
              <template #title>
                <span :class="todo.done ? 'text-gray-400 line-through' : ''">
                  {{ todo.title }}
                </span>
              </template>
            </VEntityField>
          </template>
          <template #end>
            <VSpace>
              <VTag v-if="todo.priority === 2" theme="danger">高</VTag>
              <VTag v-else-if="todo.priority === 1" theme="secondary">中</VTag>
              <span class="text-xs text-gray-500">
                {{ todo.date || '未安排日期'
                }}<template v-if="todo.time"> {{ todo.time }}</template>
              </span>
              <span
                v-if="todo.repeat_rule && todo.repeat_rule !== 'none'"
                class="text-xs text-gray-500"
              >
                {{ REPEAT_RULE_LABELS[todo.repeat_rule] ?? todo.repeat_rule }}
              </span>
              <VTag v-if="todo.tag">{{ todo.tag }}</VTag>
            </VSpace>
          </template>
          <template #dropdownItems>
            <StRowActions @edit="openEdit(todo)" @delete="onDelete(todo)">
              <VDropdownItem :disabled="todo.done" @click="onComplete(todo)"
                >标记完成</VDropdownItem
              >
            </StRowActions>
          </template>
        </VEntity>
      </StListCard>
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
</template>
