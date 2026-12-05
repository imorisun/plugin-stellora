<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { VAlert, VButton, VLoading, VModal, VSpace, VTag } from '@halo-dev/components'
import { fileUrl, stelloraApi } from '@/api/client'
import type { Moment } from '@/api/types'
import { useAction } from '@/composables/useAction'
import { errorMessage, formatDateTime, moodOf } from '@/utils/format'
import StSyncHint from '@/components/StSyncHint.vue'

const props = defineProps<{ momentId: string }>()

const emit = defineEmits<{
  close: []
  edit: [moment: Moment]
  remove: [moment: Moment]
}>()

const moment = ref<Moment | null>(null)
const loading = ref(true)
const error = ref('')
const appendBody = ref('')
const { submitting, run } = useAction()

async function load() {
  loading.value = true
  error.value = ''
  try {
    moment.value = (await stelloraApi.moments.get(props.momentId)).moment
  } catch (requestError) {
    error.value = errorMessage(requestError)
  } finally {
    loading.value = false
  }
}

async function submitAppend() {
  const body = appendBody.value.trim()
  if (!body) return
  const success = await run(() => stelloraApi.moments.append(props.momentId, body))
  if (success) {
    appendBody.value = ''
    emit('close')
  }
}

onMounted(load)
</script>

<template>
  <VModal title="瞬间详情" :width="680" @close="emit('close')">
    <VLoading v-if="loading" />
    <VAlert v-else-if="error" type="error" title="加载失败" :description="error" />
    <template v-else-if="moment">
      <p class="whitespace-pre-wrap text-sm leading-7 text-gray-900">{{ moment.body }}</p>

      <div v-if="moment.images?.length" class="mt-4 grid grid-cols-3 gap-2">
        <a
          v-for="image in moment.images"
          :key="image.blobId"
          :href="fileUrl(image.blobId)"
          target="_blank"
          class="block aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-100"
        >
          <img
            :src="fileUrl(image.blobId)"
            alt=""
            class="h-full w-full object-cover"
            loading="lazy"
          />
        </a>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <span v-if="moment.tags?.length" class="flex flex-wrap gap-1.5">
          <VTag v-for="tag in moment.tags" :key="tag">{{ tag }}</VTag>
        </span>
        <span v-if="moodOf(moment.mood)" class="flex items-center gap-1">
          <span
            class="h-2 w-2 rounded-full"
            :style="{ backgroundColor: moodOf(moment.mood)?.color }"
          />
          {{ moodOf(moment.mood)?.label }}
        </span>
        <span>{{ moment.happened_at ? formatDateTime(moment.happened_at) : '未指定时间' }}</span>
      </div>

      <div v-if="moment.appends?.length" class="mt-5 border-t border-gray-100 pt-4">
        <h4 class="mb-3 text-sm font-medium text-gray-900">追记</h4>
        <ul class="space-y-3">
          <li v-for="append in moment.appends" :key="append.id" class="text-sm">
            <div class="mb-0.5 text-xs text-gray-500">{{ formatDateTime(append.created_at) }}</div>
            <p class="whitespace-pre-wrap leading-6 text-gray-800">{{ append.body }}</p>
          </li>
        </ul>
      </div>

      <div class="mt-5 border-t border-gray-100 pt-4">
        <StSyncHint>追记会进入同步队列，App 同步后生效。</StSyncHint>
        <FormKit v-model="appendBody" type="textarea" rows="3" placeholder="追加一条追记" />
        <div class="flex justify-end">
          <VButton
            size="sm"
            type="secondary"
            :loading="submitting"
            :disabled="!appendBody.trim()"
            @click="submitAppend"
          >
            追加追记
          </VButton>
        </div>
      </div>
    </template>
    <template #footer>
      <VSpace>
        <VButton v-if="moment" type="danger" @click="moment && emit('remove', moment)"
          >删除</VButton
        >
        <VButton v-if="moment" type="secondary" @click="moment && emit('edit', moment)"
          >编辑</VButton
        >
        <VButton @click="emit('close')">关闭</VButton>
      </VSpace>
    </template>
  </VModal>
</template>
