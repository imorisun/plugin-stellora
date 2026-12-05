<script setup lang="ts">
import { computed } from 'vue'

/** 模拟 Halo 控制台的外框：左侧菜单 + 顶部栏 + 内容区，用于在本地核对页面视觉效果。 */
const props = defineProps<{ page: string }>()

const menus = [
  { key: 'overview', label: '概览' },
  { key: 'moments', label: '瞬间' },
  { key: 'todos', label: '待办' },
  { key: 'habits', label: '习惯' },
  { key: 'ledger', label: '账本' },
  { key: 'memories', label: '回顾' },
  { key: 'schedule', label: '课表' },
  { key: 'inventory', label: '物品' },
]

const current = computed(() => menus.find((item) => item.key === props.page) ?? menus[0]!)

function go(key: string) {
  location.search = `?page=${key}`
}
</script>

<template>
  <div class="flex h-screen w-full overflow-hidden bg-[#f6f6f7] text-[13px] text-gray-800">
    <aside class="flex w-[232px] flex-none flex-col border-r border-[#ededf0] bg-white">
      <div class="flex h-14 items-center gap-2 px-5">
        <span class="flex h-6 w-6 items-center justify-center rounded-md bg-gray-900 text-[11px] font-bold text-white">S</span>
        <span class="text-[15px] font-semibold tracking-tight text-gray-900">Halo</span>
      </div>
      <div class="px-3 pb-2 pt-3 text-[11px] font-medium uppercase tracking-wide text-gray-400">Stellora</div>
      <nav class="flex flex-col gap-0.5 px-2">
        <button
          v-for="item in menus"
          :key="item.key"
          type="button"
          class="flex h-9 items-center gap-2.5 rounded-lg px-3 text-left text-[13px] transition-colors"
          :class="item.key === page ? 'bg-gray-100 font-medium text-gray-900' : 'text-gray-600 hover:bg-gray-50'"
          @click="go(item.key)"
        >
          <span class="h-1.5 w-1.5 rounded-full" :class="item.key === page ? 'bg-gray-900' : 'bg-gray-300'" />
          {{ item.label }}
        </button>
      </nav>
      <div class="mt-auto px-5 py-4 text-[11px] text-gray-400">Stellora 插件预览</div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="flex h-14 flex-none items-center justify-between border-b border-[#ededf0] bg-white px-6">
        <div class="text-[13px] text-gray-500">
          Stellora <span class="mx-1.5 text-gray-300">/</span>
          <span class="text-gray-900">{{ current.label }}</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-[12px] text-gray-400">晨阳</span>
          <span class="h-7 w-7 rounded-full bg-gray-200" />
        </div>
      </header>
      <main class="min-h-0 flex-1 overflow-auto">
        <slot>
          <PreviewApp />
        </slot>
      </main>
    </div>
  </div>
</template>
