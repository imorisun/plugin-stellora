<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { VAlert, VButton, VLoading, VPageHeader, VPagination } from '@halo-dev/components'
import RiArchive2Line from '~icons/ri/archive-2-line'
import { stelloraApi } from '@/api/client'
import type { InventoryCategory, InventoryItem } from '@/api/types'
import StSetupAlert from '@/components/StSetupAlert.vue'
import { usePagedList } from '@/composables/usePagedList'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import { daysUntil, errorMessage, shortDate } from '@/utils/format'

const { status, configured, load } = useStelloraStatus()

const statusFilter = ref('')
const categoryId = ref('')
const statusTabs = [
  { id: '', label: '全部' },
  { id: 'consuming', label: '使用中' },
  { id: 'consumed', label: '已用完' },
]

const categories = ref<InventoryCategory[]>([])
const expiring = ref<InventoryItem[]>([])
const expiringError = ref('')

const { items, total, page, pageSize, loading, error, fetchList, reload } =
  usePagedList<InventoryItem>((params) =>
    stelloraApi.inventory.items({
      ...params,
      status: statusFilter.value,
      category_id: categoryId.value,
    }),
  )

const categoryItems = computed(() => [
  { label: '全部分类', value: '' },
  ...categories.value.map((category) => ({ label: category.name, value: category.id ?? '' })),
])

const selectedCategory = computed({
  get: () => categoryId.value,
  set: (value: string | number | boolean) => {
    categoryId.value = String(value ?? '')
  },
})

async function loadCategories() {
  try {
    categories.value = (await stelloraApi.inventory.categories()).items ?? []
  } catch {
    categories.value = []
  }
}

async function loadExpiring() {
  expiringError.value = ''
  try {
    expiring.value =
      (await stelloraApi.inventory.expiring({ within_days: 30, page_size: 20 })).items ?? []
  } catch (requestError) {
    expiringError.value = errorMessage(requestError)
  }
}

onMounted(async () => {
  await load()
  if (!configured.value) return
  await Promise.all([fetchList(), loadCategories(), loadExpiring()])
})

watch([statusFilter, categoryId], reload)

const categoryName = (id?: string | null) =>
  categories.value.find((category) => category.id === id)?.name ?? ''

const statusLabel = (item: InventoryItem): string =>
  item.status === 'consuming' ? '使用中' : item.status === 'consumed' ? '已用完' : item.status

/** 已过期显示为红色，30 天内到期显示为橙色。 */
function expiryTone(item: InventoryItem): string {
  const days = item.days_until_expiry ?? daysUntil(item.expires_at)
  if (days === null || days === undefined) return 'text-gray-400'
  if (days < 0) return 'text-[#b43a3e]'
  if (days <= 30) return 'text-[#9a5b12]'
  return 'text-gray-400'
}

function expiryText(item: InventoryItem): string {
  if (!item.expires_at) return '无保质期'
  const days = item.days_until_expiry ?? daysUntil(item.expires_at)
  if (days === null || days === undefined) return item.expires_at
  if (days < 0) return `已过期 ${-days} 天`
  if (days === 0) return '今天到期'
  return `${shortDate(item.expires_at)} 到期 · 还有 ${days} 天`
}

function onPageChange({ page: nextPage, size }: { page: number; size: number }) {
  page.value = nextPage
  pageSize.value = size
  fetchList()
}
</script>

<template>
  <VPageHeader title="物品">
    <template #icon>
      <RiArchive2Line class="mr-2" />
    </template>
  </VPageHeader>

  <VLoading v-if="!status" />
  <StSetupAlert v-else-if="!configured" />
  <div v-else class="ui-page">
    <div class="ui-toolbar">
      <div class="ui-seg">
        <button
          v-for="tab in statusTabs"
          :key="tab.id"
          type="button"
          class="ui-seg__item"
          :class="{ 'ui-seg__item--active': statusFilter === tab.id }"
          @click="statusFilter = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
      <span class="flex-1" />
      <span class="text-xs text-gray-400">库存为只读视图，请到 App 中维护</span>
      <FilterDropdown v-model="selectedCategory" label="分类" :items="categoryItems" />
    </div>

    <VAlert v-if="error" type="error" title="物品加载失败" :description="error">
      <template #actions>
        <VButton size="sm" @click="fetchList">重试</VButton>
      </template>
    </VAlert>

    <section v-if="expiring.length || expiringError" class="ui-card">
      <header class="ui-subhd">
        <span class="text-[13px] font-medium text-gray-900">30 天内到期</span>
        <span class="text-xs text-gray-400">{{ expiring.length }} 件</span>
        <span class="flex-1" />
        <button type="button" class="text-xs text-gray-400 hover:text-gray-900" @click="loadExpiring">
          刷新
        </button>
      </header>
      <p v-if="expiringError" class="px-[18px] py-3 text-xs text-[#b43a3e]">{{ expiringError }}</p>
      <div v-for="item in expiring" :key="item.id ?? item.name" class="ui-row">
        <div class="ui-row__main">
          <div class="flex min-w-0 items-center gap-2">
            <span class="ui-row__title">{{ item.name }}</span>
            <span v-if="categoryName(item.category_id)" class="ui-chip">
              {{ categoryName(item.category_id) }}
            </span>
          </div>
          <div class="ui-row__desc">{{ item.specification || '未填写规格' }}</div>
        </div>
        <span class="text-xs" :class="expiryTone(item)">{{ expiryText(item) }}</span>
      </div>
    </section>

    <div v-if="loading" class="ui-card">
      <div class="ui-empty">正在加载…</div>
    </div>

    <div v-else-if="!items.length" class="ui-card">
      <div class="ui-empty">还没有物品，App 同步后会显示在这里</div>
    </div>

    <section v-else class="ui-card">
      <header class="ui-subhd">
        <span class="text-[13px] font-medium text-gray-900">物品清单</span>
        <span class="text-xs text-gray-400">{{ total }} 件</span>
      </header>

      <div v-for="item in items" :key="item.id ?? item.name" class="ui-row">
        <div class="ui-row__main">
          <div class="flex min-w-0 items-center gap-2">
            <span class="ui-row__title">{{ item.name }}</span>
            <span
              class="ui-chip"
              :class="item.status === 'consuming' ? 'ui-chip--accent' : ''"
            >
              {{ statusLabel(item) }}
            </span>
            <span v-if="categoryName(item.category_id)" class="ui-chip">
              {{ categoryName(item.category_id) }}
            </span>
          </div>
          <div class="ui-row__desc">
            {{ [item.specification, item.location].filter(Boolean).join(' · ') || '未填写摆放位置' }}
          </div>
        </div>

        <span class="ui-num flex-none text-xs text-gray-500">× {{ item.quantity }}</span>
        <span class="flex-none text-xs" :class="expiryTone(item)">{{ expiryText(item) }}</span>
      </div>
    </section>

    <div v-if="total > pageSize" class="flex items-center justify-between px-1">
      <span class="text-xs text-gray-400">共 <span class="ui-num">{{ total }}</span> 件</span>
      <VPagination
        :page="page"
        :size="pageSize"
        :total="total"
        :size-options="[10, 20, 50, 100]"
        @change="onPageChange"
      />
    </div>
  </div>
</template>
