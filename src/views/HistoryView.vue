<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import StatusBadge from '../components/common/StatusBadge.vue'
import { useParsingText } from '../composables/useParsingText'
import { getUserHistoryPage } from '../api/services'
import type { HistoryEntry } from '../types'

const ITEMS_PER_PAGE = 5

const initialLoading = ref(true)
const tableLoading = ref(false)
const error = ref<string | null>(null)
const history = ref<HistoryEntry[]>([])
const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const selectedStatus = ref('all')
const statusOptions = [
  { value: 'all', label: 'Все статусы' },
  { value: 'success', label: 'Успешные' },
  { value: 'failed', label: 'С ошибкой' },
  { value: 'processing', label: 'В процессе' },
]
const { parsingText } = useParsingText()

const canPrev = computed(() => currentPage.value > 1)
const canNext = computed(() => currentPage.value < totalPages.value)
const shownFrom = computed(() => {
  if (!totalItems.value) return 0
  return (currentPage.value - 1) * ITEMS_PER_PAGE + 1
})
const shownTo = computed(() => {
  if (!totalItems.value) return 0
  return Math.min(currentPage.value * ITEMS_PER_PAGE, totalItems.value)
})

async function loadHistory(page = currentPage.value) {
  const isInitialLoad = initialLoading.value
  if (isInitialLoad) {
    initialLoading.value = true
  } else {
    tableLoading.value = true
  }
  error.value = null

  try {
    const response = await getUserHistoryPage(page, ITEMS_PER_PAGE, {
      status: selectedStatus.value === 'all' ? undefined : selectedStatus.value,
    })

    history.value = response.items
    currentPage.value = response.meta.page
    totalPages.value = Math.max(response.meta.totalPages, 1)
    totalItems.value = response.meta.total

    if (!response.items.length && response.meta.total > 0 && page > response.meta.totalPages) {
      await loadHistory(response.meta.totalPages)
      return
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить историю'
    if (isInitialLoad) {
      history.value = []
      totalItems.value = 0
      totalPages.value = 1
    }
  } finally {
    initialLoading.value = false
    tableLoading.value = false
  }
}

onMounted(() => {
  void loadHistory()
})

watch(selectedStatus, () => {
  void loadHistory(1)
})

function goToPage(page: number) {
  if (tableLoading.value) return
  const normalizedPage = Math.trunc(Number(page))
  if (!Number.isFinite(normalizedPage)) return
  if (normalizedPage < 1 || normalizedPage > totalPages.value || normalizedPage === currentPage.value) return
  void loadHistory(normalizedPage)
}

</script>

<template>
  <div class="history-page">
    <div class="page-header">
      <span class="page-header__label">// history</span>
      <h1 class="page-header__title">История</h1>
      <p class="page-header__desc">Все запуски парсеров и их результаты</p>
    </div>

    <div v-if="initialLoading" class="card">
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
          <Button
            icon="pi pi-refresh"
            label="Повторить"
            severity="secondary"
            outlined
            size="small"
            @click="loadHistory(currentPage)"
          />
        </div>
      </div>
    </div>

    <template v-else>
      <div class="card">
        <div class="card__header history-card__header">
          <h2 class="history-card__title">Глобальная история</h2>
          <div class="history-filter">
            <Select
              v-model="selectedStatus"
              :options="statusOptions"
              option-label="label"
              option-value="value"
              placeholder="Все статусы"
              :disabled="tableLoading"
              class="w-full"
            />
          </div>
        </div>

        <div v-if="error && history.length > 0" class="history-inline-error">
          <span>{{ error }}</span>
          <Button
            icon="pi pi-refresh"
            label="Обновить"
            severity="secondary"
            text
            size="small"
            :disabled="tableLoading"
            @click="loadHistory(currentPage)"
          />
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Парсер</th>
              <th>Статус</th>
              <th>Формат</th>
              <th>Дата</th>
            </tr>
          </thead>
          <tbody>
            <template v-if="tableLoading">
              <tr v-for="i in ITEMS_PER_PAGE" :key="`history-loading-${i}`">
                <td><div class="skeleton" style="width: 36px; height: 14px;"></div></td>
                <td><div class="skeleton" style="width: 120px; height: 14px;"></div></td>
                <td><div class="skeleton" style="width: 90px; height: 14px;"></div></td>
                <td><div class="skeleton" style="width: 56px; height: 14px;"></div></td>
                <td><div class="skeleton" style="width: 82px; height: 14px;"></div></td>
              </tr>
            </template>

            <tr v-else-if="history.length === 0">
              <td colspan="5" class="history-empty-row">
                Нет записей по выбранному фильтру
              </td>
            </tr>

            <tr v-else v-for="entry in history" :key="entry.id">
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
              <td data-label="Дата">
                <span style="font-size: 13px;">{{ entry.date }}</span>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="history-pagination">
          <div class="history-pagination__meta">
            Показано: {{ shownFrom }} - {{ shownTo }} из {{ totalItems }}
          </div>
          <div class="history-pagination__controls">
            <Button
              icon="pi pi-angle-left"
              severity="secondary"
              outlined
              size="small"
              :disabled="tableLoading || !canPrev"
              @click="goToPage(Number(currentPage) - 1)"
            />
            <span class="history-pagination__indicator">
              {{ currentPage }} / {{ totalPages }}
            </span>
            <Button
              icon="pi pi-angle-right"
              severity="secondary"
              outlined
              size="small"
              :disabled="tableLoading || !canNext"
              @click="goToPage(Number(currentPage) + 1)"
            />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.history-card__header {
  padding: 16px 24px;
  gap: 16px;
  flex-wrap: wrap;
  overflow: visible;
}

.history-card__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.history-filter {
  margin-left: auto;
  min-width: 180px;
  width: 100%;
  max-width: 220px;
}

.history-filter :deep(.custom-select__menu) {
  border-color: #2b3147;
}

.history-filter :deep(.custom-select__option--selected) {
  background: linear-gradient(90deg, rgba(52, 216, 122, 0.18), rgba(52, 216, 122, 0.06));
}

.history-filter :deep(.custom-select__check) {
  color: var(--accent);
}

.history-toolbar__select {
  width: 220px;
  max-width: 100%;
}

.history-inline-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  color: var(--status-failed);
  font-size: 13px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border);
}

.history-empty-row {
  text-align: center;
  color: var(--text-tertiary);
  padding: 18px !important;
}

.history-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-top: 1px solid var(--border);
}

.history-pagination__meta {
  font-size: 12px;
  color: var(--text-tertiary);
}

.history-pagination__controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.history-pagination__indicator {
  min-width: 52px;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.history-pagination__arrow {
  width: 34px;
  height: 34px;
  border: 1px solid var(--border-light);
  border-radius: 6px;
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.history-pagination__arrow:hover:not(:disabled) {
  color: var(--text-primary);
  border-color: #3a3f5a;
  background: rgba(255, 255, 255, 0.02);
}

.history-pagination__arrow:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 640px) {
  .history-card__header {
    padding: 14px 16px;
    align-items: stretch;
  }

  .history-filter {
    margin-left: 0;
    max-width: none;
  }

  .history-toolbar__select {
    width: 100%;
  }

  .history-pagination {
    flex-direction: column;
    align-items: stretch;
  }

  .history-pagination__meta {
    text-align: center;
  }

  .history-pagination__controls {
    justify-content: center;
  }
}
</style>
