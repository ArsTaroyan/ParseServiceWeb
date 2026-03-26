<script setup lang="ts">
import { onMounted, ref } from 'vue'
import StatusBadge from '../components/common/StatusBadge.vue'
import EmptyState from '../components/common/EmptyState.vue'
import { useParsingText } from '../composables/useParsingText'
import { downloadRunFile, getUserHistory, repeatRun, stopRun } from '../api/user'
import type { HistoryEntry } from '../types'

const loading = ref(true)
const error = ref<string | null>(null)
const history = ref<HistoryEntry[]>([])
const { parsingText } = useParsingText()

async function loadHistory() {
  loading.value = true
  error.value = null

  try {
    history.value = await getUserHistory()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить историю'
    history.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadHistory()
})

async function downloadFile(entry: HistoryEntry) {
  try {
    await downloadRunFile(entry.id)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось скачать файл'
  }
}

async function repeatParsing(entry: HistoryEntry) {
  try {
    await repeatRun(entry.id)
    await loadHistory()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось повторить запуск'
  }
}

async function stopParsing(entry: HistoryEntry) {
  try {
    await stopRun(entry.id)
    await loadHistory()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось остановить запуск'
  }
}
</script>

<template>
  <div class="history-page">
    <div class="page-header">
      <span class="page-header__label">// history</span>
      <h1 class="page-header__title">История</h1>
      <p class="page-header__desc">Все запуски парсеров и их результаты</p>
    </div>

    <div v-if="loading" class="card">
      <div class="card__body">
        <div v-for="i in 4" :key="i" style="display: flex; gap: 16px; margin-bottom: 16px;">
          <div class="skeleton" style="width: 60px; height: 16px;"></div>
          <div class="skeleton" style="width: 120px; height: 16px;"></div>
          <div class="skeleton" style="width: 80px; height: 16px;"></div>
          <div class="skeleton" style="flex:1; height: 16px;"></div>
        </div>
      </div>
    </div>

    <div v-else-if="error" class="card">
      <div class="card__body" style="display: grid; gap: 12px;">
        <div style="color: var(--status-failed);">{{ error }}</div>
        <div>
          <button class="btn btn--outline btn--sm" @click="loadHistory">
            <i class="pi pi-refresh"></i>
            Повторить
          </button>
        </div>
      </div>
    </div>

    <template v-else>
      <EmptyState
        v-if="history.length === 0"
        icon="pi-history"
        text="История пуста"
        sub="Запустите парсер, чтобы увидеть результаты"
      />

      <div v-else class="card">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Парсер</th>
              <th>Статус</th>
              <th>Формат</th>
              <th>Записей</th>
              <th>Дата</th>
              <th style="text-align: right;">Действия</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in history" :key="entry.id">
              <td data-label="ID">
                <span class="font-mono" style="font-size: 12px; color: var(--text-tertiary);">#{{ entry.id }}</span>
              </td>
              <td data-label="Парсер">{{ entry.parser }}</td>
              <td data-label="Статус">
                <StatusBadge
                  :status="entry.status"
                  :text="entry.status === 'PROCESSING' ? parsingText : undefined"
                />
              </td>
              <td data-label="Формат">
                <span class="op-item__format">{{ entry.format }}</span>
              </td>
              <td data-label="Записей">
                <span v-if="entry.count !== undefined" class="font-mono" style="font-size: 13px;">{{ entry.count }}</span>
                <span v-else class="text-tertiary">—</span>
              </td>
              <td data-label="Дата">
                <span style="font-size: 13px;">{{ entry.date }}</span>
              </td>
              <td data-label="Действия">
                <div class="data-table__actions">
                  <button
                    v-if="entry.canDownload"
                    class="btn btn--ghost btn--xs"
                    title="Скачать"
                    @click="downloadFile(entry)"
                  >
                    <i class="pi pi-download"></i>
                  </button>
                  <button
                    v-if="entry.status === 'PROCESSING'"
                    class="btn btn--ghost btn--xs"
                    title="Остановить"
                    style="color: var(--status-failed);"
                    @click="stopParsing(entry)"
                  >
                    <i class="pi pi-stop-circle"></i>
                  </button>
                  <button
                    v-if="entry.status !== 'PROCESSING'"
                    class="btn btn--ghost btn--xs"
                    title="Повторить"
                    @click="repeatParsing(entry)"
                  >
                    <i class="pi pi-replay"></i>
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
