<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  VButton,
  VCard,
  VEmpty,
  VEntity,
  VEntityContainer,
  VEntityField,
  VLoading,
  VModal,
  VSpace,
} from '@halo-dev/components'
import { stelloraApi } from '@/api/client'
import type { Habit, HabitLog } from '@/api/types'
import { useAction } from '@/composables/useAction'
import { errorMessage } from '@/utils/format'
import StSyncHint from '@/components/StSyncHint.vue'

const props = defineProps<{ habit: Habit }>()
const emit = defineEmits<{ close: [] }>()

const { submitting, run } = useAction()
const logs = ref<HabitLog[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    logs.value =
      (await stelloraApi.habits.logs(props.habit.id ?? '', { page_size: 100 })).items ?? []
  } catch (requestError) {
    error.value = errorMessage(requestError)
  } finally {
    loading.value = false
  }
}

async function revoke(log: HabitLog) {
  if (!log.date) return
  await run(
    () => stelloraApi.habits.removeLog(props.habit.id as string, log.date as string),
    '已撤销该日打卡',
  )
  await load()
}

onMounted(load)
</script>

<template>
  <VModal :title="`「${props.habit.name}」打卡记录`" :width="640" @close="emit('close')">
    <StSyncHint>
      显示最近 100 条打卡记录。撤销某天的打卡会进入同步队列，App 同步后生效。
    </StSyncHint>
    <VCard :body-class="['!p-0']">
      <VLoading v-if="loading" />
      <VEmpty v-else-if="error" title="加载失败" :message="error" />
      <VEmpty v-else-if="logs.length === 0" title="暂无打卡记录" message="App 同步后会显示在这里" />
      <VEntityContainer v-else>
        <VEntity v-for="log in logs" :key="log.id ?? log.date ?? ''">
          <template #start>
            <VEntityField :title="log.date ?? '—'" />
          </template>
          <template #end>
            <VSpace>
              <span class="text-sm text-gray-700"
                >{{ log.value }} {{ props.habit.unit || '次' }}</span
              >
              <VButton size="xs" type="danger" :loading="submitting" @click="revoke(log)"
                >撤销</VButton
              >
            </VSpace>
          </template>
        </VEntity>
      </VEntityContainer>
    </VCard>
    <template #footer>
      <VButton @click="emit('close')">关闭</VButton>
    </template>
  </VModal>
</template>
