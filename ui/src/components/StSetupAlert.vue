<script setup lang="ts">
import { VAlert, VButton, VSpace } from '@halo-dev/components'
import { useRouter } from 'vue-router'
import { useStelloraStatus } from '@/composables/useStelloraStatus'

const props = defineProps<{ message?: string | null }>()

const router = useRouter()
const { load } = useStelloraStatus()

function openSettings() {
  router.push({ name: 'PluginDetail', params: { name: 'stellora' }, query: { tab: 'detail' } })
}
</script>

<template>
  <VAlert
    class="m-0 md:m-4"
    type="warning"
    :title="props.message ? 'Stellora 连接异常' : '尚未配置 Stellora API 密钥'"
    :description="
      props.message ??
      'Stellora 接口需要 Pro 会员专属密钥。请先在 Stellora App「我的 → MCP 接入」中查看密钥，再到插件设置中选择或新建一个密钥。'
    "
  >
    <template #actions>
      <VSpace>
        <VButton size="sm" @click="load(true)">重新检查</VButton>
        <VButton v-if="!props.message" type="secondary" size="sm" @click="openSettings">
          前往插件设置
        </VButton>
      </VSpace>
    </template>
  </VAlert>
</template>
