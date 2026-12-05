<script setup lang="ts">
/**
 * 统一的卡片外壳：标题栏（标题 + 右侧说明 / 操作）→ 内容 → 底部。
 * 仅做布局封装，不改变 Halo 组件的默认样式。
 */
withDefaults(
  defineProps<{
    title: string
    meta?: string
    flush?: boolean
  }>(),
  { meta: '', flush: false },
)
</script>

<template>
  <section class="ui-card">
    <header class="ui-card__hd">
      <div class="flex min-w-0 items-baseline gap-2">
        <h3 class="ui-card__title truncate">{{ title }}</h3>
        <span v-if="meta" class="ui-card__meta truncate">{{ meta }}</span>
      </div>
      <div class="flex flex-none items-center gap-2">
        <slot name="actions" />
      </div>
    </header>
    <div class="flex min-h-0 flex-1 flex-col" :class="flush ? '' : 'py-1'">
      <slot />
    </div>
    <footer v-if="$slots.footer" class="ui-card__ft">
      <slot name="footer" />
    </footer>
  </section>
</template>
