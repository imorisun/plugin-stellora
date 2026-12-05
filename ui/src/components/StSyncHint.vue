<template>
  <p class="flex items-start gap-1.5 text-xs leading-5 text-gray-400">
    <RiInformationLine class="mt-0.5 flex-none" />
    <span>
      <slot>
        数据来自 Stellora App 最近一次同步的快照；在 Halo 中提交的修改会进入同步队列，App
        同步后生效。
      </slot>
    </span>
  </p>
</template>

<script setup lang="ts">
import RiInformationLine from '~icons/ri/information-line'
</script>
