<script setup lang="ts">
import { computed } from 'vue'
import type { ExportFormat } from '../../types'

const props = defineProps<{
  format: ExportFormat | string | null | undefined
}>()

const normalizedFormat = computed(() => {
  if (!props.format) return ''
  return String(props.format).trim().toUpperCase()
})

const toneByFormat: Record<string, string> = {
  JSON: 'bg-[#1f8bff] text-white',
  XLSX: 'bg-[#10b981] text-white',
  CSV: 'bg-[#10b981] text-white',
  XML: 'bg-[#0ea5a4] text-white',
}

const toneClass = computed(() => toneByFormat[normalizedFormat.value] ?? 'bg-[#334155] text-white')
</script>

<template>
  <span
    class="inline-flex min-w-[44px] items-center justify-center rounded-[5px] px-2.5 py-1 font-mono text-[10px] font-bold uppercase leading-none tracking-[0.06em] whitespace-nowrap"
    :class="toneClass"
  >
    {{ normalizedFormat }}
  </span>
</template>
