<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import StatusBadge from '../components/common/StatusBadge.vue'
import { useParsingText } from '../composables/useParsingText'
import { getDashboardData, stopRun } from '../api/services'
import type { ActiveJob, DashboardStats, HistoryEntry, PopularParser } from '../types'

const loading = ref(true)
const error = ref<string | null>(null)
const activeJob = ref<ActiveJob | null>(null)
const stats = ref<DashboardStats>({
  totalRuns: 0,
  success: 0,
  failed: 0,
  pending: 0,
  processing: 0,
  filesDownloaded: 0,
})
const popular = ref<PopularParser[]>([])
const recentOps = ref<HistoryEntry[]>([])
const { parsingText } = useParsingText()
let refreshTimer: ReturnType<typeof setInterval> | null = null

async function loadDashboard() {
  try {
    const data = await getDashboardData()
    activeJob.value = data.activeJob
    stats.value = data.stats
    popular.value = data.popular
    recentOps.value = data.recentOps
    error.value = null
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Не удалось загрузить дашборд'
    error.value = message
    activeJob.value = null
    stats.value = {
      totalRuns: 0,
      success: 0,
      failed: 0,
      pending: 0,
      processing: 0,
      filesDownloaded: 0,
    }
    popular.value = []
    recentOps.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadDashboard()

  refreshTimer = setInterval(() => {
    void loadDashboard()
  }, 3000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})

async function stopParsing() {
  if (!activeJob.value) return
  try {
    await stopRun(activeJob.value.id)
    await loadDashboard()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось остановить запуск'
  }
}

const maxRuns = computed(() => {
  if (!popular.value.length) return 1
  return Math.max(...popular.value.map((p) => p.runs), 1)
})

const statCards = [
  { label: 'Всего запусков', icon: 'pi-bolt', color: 'blue', key: 'totalRuns' as const },
  { label: 'Успешные', icon: 'pi-check-circle', color: 'green', key: 'success' as const },
  { label: 'Ошибки', icon: 'pi-exclamation-triangle', color: 'red', key: 'failed' as const },
  { label: 'В очереди', icon: 'pi-clock', color: 'yellow', key: 'pending' as const },
  { label: 'В процессе', icon: 'pi-spin pi-spinner', color: 'blue', key: 'processing' as const },
  { label: 'Скачано файлов', icon: 'pi-download', color: 'yellow', key: 'filesDownloaded' as const },
]
</script>

<template>
  <div class="dashboard">
    <div class="page-header">
      <span class="page-header__label">// dashboard</span>
      <h1 class="page-header__title">Панель управления</h1>
      <p class="page-header__desc">Обзор активности и статистика парсинга</p>
    </div>

    <div v-if="loading" class="stats-grid mb-24">
      <div v-for="i in statCards.length" :key="i" class="stat-card">
        <div class="skeleton skeleton--title" style="width: 40%; height: 20px;"></div>
        <div class="skeleton skeleton--text" style="width: 60%; height: 32px; margin-top: 12px;"></div>
      </div>
    </div>

    <div v-else-if="error" class="card">
      <div class="card__body" style="display: grid; gap: 12px;">
        <div style="color: var(--status-failed);">{{ error }}</div>
        <div>
          <button class="btn btn--outline btn--sm" @click="loadDashboard">
            <i class="pi pi-refresh"></i>
            Повторить
          </button>
        </div>
      </div>
    </div>

    <template v-else>
      <div v-if="activeJob" class="active-job mb-24">
        <div class="active-job__header">
          <div class="active-job__title">
            <span class="active-job__name">{{ activeJob.parser }}</span>
            <StatusBadge status="PROCESSING" :text="parsingText" />
            <span class="op-item__format">{{ activeJob.format }}</span>
          </div>
          <button class="btn btn--danger btn--sm" @click="stopParsing">
            <i class="pi pi-stop-circle"></i>
            Остановить
          </button>
        </div>
      </div>

      <div class="stats-grid mb-24">
        <div
          v-for="s in statCards"
          :key="s.key"
          class="stat-card"
        >
          <div :class="['stat-card__icon', `stat-card__icon--${s.color}`]">
            <i :class="['pi', s.icon]"></i>
          </div>
          <div class="stat-card__value">{{ stats[s.key] }}</div>
          <div class="stat-card__label">{{ s.label }}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card__header">
            <div>
              <div class="card__title">Популярные парсеры</div>
              <div class="card__subtitle">По количеству запусков</div>
            </div>
          </div>
          <div class="card__body">
            <div
              v-for="p in popular"
              :key="p.name"
              class="popular-bar"
            >
              <span class="popular-bar__name">{{ p.name }}</span>
              <div class="popular-bar__track">
                <div
                  class="popular-bar__fill"
                  :style="{ width: (p.runs / maxRuns * 100) + '%' }"
                ></div>
              </div>
              <span class="popular-bar__count">{{ p.runs }}</span>
              <span class="font-mono text-tertiary" style="font-size: 11px; min-width: 132px; text-align: right;">
                Усп: {{ p.success ?? 0 }} | Ош: {{ p.failed ?? 0 }}
              </span>
            </div>
          </div>
        </div>

        <div class="card card--recent-ops">
          <div class="card__header">
            <div>
              <div class="card__title">Последние операции</div>
              <div class="card__subtitle">Недавние запуски парсеров</div>
            </div>
            <router-link to="/history" class="btn btn--ghost btn--xs">
              Все <i class="pi pi-arrow-right" style="font-size: 10px;"></i>
            </router-link>
          </div>
          <div class="card__body card__body--compact">
            <div
              v-for="op in recentOps"
              :key="op.id"
              class="op-item op-item--dashboard"
            >
              <div class="op-item__lead">
                <span class="op-item__name">{{ op.parser }}</span>
                <StatusBadge
                  :status="op.status"
                  :text="op.status === 'PROCESSING' ? parsingText : undefined"
                />
              </div>
              <span class="op-item__format">{{ op.format }}</span>
              <span class="op-item__date">{{ op.date }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
