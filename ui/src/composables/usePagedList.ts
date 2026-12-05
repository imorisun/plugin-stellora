import { ref, watch, type Ref } from 'vue'
import type { Page } from '@/api/types'
import { errorMessage } from '@/utils/format'

export type PageParams = {
  page: number
  pageSize: number
}

/**
 * 分页列表的通用状态：页码或每页条数变化时自动重新请求，
 * 并忽略已经被新请求覆盖的旧响应。
 */
export function usePagedList<T>(fetcher: (params: PageParams) => Promise<Page<T>>) {
  const items: Ref<T[]> = ref([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(20)
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')
  let sequence = 0

  async function fetchList() {
    const current = ++sequence
    loading.value = true
    try {
      const result = await fetcher({ page: page.value, pageSize: pageSize.value })
      if (current !== sequence) return
      items.value = result.items ?? []
      total.value = result.total ?? 0
      error.value = ''
    } catch (requestError) {
      if (current !== sequence) return
      items.value = []
      total.value = 0
      error.value = errorMessage(requestError)
    } finally {
      if (current === sequence) {
        loading.value = false
        loaded.value = true
      }
    }
  }

  /** 筛选条件变化后回到第一页重新加载。 */
  function reload() {
    if (page.value !== 1) {
      page.value = 1
      return Promise.resolve()
    }
    return fetchList()
  }

  watch([page, pageSize], fetchList)

  return { items, total, page, pageSize, loading, loaded, error, fetchList, reload }
}
