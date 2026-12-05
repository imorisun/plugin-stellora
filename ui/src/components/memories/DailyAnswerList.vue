<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { VAlert, VButton, VPagination } from '@halo-dev/components'
import { stelloraApi } from '@/api/client'
import type { DailyAnswer } from '@/api/types'
import DailyAnswerModal from '@/components/modals/DailyAnswerModal.vue'
import { useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { dayGroupLabel, shortDate } from '@/utils/format'

const props = defineProps<{ month?: string }>()

const { submitting, run } = useAction()

const { items, total, page, pageSize, loading, error, fetchList, reload } =
  usePagedList<DailyAnswer>((params) =>
    stelloraApi.dailyAnswers.list({ ...params, month: props.month ?? '' }),
  )

onMounted(fetchList)
watch(() => props.month, reload)

const modalVisible = ref(false)

function openCreate() {
  modalVisible.value = true
}

async function onSubmit(data: Record<string, unknown>) {
  const success = await run(() => stelloraApi.dailyAnswers.create(data))
  if (success) {
    modalVisible.value = false
    await fetchList()
  }
}

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}

defineExpose({ openCreate })
</script>

<template>
  <div class="flex flex-col gap-4">
    <VAlert v-if="error" type="error" title="回答加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">{{ props.month || '本月' }}还没有回答</span>
        <VButton type="secondary" @click="openCreate">写下回答</VButton>
      </div>
    </div>

    <template v-else>
      <article
        v-for="(item, index) in items"
        :key="item.id ?? item.day ?? index"
        class="ui-card px-[18px] py-4"
      >
        <header class="flex items-center gap-2">
          <span class="text-[13px] font-medium text-gray-900">{{ dayGroupLabel(item.day) }}</span>
          <span class="text-xs text-gray-400">{{ shortDate(item.day) }}</span>
          <span class="flex-1" />
          <span v-if="item.updated_at && item.created_at !== item.updated_at" class="ui-chip">
            已修改
          </span>
        </header>

        <p v-if="item.question" class="mt-2 text-xs leading-5 text-gray-400">
          {{ item.question }}
        </p>
        <p class="mt-1 whitespace-pre-wrap break-all text-[13px] leading-6 text-gray-700">
          {{ item.answer || '（空回答）' }}
        </p>
      </article>

      <div v-if="total > pageSize" class="flex items-center justify-between px-1">
        <span class="text-xs text-gray-400">共 <span class="ui-num">{{ total }}</span> 条回答</span>
        <VPagination
          :page="page"
          :size="pageSize"
          :total="total"
          :size-options="[10, 20, 50, 100]"
          @change="onPageChange"
        />
      </div>
    </template>

    <DailyAnswerModal
      v-if="modalVisible"
      :submitting="submitting"
      @close="modalVisible = false"
      @submit="onSubmit"
    />
  </div>
</template>
