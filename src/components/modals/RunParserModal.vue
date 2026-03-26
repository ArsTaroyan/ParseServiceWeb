<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Parser, ExportFormat } from '../../types'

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
  <div class="modal-overlay" :class="{ 'modal-overlay--open': open }">
    <div class="modal-overlay__bg" @click="handleClose"></div>
    <div v-if="parser" class="modal-panel">
      <button class="modal-panel__close" @click="handleClose">
        <i class="pi pi-times"></i>
      </button>

      <div class="modal-panel__eyebrow">Запуск парсера</div>
      <h2 class="modal-panel__title">{{ parser.name }}</h2>

      <div class="form-group">
        <label class="form-label">Формат результата</label>
        <div class="radio-group">
          <label
            v-for="value in availableFormats"
            :key="value"
            class="radio-option"
          >
            <input
              type="radio"
              name="format"
              :value="value"
              v-model="selectedFormat"
            />
            <span class="radio-option__label">
              <i :class="['pi', formatMeta[value].icon, 'radio-option__icon']"></i>
              <span class="radio-option__text">{{ value }}</span>
              <span class="radio-option__desc">{{ formatMeta[value].desc }}</span>
            </span>
          </label>
        </div>
      </div>

      <button class="btn btn--primary btn--full" @click="handleStart" style="margin-top: 8px;">
        <i class="pi pi-play"></i>
        Начать парсинг
      </button>
    </div>
  </div>
</template>
