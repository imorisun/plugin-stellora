<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { VButton, VEntity, VEntityField, VSpace, VTag } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import { stelloraApi } from '@/api/client'
import type { Anniversary } from '@/api/types'
import AnniversaryEditingModal from '@/components/modals/AnniversaryEditingModal.vue'
import StListCard from '@/components/StListCard.vue'
import StRowActions from '@/components/StRowActions.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'

const props = defineProps<{ configured: boolean }>()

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

/** 距离下一次纪念日的提示，进入提醒窗口后使用醒目颜色。 */
function countdown(item: Anniversary) {
  const days = item.days_until
  if (days === null || days === undefined) return { text: '—', tone: 'default' as const }
  if (days === 0) return { text: '就是今天', tone: 'success' as const }
  if (days < 0) return { text: `已过去 ${-days} 天`, tone: 'default' as const }
  return days <= item.remind_days_before
    ? { text: `还有 ${days} 天`, tone: 'warning' as const }
    : { text: `还有 ${days} 天`, tone: 'default' as const }
}

const toneClass: Record<string, string> = {
  success: 'text-green-600',
  warning: 'text-orange-500',
  default: 'text-gray-500',
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <StSyncHint class="mb-0" />
    <StListCard
      v-model:page="page"
      v-model:page-size="pageSize"
      :loading="loading"
      :error="error"
      :total="total"
      empty-title="暂无纪念日"
      empty-message="添加纪念日，提前为重要的日子做好准备"
      @refresh="fetchList"
    >
      <template #filters>
        <VButton v-if="props.configured" size="sm" type="secondary" @click="openCreate">
          <template #icon>
            <RiAddLine />
          </template>
          新建
        </VButton>
      </template>
      <template #empty-actions>
        <VButton v-if="props.configured" type="secondary" @click="openCreate">新建纪念日</VButton>
      </template>

      <VEntity v-for="item in items" :key="item.id ?? item.name">
        <template #start>
          <VEntityField :title="item.name" :description="item.date || undefined" />
        </template>
        <template #end>
          <VSpace>
            <VTag v-if="item.is_lunar">农历</VTag>
            <VTag v-if="item.yearly_repeat" theme="secondary">每年</VTag>
            <span class="text-xs text-gray-500" v-if="!item.yearly_repeat">不重复</span>
            <span class="text-xs text-gray-500">{{ item.next_occurrence }}</span>
            <span class="text-sm font-medium" :class="toneClass[countdown(item).tone]">
              {{ countdown(item).text }}
            </span>
          </VSpace>
        </template>
        <template #dropdownItems>
          <StRowActions @edit="openEdit(item)" @delete="onDelete(item)" />
        </template>
      </VEntity>
    </StListCard>
  </div>

  <AnniversaryEditingModal
    v-if="editingVisible"
    :key="editing?.id ?? 'new'"
    :anniversary="editing"
    :submitting="submitting"
    @close="editingVisible = false"
    @submit="onSave"
  />
</template>
