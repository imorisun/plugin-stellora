<script setup lang="ts">
import { computed } from 'vue'
import { MOOD_OPTIONS } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const moodOptions = [{ label: '不记录心情', value: '' }, ...MOOD_OPTIONS]

const initial = computed(() => ({ content: '', open_at: '', mood: '' }))
</script>

<template>
  <StFormModal
    title="新建时光胶囊"
    form-id="stellora-time-capsule-form"
    :width="560"
    :submitting="props.submitting"
    :initial="initial"
    submit-text="封存"
    @close="emit('close')"
    @submit="emit('submit', $event)"
  >
    <p class="mb-4 text-xs text-gray-500">
      胶囊内容会保存到 Stellora 云端，在开启日期到来之前不会显示，开启日期必须晚于今天。
    </p>
    <FormKit name="open_at" type="date" label="开启日期" validation="required" />
    <FormKit name="mood" type="select" label="此刻心情" :options="moodOptions" />
    <FormKit
      name="content"
      type="textarea"
      label="写给未来的内容"
      rows="7"
      validation="required|max:20000"
    />
  </StFormModal>
</template>
