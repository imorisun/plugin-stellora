import { computed, ref } from 'vue'
import { stelloraApi } from '@/api/client'
import type { StelloraStatus } from '@/api/types'

/**
 * 所有页面共享的连接状态。
 *
 * - `status` 为 null 表示尚未读取；
 * - `configured` 为 false 表示插件尚未配置 Stellora API 密钥。
 */
const status = ref<StelloraStatus | null>(null)

export function useStelloraStatus() {
  const configured = computed(() => status.value?.configured === true)

  async function load(force = false) {
    if (status.value && !force) return
    try {
      status.value = await stelloraApi.status.get()
    } catch {
      status.value = { configured: false }
    }
  }

  return { status, configured, load }
}
