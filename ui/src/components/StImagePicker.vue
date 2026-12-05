<script setup lang="ts">
import { ref } from 'vue'
import { Toast, VLoading } from '@halo-dev/components'
import { stelloraApi } from '@/api/client'
import type { MomentImageDraft } from '@/api/types'
import RiAddLine from '~icons/ri/add-line'
import RiCloseLine from '~icons/ri/close-line'

const props = defineProps<{ modelValue: MomentImageDraft[]; max?: number }>()
const emit = defineEmits<{ 'update:modelValue': [value: MomentImageDraft[]] }>()

const limit = props.max ?? 9
const uploading = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)

function openPicker() {
  inputRef.value?.click()
}

async function onFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  const remain = limit - props.modelValue.length
  if (files.length > remain) {
    Toast.warning(`瞬间最多包含 ${limit} 张图片，已忽略超出部分`)
  }
  uploading.value = true
  const uploaded: MomentImageDraft[] = []
  try {
    for (const file of files.slice(0, remain)) {
      if (!file.type.startsWith('image/')) {
        Toast.warning(`「${file.name}」不是图片，已忽略`)
        continue
      }
      // 单个文件依次上传，失败时由控制台统一提示，已成功的图片会保留。
      const result = await stelloraApi.files.upload(file)
      uploaded.push({ id: result.file_id, preview: URL.createObjectURL(file) })
    }
  } catch {
    // 错误提示由 axiosInstance 的统一拦截器负责
  } finally {
    uploading.value = false
  }
  if (uploaded.length) {
    emit('update:modelValue', [...props.modelValue, ...uploaded])
  }
}

function remove(index: number) {
  const next = [...props.modelValue]
  next.splice(index, 1)
  emit('update:modelValue', next)
}
</script>

<template>
  <div>
    <div class="grid grid-cols-4 gap-2 sm:grid-cols-6">
      <div
        v-for="(image, index) in props.modelValue"
        :key="image.id"
        class="group relative aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-100"
      >
        <img :src="image.preview" alt="" class="h-full w-full object-cover" />
        <button
          type="button"
          class="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-gray-900/70 text-white opacity-0 transition-opacity hover:bg-gray-900 group-hover:opacity-100"
          aria-label="移除图片"
          @click="remove(index)"
        >
          <RiCloseLine />
        </button>
      </div>
      <button
        v-if="props.modelValue.length < limit"
        type="button"
        class="flex aspect-square items-center justify-center rounded-lg border border-dashed border-gray-300 text-gray-500 transition-colors hover:border-gray-400 hover:text-gray-700"
        @click="openPicker"
      >
        <VLoading v-if="uploading" />
        <RiAddLine v-else class="text-xl" />
      </button>
    </div>
    <input ref="inputRef" type="file" accept="image/*" multiple class="hidden" @change="onFiles" />
    <p class="mt-1.5 text-xs text-gray-500">
      最多 {{ limit }} 张。图片会先上传到 Stellora 云空间（单张不超过 5 MB，服务端会自动压缩）。
    </p>
  </div>
</template>
