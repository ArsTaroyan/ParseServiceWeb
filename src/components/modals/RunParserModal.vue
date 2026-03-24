<script setup lang="ts">
import { ref } from 'vue'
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

function handleStart() {
  emit('start', selectedFormat.value)
}

function handleClose() {
  selectedFormat.value = 'CSV'
  emit('close')
}

const formats: { value: ExportFormat; icon: string; desc: string }[] = [
  { value: 'CSV', icon: 'pi-file', desc: 'Таблица' },
  { value: 'JSON', icon: 'pi-code', desc: 'Код' },
  { value: 'XLSX', icon: 'pi-file-excel', desc: 'Excel' },
]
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
            v-for="f in formats"
            :key="f.value"
            class="radio-option"
          >
            <input
              type="radio"
              name="format"
              :value="f.value"
              v-model="selectedFormat"
            />
            <span class="radio-option__label">
              <i :class="['pi', f.icon, 'radio-option__icon']"></i>
              <span class="radio-option__text">{{ f.value }}</span>
              <span style="font-size: 11px; color: var(--text-tertiary);">{{ f.desc }}</span>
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
