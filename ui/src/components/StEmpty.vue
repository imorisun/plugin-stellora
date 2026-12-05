<script setup lang="ts">
/**
 * 空状态：
 * - 默认是一行紧凑提示，用于卡片内的小块空白；
 * - `fill` 时渲染为虚线占位面板并撑满卡片剩余空间，让没有数据的卡片也保持整齐的高度。
 */
withDefaults(defineProps<{ text: string; loading?: boolean; fill?: boolean }>(), {
  loading: false,
  fill: false,
})
</script>

<template>
  <div v-if="fill" class="ui-empty-panel">
    <span v-if="loading" class="h-1.5 w-1.5 animate-pulse rounded-full bg-gray-300" />
    <span>{{ loading ? '正在加载…' : text }}</span>
    <slot />
  </div>
  <div v-else class="ui-empty">
    <span v-if="loading" class="h-1.5 w-1.5 animate-pulse rounded-full bg-gray-300" />
    {{ loading ? '正在加载…' : text }}
  </div>
</template>
