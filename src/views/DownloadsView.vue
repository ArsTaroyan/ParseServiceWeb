<script setup lang="ts">
import { onMounted, ref } from 'vue'
import EmptyState from '../components/common/EmptyState.vue'
import { downloadRunFile, getDownloadsForCurrentUser } from '../api/user'
import type { DownloadFile } from '../types'

const loading = ref(true)
const files = ref<DownloadFile[]>([])
const error = ref<string | null>(null)

async function loadFiles() {
  loading.value = true
  error.value = null

  try {
    files.value = await getDownloadsForCurrentUser()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить файлы'
    files.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadFiles()
})

async function downloadFile(file: DownloadFile) {
  try {
    await downloadRunFile(file.historyId)
  } catch (err) {
    error.value = err instanceof Error ? err.message : `Не удалось скачать ${file.name}`
  }
}

function deleteFile(file: DownloadFile) {
  files.value = files.value.filter((f) => f.id !== file.id)
}

function getFormatIcon(type: string): string {
  switch (type) {
    case 'CSV':
      return 'pi-file'
    case 'JSON':
      return 'pi-code'
    case 'XLSX':
      return 'pi-file-excel'
    case 'XML':
      return 'pi-sitemap'
    default:
      return 'pi-file'
  }
}
</script>

<template>
  <div class="downloads-page">
    <div class="page-header">
      <span class="page-header__label">// downloads</span>
      <h1 class="page-header__title">Загрузки</h1>
      <p class="page-header__desc">Скачанные файлы результатов парсинга</p>
    </div>

    <div v-if="loading" class="card">
      <div class="card__body">
        <div v-for="i in 3" :key="i" style="display: flex; gap: 16px; margin-bottom: 16px;">
          <div class="skeleton" style="width: 180px; height: 16px;"></div>
          <div class="skeleton" style="width: 60px; height: 16px;"></div>
          <div class="skeleton" style="width: 100px; height: 16px;"></div>
          <div class="skeleton" style="flex:1; height: 16px;"></div>
        </div>
      </div>
    </div>

    <div v-else-if="error" class="card">
      <div class="card__body" style="display: grid; gap: 12px;">
        <div style="color: var(--status-failed);">{{ error }}</div>
        <div>
          <button class="btn btn--outline btn--sm" @click="loadFiles">
            <i class="pi pi-refresh"></i>
            Повторить
          </button>
        </div>
      </div>
    </div>

    <template v-else>
      <EmptyState
        v-if="files.length === 0"
        icon="pi-download"
        text="Нет скачанных файлов"
        sub="Запустите парсер и скачайте результат"
      />

      <div v-else class="card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Файл</th>
              <th>Формат</th>
              <th>Парсер</th>
              <th>Дата</th>
              <th>Размер</th>
              <th style="text-align: right;">Действия</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="file in files" :key="file.id">
              <td data-label="Файл">
                <div class="flex items-center gap-8">
                  <i :class="['pi', getFormatIcon(file.type)]" style="font-size: 16px; color: var(--accent);"></i>
                  <span style="font-family: var(--font-mono); font-size: 13px;">{{ file.name }}</span>
                </div>
              </td>
              <td data-label="Формат">
                <span class="op-item__format">{{ file.type }}</span>
              </td>
              <td data-label="Парсер">{{ file.parser }}</td>
              <td data-label="Дата">
                <span style="font-size: 13px;">{{ file.date }}</span>
              </td>
              <td data-label="Размер">
                <span class="font-mono" style="font-size: 13px;">{{ file.size }}</span>
              </td>
              <td data-label="Действия">
                <div class="data-table__actions">
                  <button
                    class="btn btn--primary btn--xs"
                    @click="downloadFile(file)"
                  >
                    <i class="pi pi-download"></i>
                    Скачать
                  </button>
                  <button
                    class="btn btn--ghost btn--xs"
                    title="Убрать из списка"
                    style="color: var(--status-failed);"
                    @click="deleteFile(file)"
                  >
                    <i class="pi pi-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>
