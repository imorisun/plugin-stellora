<script setup lang="ts">
import { VButton, VModal, VSpace } from '@halo-dev/components'

withDefaults(
  defineProps<{
    title: string
    formId: string
    width?: number
    submitting?: boolean
    submitText?: string
    /** 表单初始值。 */
    initial?: Record<string, unknown>
  }>(),
  { width: 600, submitting: false, submitText: '保存', initial: undefined },
)

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()
</script>

<template>
  <VModal :title="title" :width="width" :layer-closable="!submitting" @close="emit('close')">
    <FormKit
      :id="formId"
      type="form"
      :actions="false"
      :value="initial"
      @submit="(data: Record<string, unknown>) => emit('submit', data)"
    >
      <slot />
    </FormKit>
    <template #footer>
      <VSpace>
        <VButton type="secondary" :loading="submitting" @click="$formkit.submit(formId)">
          {{ submitText }}
        </VButton>
        <VButton :disabled="submitting" @click="emit('close')">取消</VButton>
      </VSpace>
    </template>
  </VModal>
</template>
