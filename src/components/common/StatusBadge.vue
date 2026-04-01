<script setup lang="ts">
import Tag from 'primevue/tag'
import type { ParserStatus } from '../../types'

const props = defineProps<{
  status: ParserStatus
  text?: string | number
}>()

const statusLabels: Record<ParserStatus, string> = {
  SUCCESS: 'Успешно',
  FAILED: 'Ошибка',
  PROCESSING: 'Парсинг...',
  STOPPED: 'Остановлен',
  CANCELLED: 'Отменен',
}

const severityMap: Record<
  ParserStatus,
  'success' | 'danger' | 'warn' | 'secondary'
> = {
  SUCCESS: 'success',
  FAILED: 'danger',
  PROCESSING: 'warn',
  STOPPED: 'secondary',
  CANCELLED: 'secondary',
}
</script>

<template>
  <Tag
    :severity="severityMap[props.status]"
    :value="props.text !== undefined ? String(props.text) : statusLabels[props.status]"
    class="!text-[10px] !font-semibold !uppercase !tracking-[0.08em] !px-2 !py-1"
  />
</template>
