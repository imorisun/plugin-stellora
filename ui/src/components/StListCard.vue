<script setup lang="ts">
import {
  VAlert,
  VButton,
  VCard,
  VEmpty,
  VEntityContainer,
  VLoading,
  VPagination,
} from '@halo-dev/components'

const props = withDefaults(
  defineProps<{
    loading?: boolean
    total?: number
    page?: number
    pageSize?: number
    error?: string
    emptyTitle?: string
    emptyMessage?: string
  }>(),
  {
    loading: false,
    total: 0,
    page: 1,
    pageSize: 20,
    error: '',
    emptyTitle: '暂无数据',
    emptyMessage: '',
  },
)

const emit = defineEmits<{
  'update:page': [page: number]
  'update:pageSize': [size: number]
  refresh: []
}>()

function onPageChange({ page, size }: { page: number; size: number }) {
  emit('update:page', page)
  emit('update:pageSize', size)
}
</script>

<template>
  <VCard :body-class="['!p-0']">
    <template v-if="$slots.filters" #actions>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <slot name="filters" />
      </div>
    </template>
    <VLoading v-if="props.loading" />
    <VAlert v-else-if="props.error" type="error" title="加载失败" :description="props.error">
      <template #actions>
        <VButton size="sm" @click="emit('refresh')">重试</VButton>
      </template>
    </VAlert>
    <VEmpty v-else-if="props.total === 0" :title="props.emptyTitle" :message="props.emptyMessage">
      <template v-if="$slots['empty-actions']" #actions>
        <slot name="empty-actions" />
      </template>
    </VEmpty>
    <VEntityContainer v-else>
      <slot />
    </VEntityContainer>
    <template v-if="props.total > 0" #footer>
      <div
        class="flex flex-col items-start gap-3 bg-white py-3 pl-4 pr-2 sm:flex-row sm:items-center sm:justify-between sm:py-3 sm:pl-5"
      >
        <span class="text-xs text-gray-500 sm:text-sm">共 {{ props.total }} 项</span>
        <VPagination
          :page="props.page"
          :size="props.pageSize"
          :total="props.total"
          :size-options="[10, 20, 50, 100]"
          @change="onPageChange"
        />
      </div>
    </template>
  </VCard>
</template>
