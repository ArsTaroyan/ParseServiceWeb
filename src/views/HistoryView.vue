<script setup lang="ts">
import { ref, onMounted } from 'vue'
import StatusBadge from '../components/common/StatusBadge.vue'
import ProgressBar from '../components/common/ProgressBar.vue'
import EmptyState from '../components/common/EmptyState.vue'
import { historyMock } from '../mock/data'
import type { HistoryEntry } from '../types'

const loading = ref(true)
const history = ref<HistoryEntry[]>([])

onMounted(() => {
  setTimeout(() => {
    history.value = [...historyMock]
    loading.value = false
  }, 500)
})

function downloadFile(entry: HistoryEntry) {
  alert(`Скачивание файла: ${entry.parser.toLowerCase()}_data.${entry.format.toLowerCase()}`)
}

function repeatParsing(entry: HistoryEntry) {
  alert(`Повторный запуск: ${entry.parser}`)
}

function stopParsing(entry: HistoryEntry) {
  const idx = history.value.findIndex((h) => h.id === entry.id)
  if (idx !== -1) {
    history.value[idx] = { ...history.value[idx], status: 'STOPPED', progress: undefined }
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

    <!-- Loading -->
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
                <StatusBadge :status="entry.status" />
                <div v-if="entry.status === 'PROCESSING' && entry.progress" style="margin-top: 6px; max-width: 120px;">
                  <ProgressBar :value="entry.progress" />
                  <span class="font-mono text-accent" style="font-size: 11px;">{{ entry.progress }}%</span>
                </div>
                <div v-if="entry.status === 'FAILED' && entry.error" style="margin-top: 4px;">
                  <span style="font-size: 11px; color: var(--status-failed);">{{ entry.error }}</span>
                </div>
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
                    v-if="entry.status === 'SUCCESS'"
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
