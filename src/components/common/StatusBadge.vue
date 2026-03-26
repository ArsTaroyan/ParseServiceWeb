<script setup lang="ts">
import type { ParserStatus } from '../../types'

defineProps<{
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
</script>

<template>
  <span
    class="status-badge"
    :class="`status-badge--${status.toLowerCase()}`"
  >
    <span class="status-badge__dot"></span>
    <span class="status-badge__text">{{ text !== undefined ? text : statusLabels[status] }}</span>
  </span>
</template>
