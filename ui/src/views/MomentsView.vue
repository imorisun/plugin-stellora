<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { VAlert, VButton, VLoading, VPageHeader, VPagination } from '@halo-dev/components'
import RiAddLine from '~icons/ri/add-line'
import RiChat3Line from '~icons/ri/chat-3-line'
import { fileUrl, stelloraApi } from '@/api/client'
import type { Moment } from '@/api/types'
import MomentDetailModal from '@/components/modals/MomentDetailModal.vue'
import MomentEditingModal from '@/components/modals/MomentEditingModal.vue'
import StMonthFilter from '@/components/StMonthFilter.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { confirmDelete, useAction } from '@/composables/useAction'
import { usePagedList } from '@/composables/usePagedList'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import { dayGroupLabel, moodOf, timeLabel } from '@/utils/format'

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

/** 信息流按天分组，日期标题与 App 一致：今天 / 昨天 / 12 月 3 日。 */
const groups = computed(() => {
  const result: { label: string; moments: Moment[] }[] = []
  items.value.forEach((moment) => {
    const label = dayGroupLabel(moment.happened_at || moment.created_at)
    const last = result[result.length - 1]
    if (last?.label === label) last.moments.push(moment)
    else result.push({ label, moments: [moment] })
  })
  return result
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

function images(moment: Moment) {
  return (moment.images ?? []).filter((image) => image.blobId)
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
        写一条
      </VButton>
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="ui-page">
    <div class="ui-toolbar">
      <SearchInput v-model="keyword" placeholder="搜索瞬间、标签或追记…" />
      <StMonthFilter v-model="month" />
      <FilterDropdown
        v-if="tagItems.length > 2"
        v-model="selectedTag"
        label="标签"
        :items="tagItems"
      />
    </div>

    <VAlert v-if="error" type="error" title="瞬间加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-[13px] text-gray-400">还没有瞬间</span>
        <VButton type="secondary" @click="openCreate">写一条</VButton>
      </div>
    </div>

    <template v-else>
      <section v-for="group in groups" :key="group.label">
        <div class="mb-2 flex items-center gap-2 px-1">
          <span class="text-xs font-medium text-gray-500">{{ group.label }}</span>
          <span class="text-xs text-gray-300">{{ group.moments.length }} 条</span>
        </div>
        <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <article
            v-for="moment in group.moments"
            :key="moment.id ?? moment.body"
            class="ui-card group px-5 py-4 transition-shadow hover:shadow-[0_10px_30px_-22px_rgba(20,22,26,0.45)]"
          >
            <header class="flex items-center gap-2">
              <span class="ui-num text-[13px] font-medium text-gray-900">
                {{ timeLabel(moment.happened_at || moment.created_at) || '—' }}
              </span>
              <span v-if="moment.appends?.length" class="ui-chip">
                {{ moment.appends.length }} 追记
              </span>
              <span class="flex-1" />
              <span
                v-if="moodOf(moment.mood)"
                class="flex items-center gap-1.5 text-[11px] text-gray-500"
              >
                <span
                  class="h-2 w-2 rounded-full"
                  :style="{ backgroundColor: moodOf(moment.mood)?.color }"
                />
                {{ moodOf(moment.mood)?.label }}
              </span>
            </header>

            <p
              class="mt-2.5 line-clamp-4 whitespace-pre-wrap break-all text-[13px] leading-6 text-gray-700"
            >
              {{ moment.body }}
            </p>

            <div v-if="images(moment).length" class="mt-3 flex flex-wrap gap-2">
              <button
                v-for="(image, index) in images(moment).slice(0, 6)"
                :key="image.blobId"
                type="button"
                class="relative h-[72px] w-[72px] overflow-hidden rounded-[10px] bg-gray-50"
                @click="detailId = moment.id ?? ''"
              >
                <img
                  :src="fileUrl(image.blobId)"
                  alt=""
                  loading="lazy"
                  class="h-full w-full object-cover"
                />
                <span
                  v-if="images(moment).length > 6 && index === 5"
                  class="absolute inset-0 flex items-center justify-center bg-gray-900/50 text-xs font-medium text-white"
                >
                  +{{ images(moment).length - 5 }}
                </span>
              </button>
            </div>

            <footer class="mt-auto flex items-center gap-1.5 pt-3">
              <span v-for="item in moment.tags?.slice(0, 3)" :key="item" class="ui-chip">
                #{{ item }}
              </span>
              <span class="flex-1" />
              <div
                class="flex items-center gap-3 text-[11px] text-gray-400 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <button
                  type="button"
                  class="hover:text-gray-900"
                  @click="detailId = moment.id ?? ''"
                >
                  详情
                </button>
                <button type="button" class="hover:text-gray-900" @click="openEdit(moment)">
                  编辑
                </button>
                <button type="button" class="hover:text-red-500" @click="onDelete(moment)">
                  删除
                </button>
              </div>
            </footer>
          </article>
        </div>
      </section>

      <div v-if="total > pageSize" class="flex justify-center pt-1">
        <VPagination
          :page="page"
          :size="pageSize"
          :total="total"
          :size-options="[10, 20, 50]"
          @change="
            (value: { page: number; size: number }) => {
              page = value.page
              pageSize = value.size
            }
          "
        />
      </div>
    </template>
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
