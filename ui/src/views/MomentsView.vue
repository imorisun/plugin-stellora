<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  VButton,
  VDropdownItem,
  VEntity,
  VEntityField,
  VLoading,
  VPageHeader,
  VSpace,
  VTag,
} from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiChat3Line from '~icons/ri/chat-3-line'
import { fileUrl, stelloraApi } from '@/api/client'
import type { Moment } from '@/api/types'
import MomentDetailModal from '@/components/modals/MomentDetailModal.vue'
import MomentEditingModal from '@/components/modals/MomentEditingModal.vue'
import StListCard from '@/components/StListCard.vue'
import StMonthFilter from '@/components/StMonthFilter.vue'
import StRowActions from '@/components/StRowActions.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import { formatDateTime, moodOf } from '@/utils/format'

const { status, configured, load } = useStelloraStatus()
const { submitting, run } = useAction()

const keyword = ref('')
const month = ref('')
const tag = ref('')

const { items, total, page, pageSize, loading, error, fetchList, reload } = usePagedList<Moment>(
  (params) =>
    stelloraApi.moments.list({
      ...params,
      month: month.value,
      tag: tag.value,
      keyword: keyword.value,
    }),
)

/** 当前页出现过的标签，作为快捷筛选项。 */
const tagItems = computed(() => {
  const tags = new Set<string>()
  items.value.forEach((moment) => moment.tags?.forEach((item) => tags.add(item)))
  return [
    { label: '全部标签', value: '' },
    ...[...tags].sort().map((value) => ({ label: value, value })),
  ]
})

const selectedTag = computed({
  get: () => tag.value,
  set: (value: string | number | boolean) => {
    tag.value = String(value ?? '')
  },
})

const editingVisible = ref(false)
const editing = ref<Moment | null>(null)
const detailId = ref('')

onMounted(() => {
  load().then(fetchList)
})

let keywordTimer: ReturnType<typeof setTimeout> | undefined
watch(keyword, () => {
  clearTimeout(keywordTimer)
  keywordTimer = setTimeout(reload, 300)
})
watch([month, tag], reload)

function openCreate() {
  editing.value = null
  editingVisible.value = true
}

function openEdit(moment: Moment) {
  editing.value = moment
  editingVisible.value = true
}

async function onSave(data: Record<string, unknown>) {
  const id = editing.value?.id
  const success = await run(
    () => (id ? stelloraApi.moments.update(id, data) : stelloraApi.moments.create(data)),
    id ? '修改已提交到同步队列，App 同步后生效' : '瞬间已发布，App 同步后可见',
  )
  if (success) {
    editingVisible.value = false
    await fetchList()
  }
}

function onDelete(moment: Moment) {
  if (!moment.id) return
  confirmDelete(
    '确定删除这条瞬间吗？云端会立即移除，App 下次同步后本地也会一并删除，且不可恢复。',
    async () => {
      await stelloraApi.moments.remove(moment.id as string)
      await fetchList()
    },
  )
}

function happenedLabel(moment: Moment): string {
  return moment.happened_at ? formatDateTime(moment.happened_at).slice(0, 10) : '未指定时间'
}

function thumbnails(moment: Moment) {
  return (moment.images ?? []).filter((image) => image.blobId).slice(0, 3)
}
</script>

<template>
  <VPageHeader title="瞬间">
    <template #icon>
      <RiChat3Line class="mr-2" />
    </template>
    <template #actions>
      <VButton v-if="configured" type="secondary" @click="openCreate">
        <template #icon>
          <RiAddLine />
        </template>
        发布
      </VButton>
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="m-0 md:m-4">
    <StSyncHint class="px-4 md:px-0">
      瞬间来自 App 最近一次同步的云端快照；在 Halo 中发布、修改的瞬间会进入同步队列，App
      同步后可见。
    </StSyncHint>
    <StListCard
      v-model:page="page"
      v-model:page-size="pageSize"
      :loading="loading"
      :error="error"
      :total="total"
      empty-title="暂无瞬间"
      empty-message="在 App 中记录的瞬间同步后会显示在这里"
      @refresh="fetchList"
    >
      <template #filters>
        <SearchInput v-model="keyword" placeholder="搜索正文、标签或追记" />
        <StMonthFilter v-model="month" />
        <FilterDropdown
          v-if="tagItems.length > 2"
          v-model="selectedTag"
          label="标签"
          :items="tagItems"
        />
      </template>
      <template #empty-actions>
        <VButton type="secondary" @click="openCreate">发布瞬间</VButton>
      </template>

      <VEntity v-for="moment in items" :key="moment.id ?? moment.body">
        <template #start>
          <VEntityField
            :description="moment.appends?.length ? `含 ${moment.appends.length} 条追记` : undefined"
          >
            <template #title>
              <span class="line-clamp-2 whitespace-pre-wrap break-all text-sm leading-6">
                {{ moment.body }}
              </span>
            </template>
          </VEntityField>
        </template>
        <template #end>
          <VSpace>
            <div v-if="thumbnails(moment).length" class="flex -space-x-2">
              <img
                v-for="image in thumbnails(moment)"
                :key="image.blobId"
                :src="fileUrl(image.blobId)"
                alt=""
                loading="lazy"
                class="h-8 w-8 rounded-lg border-2 border-white bg-gray-100 object-cover"
              />
            </div>
            <VTag v-for="item in moment.tags?.slice(0, 3)" :key="item">{{ item }}</VTag>
            <span v-if="moodOf(moment.mood)" class="flex items-center gap-1 text-xs text-gray-500">
              <span
                class="h-2 w-2 rounded-full"
                :style="{ backgroundColor: moodOf(moment.mood)?.color }"
              />
              {{ moodOf(moment.mood)?.label }}
            </span>
            <span class="text-xs text-gray-500">{{ happenedLabel(moment) }}</span>
          </VSpace>
        </template>
        <template #dropdownItems>
          <VDropdownItem @click="detailId = moment.id ?? ''">查看详情</VDropdownItem>
          <StRowActions @edit="openEdit(moment)" @delete="onDelete(moment)" />
        </template>
      </VEntity>
    </StListCard>
  </div>

  <MomentEditingModal
    v-if="editingVisible"
    :key="editing?.id ?? 'new'"
    :moment="editing"
    :submitting="submitting"
    @close="editingVisible = false"
    @submit="onSave"
  />
  <MomentDetailModal
    v-if="detailId"
    :moment-id="detailId"
    @close="detailId = ''"
    @edit="
      (moment) => {
        detailId = ''
        openEdit(moment)
      }
    "
    @remove="
      (moment) => {
        detailId = ''
        onDelete(moment)
      }
    "
  />
</template>
