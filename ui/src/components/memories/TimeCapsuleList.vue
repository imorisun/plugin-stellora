<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { VButton, VEntity, VEntityField, VSpace, VStatusDot, VTag } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import { stelloraApi } from '@/api/client'
import type { TimeCapsule } from '@/api/types'
import TimeCapsuleModal from '@/components/modals/TimeCapsuleModal.vue'
import StListCard from '@/components/StListCard.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { dayLabel, moodOf } from '@/utils/format'

const props = defineProps<{ configured: boolean }>()

const { submitting, run } = useAction()
const { items, total, page, pageSize, loading, error, fetchList } = usePagedList<TimeCapsule>(
  (params) => stelloraApi.timeCapsules.list(params),
)

onMounted(fetchList)

const modalVisible = ref(false)

async function onSubmit(data: Record<string, unknown>) {
  const success = await run(
    () => stelloraApi.timeCapsules.create(data),
    '胶囊已封存，App 同步后可见',
  )
  if (success) {
    modalVisible.value = false
    await fetchList()
  }
}

/** sealed 未到期、ready 已到期未开启、opened 已开启。 */
function stateOf(capsule: TimeCapsule): { state: 'success' | 'warning' | 'default'; text: string } {
  switch (capsule.state) {
    case 'opened':
      return { state: 'success', text: '已开启' }
    case 'ready':
      return { state: 'warning', text: '可以开启' }
    default:
      return { state: 'default', text: '未到期' }
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <StSyncHint class="mb-0">
      未到开启时间的胶囊只显示开启日期，内容需要到期后在 Stellora App 中开启查看。
    </StSyncHint>
    <StListCard
      v-model:page="page"
      v-model:page-size="pageSize"
      :loading="loading"
      :error="error"
      :total="total"
      empty-title="还没有时光胶囊"
      empty-message="写一封给未来的信，在指定的日子开启"
      @refresh="fetchList"
    >
      <template #filters>
        <VButton v-if="props.configured" size="sm" type="secondary" @click="modalVisible = true">
          <template #icon>
            <RiAddLine />
          </template>
          新建
        </VButton>
      </template>
      <template #empty-actions>
        <VButton v-if="props.configured" type="secondary" @click="modalVisible = true"
          >新建胶囊</VButton
        >
      </template>

      <VEntity v-for="(item, index) in items" :key="item.id ?? item.open_at ?? index">
        <template #start>
          <VEntityField
            :title="item.content ?? '内容将在开启日到来后显示'"
            :description="item.state === 'sealed' ? undefined : undefined"
          />
        </template>
        <template #end>
          <VSpace>
            <VTag v-if="item.open_at">开启日 {{ item.open_at }}</VTag>
            <span v-if="item.state !== 'opened' && item.open_at" class="text-xs text-gray-500">
              {{ dayLabel(item.open_at) }}
            </span>
            <span v-if="moodOf(item.mood)" class="flex items-center gap-1 text-xs text-gray-500">
              <span
                class="h-2 w-2 rounded-full"
                :style="{ backgroundColor: moodOf(item.mood)?.color }"
              />
              {{ moodOf(item.mood)?.label }}
            </span>
            <VStatusDot :state="stateOf(item).state" :text="stateOf(item).text" />
          </VSpace>
        </template>
      </VEntity>
    </StListCard>
  </div>

  <TimeCapsuleModal
    v-if="modalVisible"
    :submitting="submitting"
    @close="modalVisible = false"
    @submit="onSubmit"
  />
</template>
