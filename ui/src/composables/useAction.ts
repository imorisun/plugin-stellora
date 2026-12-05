import { ref } from 'vue'
import { Dialog, Toast } from '@halo-dev/components'
import { QUEUED_MESSAGE } from '@/utils/format'

/**
 * 写入类操作的通用状态。请求失败时由控制台统一弹出错误提示，这里只需要恢复按钮状态。
 */
export function useAction() {
  const submitting = ref(false)

  async function run(action: () => Promise<unknown>, message = QUEUED_MESSAGE) {
    submitting.value = true
    try {
      await action()
      if (message) Toast.success(message)
      return true
    } catch {
      return false
    } finally {
      submitting.value = false
    }
  }

  return { submitting, run }
}

/** 危险操作（删除）的二次确认。 */
export function confirmDelete(description: string, onConfirm: () => Promise<unknown>) {
  Dialog.warning({
    title: '删除确认',
    description,
    confirmText: '删除',
    confirmType: 'danger',
    cancelText: '取消',
    async onConfirm() {
      await onConfirm()
      Toast.success('已删除')
    },
  })
}
