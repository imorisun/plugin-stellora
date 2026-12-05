<script setup lang="ts">
import { computed, ref } from 'vue'
import { fileUrl } from '@/api/client'
import type { Moment, MomentImageDraft } from '@/api/types'
import { MOOD_OPTIONS } from '@/utils/format'
import StFormModal from '@/components/StFormModal.vue'
import StImagePicker from '@/components/StImagePicker.vue'

const props = defineProps<{ moment: Moment | null; submitting?: boolean }>()

const emit = defineEmits<{
  close: []
  submit: [data: Record<string, unknown>]
}>()

const images = ref<MomentImageDraft[]>(
  (props.moment?.images ?? [])
    .filter((image) => image.blobId)
    .map((image) => ({ id: image.blobId as string, preview: fileUrl(image.blobId) })),
)

const moodOptions = [{ label: '不记录心情', value: '' }, ...MOOD_OPTIONS]

/** datetime-local 控件需要的是不带时区的本地时间。 */
function toLocalInput(value: string | null): string {
  return value ? value.slice(0, 16) : ''
}

const initial = computed(() => ({
  body: props.moment?.body ?? '',
  tags: props.moment?.tags?.join(', ') ?? '',
  happened_at: toLocalInput(props.moment?.happened_at ?? null),
  mood: props.moment?.mood ?? '',
}))

function onSubmit(data: Record<string, unknown>) {
  emit('submit', {
    ...data,
    tags: String(data.tags ?? '')
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    image_file_ids: images.value.map((image) => image.id),
  })
}
</script>

<template>
  <StFormModal
    :title="props.moment ? '编辑瞬间' : '发布瞬间'"
    form-id="stellora-moment-form"
    :width="680"
    :submitting="props.submitting"
    :submit-text="props.moment ? '保存' : '发布'"
    :initial="initial"
    @close="emit('close')"
    @submit="onSubmit"
  >
    <FormKit name="body" type="textarea" label="正文" rows="6" validation="required|max:20000" />
    <FormKit
      name="tags"
      type="text"
      label="标签"
      help="多个标签用逗号分隔"
      placeholder="例如：散步, 海边"
    />
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <FormKit name="happened_at" type="datetime-local" label="发生时间" help="留空表示不指定" />
      <FormKit
        v-if="props.moment"
        name="mood"
        type="select"
        label="心情"
        :options="moodOptions"
        help="发布时不支持设置心情，发布后可再编辑"
      />
    </div>
    <div class="formkit-outer mb-4">
      <div class="formkit-label mb-2 block text-sm font-medium text-gray-900">照片</div>
      <StImagePicker v-model="images" :max="9" />
    </div>
  </StFormModal>
</template>
