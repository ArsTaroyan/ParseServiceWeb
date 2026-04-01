<script setup lang="ts">
import Tag from 'primevue/tag'
import type { ParserStatus } from '../../types'

const props = defineProps<{
  status: ParserStatus
  text?: string | number
}>()

const statusLabels: Record<ParserStatus, string> = {
  SUCCESS: 'УСПЕШНО',
  FAILED: 'ОШИБКА',
  PROCESSING: 'ПАРСИНГ...',
  STOPPED: 'ОСТАНОВЛЕН',
  CANCELLED: 'ОТМЕНЕН',
}

const toneMap: Record<ParserStatus, string> = {
  SUCCESS: 'bg-[rgba(0,212,139,0.14)] text-[#00e6a0]',
  FAILED: 'bg-[rgba(240,68,56,0.16)] text-[#ff4d57]',
  PROCESSING: 'bg-[rgba(245,158,11,0.14)] text-[#f59e0b]',
  STOPPED: 'bg-[rgba(107,114,128,0.16)] text-[#9ca3af]',
  CANCELLED: 'bg-[rgba(107,114,128,0.16)] text-[#9ca3af]',
}

const dotToneMap: Record<ParserStatus, string> = {
  SUCCESS: 'bg-[#34d87a]',
  FAILED: 'bg-[#f04438]',
  PROCESSING: 'bg-[#f59e0b]',
  STOPPED: 'bg-[#6b7280]',
  CANCELLED: 'bg-[#6b7280]',
}
</script>

<template>
  <Tag
    unstyled
    class="inline-flex w-fit items-center gap-1.5 rounded-[6px] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap leading-none"
    :class="[
      toneMap[props.status],
      props.status === 'PROCESSING' ? 'min-w-[13ch] justify-center' : '',
    ]"
  >
    <span class="h-1.5 w-1.5 rounded-full" :class="dotToneMap[props.status]"></span>
    <span :class="props.status === 'PROCESSING' ? 'inline-block w-[10ch] text-left' : ''">
      {{ props.text !== undefined ? props.text : statusLabels[props.status] }}
    </span>
  </Tag>
</template>
