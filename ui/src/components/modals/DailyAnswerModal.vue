<script setup lang="ts">
import { computed } from 'vue'
import { today } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'

const props = defineProps<{ submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const initial = computed(() => ({ date: today(), answer: '', question: '' }))
</script>

<template>
  <StFormModal
    title="提交每日一问"
    form-id="stellora-daily-answer-form"
    :width="560"
    :submitting="props.submitting"
    :initial="initial"
    submit-text="提交"
    @close="emit('close')"
    @submit="emit('submit', $event)"
  >
    <FormKit name="date" type="date" label="回答日期" validation="required" />
    <FormKit name="question" type="text" label="问题" help="可选。留空时沿用 App 当天的问题" />
    <FormKit name="answer" type="textarea" label="回答" rows="5" validation="required|max:20000" />
  </StFormModal>
</template>
