<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { VAlert, VButton, VPagination } from '@halo-dev/components'
import RiLock2Line from '~icons/ri/lock-2-line'
import RiMailOpenLine from '~icons/ri/mail-open-line'
import { stelloraApi } from '@/api/client'
import type { TimeCapsule } from '@/api/types'
import TimeCapsuleModal from '@/components/modals/TimeCapsuleModal.vue'
import { useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { dayLabel, moodOf, shortDate, weekdayName } from '@/utils/format'

const { submitting, run } = useAction()
const { items, total, page, pageSize, loading, error, fetchList } = usePagedList<TimeCapsule>(
  (params) => stelloraApi.timeCapsules.list(params),
)

onMounted(fetchList)

const modalVisible = ref(false)

function openCreate() {
  modalVisible.value = true
}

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

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}

/** sealed 未到期、ready 已到期未开启、opened 已开启。 */
function stateOf(capsule: TimeCapsule): { label: string; chip: string } {
  switch (capsule.state) {
    case 'opened':
      return { label: '已开启', chip: 'ui-chip--accent' }
    case 'ready':
      return { label: '可以开启', chip: 'ui-chip--warn' }
    default:
      return { label: '未到期', chip: '' }
  }
}

defineExpose({ openCreate })
</script>

<template>
  <div class="flex flex-col gap-4">
    <VAlert v-if="error" type="error" title="时光胶囊加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">还没有时光胶囊</span>
        <VButton type="secondary" @click="openCreate">新建胶囊</VButton>
      </div>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <article
          v-for="(item, index) in items"
          :key="item.id ?? item.open_at ?? index"
          class="ui-card px-[18px] py-4"
        >
          <header class="flex items-center gap-2">
            <RiLock2Line v-if="item.state === 'sealed'" class="text-gray-300" />
            <RiMailOpenLine v-else class="text-gray-400" />
            <span class="text-[13px] font-medium text-gray-900">
              开启日 {{ shortDate(item.open_at) }}
            </span>
            <span class="text-xs text-gray-400">{{ weekdayName(item.open_at) }}</span>
            <span class="flex-1" />
            <span class="ui-chip" :class="stateOf(item).chip">{{ stateOf(item).label }}</span>
          </header>

          <p
            v-if="item.state !== 'sealed' && item.content"
            class="mt-2.5 line-clamp-6 whitespace-pre-wrap break-all text-[13px] leading-6 text-gray-700"
          >
            {{ item.content }}
          </p>
          <p v-else class="mt-2.5 text-[13px] leading-6 text-gray-400">
            内容将在开启日到来后显示，需要到 Stellora App 中开启。
          </p>

          <footer class="mt-3 flex items-center gap-2">
            <span v-if="moodOf(item.mood)" class="flex items-center gap-1.5 text-[11px] text-gray-500">
              <span
                class="h-2 w-2 rounded-full"
                :style="{ backgroundColor: moodOf(item.mood)?.color }"
              />
              {{ moodOf(item.mood)?.label }}
            </span>
            <span class="flex-1" />
            <span class="text-[11px] text-gray-400">
              <template v-if="item.state === 'opened'">
                已于 {{ shortDate(item.opened_at) }} 开启
              </template>
              <template v-else>{{ dayLabel(item.open_at) }}</template>
            </span>
          </footer>
        </article>
      </div>

      <div v-if="total > pageSize" class="flex items-center justify-between px-1">
        <span class="text-xs text-gray-400">共 <span class="ui-num">{{ total }}</span> 封</span>
        <VPagination
          :page="page"
          :size="pageSize"
          :total="total"
          :size-options="[10, 20, 50, 100]"
          @change="onPageChange"
        />
      </div>
    </template>

    <TimeCapsuleModal
      v-if="modalVisible"
      :submitting="submitting"
      @close="modalVisible = false"
      @submit="onSubmit"
    />
  </div>
</template>
