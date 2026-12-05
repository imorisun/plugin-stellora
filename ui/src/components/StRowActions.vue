<script setup lang="ts">
import { VDropdownItem } from '@halo-dev/components'

withDefaults(defineProps<{ deletable?: boolean }>(), { deletable: true })

const emit = defineEmits<{ edit: []; delete: [] }>()
</script>

<template>
  <VDropdownItem @click="emit('edit')">编辑</VDropdownItem>
  <slot />
  <VDropdownItem v-if="deletable" type="danger" @click="emit('delete')">删除</VDropdownItem>
</template>
