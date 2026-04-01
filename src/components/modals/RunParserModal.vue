<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import type { ExportFormat, Parser } from '../../types'

const props = defineProps<{
  parser: Parser | null
  open: boolean
}>()

const emit = defineEmits<{
  close: []
  start: [format: ExportFormat]
}>()

const selectedFormat = ref<ExportFormat>('CSV')

const formatMeta: Record<ExportFormat, { icon: string; desc: string }> = {
  CSV: { icon: 'pi-file', desc: 'Таблица' },
  JSON: { icon: 'pi-code', desc: 'Код' },
  XLSX: { icon: 'pi-file-excel', desc: 'Excel' },
  XML: { icon: 'pi-sitemap', desc: 'XML' },
}

const availableFormats = computed<ExportFormat[]>(() => {
  if (props.parser?.supportedFormats?.length) {
    return props.parser.supportedFormats
  }

  return ['CSV', 'JSON', 'XLSX']
})

watch(
  () => props.parser,
  (parser) => {
    if (parser?.supportedFormats?.length) {
      selectedFormat.value = parser.supportedFormats[0]
    } else {
      selectedFormat.value = 'CSV'
    }
  },
  { immediate: true },
)

watch(
  () => props.open,
  (open) => {
    if (!open && props.parser?.supportedFormats?.length) {
      selectedFormat.value = props.parser.supportedFormats[0]
    }
  },
)

function handleStart() {
  if (!availableFormats.value.includes(selectedFormat.value)) {
    selectedFormat.value = availableFormats.value[0]
  }
  emit('start', selectedFormat.value)
}

function handleClose() {
  selectedFormat.value = availableFormats.value[0]
  emit('close')
}
</script>

<template>
  <Dialog
    :visible="open"
    unstyled
    modal
    :closable="false"
    :draggable="false"
    :dismissable-mask="true"
    :pt="{
      root: { class: '!border !border-[#22222e] !bg-[#141419] !text-[#eaeaf0] !rounded-xl !shadow-2xl !w-[min(430px,calc(100vw-24px))]' },
      header: { class: '!bg-transparent !px-6 !pt-6 !pb-2 !border-b-0' },
      content: { class: '!bg-transparent !px-6 !pb-6 !pt-1' },
      mask: { class: '!bg-black/65 !backdrop-blur-[2px]' },
    }"
    @hide="handleClose"
  >
    <template #header>
      <div class="flex w-full items-start justify-between gap-2">
        <div>
          <div class="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6ee7a0]">Запуск парсера</div>
          <h2 class="mt-1 text-lg font-bold leading-tight text-[#eaeaf0]">{{ parser?.name }}</h2>
        </div>
        <Button
          unstyled
          class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#2a2a38] text-[#9a9ab0] transition hover:bg-[#18181f] hover:text-[#eaeaf0]"
          @click="handleClose"
        >
          <i class="pi pi-times text-sm"></i>
        </Button>
      </div>
    </template>

    <div class="space-y-4">
      <label class="block text-sm font-medium text-[#b6b6c8]">Формат результата</label>

      <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button
          unstyled
          v-for="value in availableFormats"
          :key="value"
          class="flex h-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md border px-3 py-3 text-center transition"
          :class="
            selectedFormat === value
              ? 'border-[#34d87a] bg-[rgba(52,216,122,0.12)]'
              : 'border-[#22222e] bg-[#18181f] hover:border-[#2a2a38] hover:bg-[#1a1a22]'
          "
          @click="selectedFormat = value"
        >
          <i
            :class="[
              'pi',
              formatMeta[value].icon,
              'text-base',
              selectedFormat === value ? 'text-[#34d87a]' : 'text-[#5f5f78]',
            ]"
          ></i>
          <span class="font-mono text-xs font-semibold text-[#aeaec2]">{{ value }}</span>
          <span class="text-[11px] text-[#7a7a92]">{{ formatMeta[value].desc }}</span>
        </Button>
      </div>

      <Button
        unstyled
        class="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#34d87a] px-5 py-[10px] text-sm font-semibold text-[#0a0a0f] transition hover:bg-[#2ab865]"
        @click="handleStart"
      >
        <i class="pi pi-play"></i>
        Начать парсинг
      </Button>
    </div>
  </Dialog>
</template>
