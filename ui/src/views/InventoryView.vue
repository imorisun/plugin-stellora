<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  VAlert,
  VButton,
  VEntity,
  VEntityField,
  VLoading,
  VPageHeader,
  VSpace,
  VStatusDot,
  VTabbar,
  VTag,
} from '@halo-dev/components'
import RiArchive2Line from '~icons/ri/archive-2-line'
import { stelloraApi } from '@/api/client'
import type { InventoryCategory, InventoryItem } from '@/api/types'
import StListCard from '@/components/StListCard.vue'
import StSetupAlert from '@/components/StSetupAlert.vue'
import StSyncHint from '@/components/StSyncHint.vue'
import { usePagedList } from '@/composables/usePagedList'
import { useStelloraStatus } from '@/composables/useStelloraStatus'
import { dayLabel, daysUntil, errorMessage } from '@/utils/format'

const { status, configured, load } = useStelloraStatus()

const statusFilter = ref('')
const categoryId = ref('')
const tabs = [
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

const statusState = (item: InventoryItem): 'success' | 'default' | 'warning' =>
  item.status === 'consuming' ? 'success' : item.status === 'consumed' ? 'default' : 'warning'

/** 已过期显示为红色，30 天内到期显示为橙色。 */
function expiryTone(item: InventoryItem) {
  const days = item.days_until_expiry ?? daysUntil(item.expires_at)
  if (days === null) return ''
  if (days < 0) return 'text-red-500'
  if (days <= 30) return 'text-orange-500'
  return 'text-gray-500'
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
  <template v-else>
    <div class="m-0 md:m-4">
      <StSyncHint class="px-4 md:px-0">
        物品库存为只读视图：Stellora 的库存写入接口仍在开发中，请在 App 中维护物品。
      </StSyncHint>

      <VTabbar
        v-model:active-id="statusFilter"
        :items="tabs"
        class="w-full !rounded-none border-b border-gray-200 bg-white pt-3"
        type="outline"
      />

      <div v-if="expiring.length || expiringError" class="mt-4">
        <VAlert type="warning" title="30 天内到期的物品">
          <template v-if="expiringError" #default>
            <span class="text-sm">{{ expiringError }}</span>
          </template>
          <template v-else #default>
            <ul class="mt-1 flex flex-col gap-1 text-sm">
              <li
                v-for="item in expiring"
                :key="item.id ?? item.name"
                class="flex items-center justify-between gap-3"
              >
                <span
                  >{{ item.name
                  }}<span
                    v-if="categoryName(item.category_id)"
                    class="ml-2 text-xs text-gray-500"
                    >{{ categoryName(item.category_id) }}</span
                  ></span
                >
                <span class="text-xs" :class="expiryTone(item)"
                  >{{ item.expires_at }} · {{ dayLabel(item.expires_at) }}</span
                >
              </li>
            </ul>
          </template>
          <template #actions>
            <VButton size="sm" @click="loadExpiring">刷新</VButton>
          </template>
        </VAlert>
      </div>

      <StListCard
        v-model:page="page"
        v-model:page-size="pageSize"
        class="mt-4"
        :loading="loading"
        :error="error"
        :total="total"
        empty-title="暂无物品"
        empty-message="App 同步后的物品会显示在这里"
        @refresh="fetchList"
      >
        <template #filters>
          <FilterDropdown v-model="selectedCategory" label="分类" :items="categoryItems" />
        </template>

        <VEntity v-for="item in items" :key="item.id ?? item.name">
          <template #start>
            <VEntityField
              :title="item.name"
              :description="
                [item.specification, item.location].filter(Boolean).join(' · ') || undefined
              "
            />
          </template>
          <template #end>
            <VSpace>
              <VStatusDot
                :state="statusState(item)"
                :text="
                  item.status === 'consuming'
                    ? '使用中'
                    : item.status === 'consumed'
                      ? '已用完'
                      : item.status
                "
              />
              <VTag v-if="categoryName(item.category_id)">{{
                categoryName(item.category_id)
              }}</VTag>
              <span class="text-sm font-medium tabular-nums text-gray-900"
                >× {{ item.quantity }}</span
              >
              <span v-if="item.expires_at" class="text-xs" :class="expiryTone(item)">
                {{ item.expires_at }} 到期（{{ dayLabel(item.expires_at) }}）
              </span>
              <span v-else class="text-xs text-gray-400">无保质期</span>
            </VSpace>
          </template>
        </VEntity>
      </StListCard>
    </div>
  </template>
</template>
