<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { VAlert, VButton, VPagination } from '@halo-dev/components'
import RiDeleteBinLine from '~icons/ri/delete-bin-line'
import RiPencilLine from '~icons/ri/pencil-line'
import { stelloraApi } from '@/api/client'
import type { Anniversary } from '@/api/types'
import AnniversaryEditingModal from '@/components/modals/AnniversaryEditingModal.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { shortDate } from '@/utils/format'

const { submitting, run } = useAction()
const { items, total, page, pageSize, loading, error, fetchList } = usePagedList<Anniversary>(
  (params) => stelloraApi.anniversaries.list(params),
)

onMounted(fetchList)

const editing = ref<Anniversary | null>(null)
const editingVisible = ref(false)

function openCreate() {
  editing.value = null
  editingVisible.value = true
}

function openEdit(item: Anniversary) {
  editing.value = item
  editingVisible.value = true
}

async function onSave(data: Record<string, unknown>) {
  const id = editing.value?.id
  const success = await run(() =>
    id ? stelloraApi.anniversaries.update(id, data) : stelloraApi.anniversaries.create(data),
  )
  if (success) {
    editingVisible.value = false
    await fetchList()
  }
}

function onDelete(item: Anniversary) {
  if (!item.id) return
  confirmDelete(`确定删除纪念日「${item.name}」吗？删除后不可恢复。`, async () => {
    await stelloraApi.anniversaries.remove(item.id as string)
    await fetchList()
  })
}

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}

/** 距离下一次纪念日的提示，进入提醒窗口后使用醒目颜色。 */
function countdown(item: Anniversary): { text: string; tone: 'today' | 'soon' | 'past' | 'default' } {
  const days = item.days_until
  if (days === null || days === undefined) return { text: '—', tone: 'default' }
  if (days === 0) return { text: '就是今天', tone: 'today' }
  if (days < 0) return { text: `已过去 ${-days} 天`, tone: 'past' }
  return days <= (item.remind_days_before ?? 0)
    ? { text: `还有 ${days} 天`, tone: 'soon' }
    : { text: `还有 ${days} 天`, tone: 'default' }
}

const toneClass: Record<string, string> = {
  today: 'ui-chip--accent',
  soon: 'ui-chip--warn',
  past: '',
  default: '',
}

defineExpose({ openCreate })
</script>

<template>
  <div class="flex flex-col gap-4">
    <VAlert v-if="error" type="error" title="纪念日加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">还没有纪念日</span>
        <VButton type="secondary" @click="openCreate">新建纪念日</VButton>
      </div>
    </div>

    <section v-else class="ui-card">
      <header class="ui-subhd">
        <span class="text-[13px] font-medium text-gray-900">纪念日</span>
        <span class="text-xs text-gray-400">{{ total }} 个日子</span>
        <span class="flex-1" />
        <span class="text-xs text-gray-400">提醒窗口内的日子会高亮</span>
      </header>

      <div v-for="item in items" :key="item.id ?? item.name" class="ui-row">
        <div class="ui-row__main">
          <div class="flex min-w-0 items-center gap-2">
            <span class="ui-row__title">{{ item.name }}</span>
            <span v-if="item.is_lunar" class="ui-chip">农历</span>
            <span v-if="item.yearly_repeat" class="ui-chip">每年</span>
          </div>
          <div class="ui-row__desc">
            {{ item.date ? `始于 ${item.date}` : '未填写日期' }}
            <template v-if="item.next_occurrence"> · 下次 {{ shortDate(item.next_occurrence) }}</template>
            <template v-if="item.remind_days_before">
              · 提前 {{ item.remind_days_before }} 天提醒
            </template>
          </div>
        </div>

        <span class="ui-chip" :class="toneClass[countdown(item).tone]">
          {{ countdown(item).text }}
        </span>

        <div class="ui-row__actions">
          <button type="button" class="ui-icon-btn" title="编辑" @click="openEdit(item)">
            <RiPencilLine />
          </button>
          <button
            type="button"
            class="ui-icon-btn hover:!text-[#e5484d]"
            title="删除"
            @click="onDelete(item)"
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

    <AnniversaryEditingModal
      v-if="editingVisible"
      :key="editing?.id ?? 'new'"
      :anniversary="editing"
      :submitting="submitting"
      @close="editingVisible = false"
      @submit="onSave"
    />
  </div>
</template>
