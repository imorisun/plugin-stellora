<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { VButton, VEntity, VEntityField, VSpace, VTag } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import { stelloraApi } from '@/api/client'
import type { DailyAnswer } from '@/api/types'
import DailyAnswerModal from '@/components/modals/DailyAnswerModal.vue'
import StListCard from '@/components/StListCard.vue'
import StMonthFilter from '@/components/StMonthFilter.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'

const props = defineProps<{ configured: boolean }>()

const month = ref('')
const { submitting, run } = useAction()

const { items, total, page, pageSize, loading, error, fetchList, reload } =
  usePagedList<DailyAnswer>((params) =>
    stelloraApi.dailyAnswers.list({ ...params, month: month.value }),
  )

onMounted(fetchList)
watch(month, reload)

const modalVisible = ref(false)

async function onSubmit(data: Record<string, unknown>) {
  const success = await run(() => stelloraApi.dailyAnswers.create(data))
  if (success) {
    modalVisible.value = false
    await fetchList()
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <StSyncHint class="mb-0">
      每日一问的题目由 Stellora App 提供，这里只能补写或提交回答，回答会进入同步队列。
    </StSyncHint>
    <StListCard
      v-model:page="page"
      v-model:page-size="pageSize"
      :loading="loading"
      :error="error"
      :total="total"
      empty-title="本月还没有回答"
      empty-message="回答当天的问题，留住一天里的小发现"
      @refresh="fetchList"
    >
      <template #filters>
        <StMonthFilter v-model="month" />
        <VButton v-if="props.configured" size="sm" type="secondary" @click="modalVisible = true">
          <template #icon>
            <RiAddLine />
          </template>
          写下回答
        </VButton>
      </template>
      <template #empty-actions>
        <VButton v-if="props.configured" type="secondary" @click="modalVisible = true"
          >写下回答</VButton
        >
      </template>

      <VEntity v-for="(item, index) in items" :key="item.id ?? item.day ?? index">
        <template #start>
          <VEntityField :title="item.answer" :description="item.question || undefined" />
        </template>
        <template #end>
          <VSpace>
            <VTag v-if="item.day">{{ item.day }}</VTag>
          </VSpace>
        </template>
      </VEntity>
    </StListCard>
  </div>

  <DailyAnswerModal
    v-if="modalVisible"
    :submitting="submitting"
    @close="modalVisible = false"
    @submit="onSubmit"
  />
</template>
