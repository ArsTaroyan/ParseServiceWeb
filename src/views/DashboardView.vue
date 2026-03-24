<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import StatusBadge from '../components/common/StatusBadge.vue'
import ProgressBar from '../components/common/ProgressBar.vue'
import {
  activeJobMock,
  dashboardStatsMock,
  popularParsersMock,
  historyMock,
} from '../mock/data'
import type { ActiveJob, HistoryEntry } from '../types'

const loading = ref(true)
const activeJob = ref<ActiveJob | null>(null)
const stats = ref(dashboardStatsMock)
const popular = ref(popularParsersMock)
const recentOps = ref<HistoryEntry[]>([])
let progressInterval: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  setTimeout(() => {
    activeJob.value = { ...activeJobMock }
    recentOps.value = historyMock.slice(0, 5)
    loading.value = false

    // Simulate progress
    progressInterval = setInterval(() => {
      if (activeJob.value && activeJob.value.progress < 100) {
        activeJob.value.progress = Math.min(activeJob.value.progress + 1, 100)
        if (activeJob.value.progress >= 100) {
          activeJob.value = null
          clearInterval(progressInterval!)
        }
      }
    }, 800)
  }, 600)
})

onUnmounted(() => {
  if (progressInterval) clearInterval(progressInterval)
})

function stopParsing() {
  activeJob.value = null
  if (progressInterval) clearInterval(progressInterval)
}

const maxRuns = Math.max(...popularParsersMock.map((p) => p.runs))

const statCards = [
  { label: 'Всего запусков', icon: 'pi-bolt', color: 'blue', key: 'totalRuns' as const },
  { label: 'Успешные', icon: 'pi-check-circle', color: 'green', key: 'success' as const },
  { label: 'Ошибки', icon: 'pi-exclamation-triangle', color: 'red', key: 'failed' as const },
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

    <!-- Loading skeleton -->
    <div v-if="loading" class="stats-grid mb-24">
      <div v-for="i in 4" :key="i" class="stat-card">
        <div class="skeleton skeleton--title" style="width: 40%; height: 20px;"></div>
        <div class="skeleton skeleton--text" style="width: 60%; height: 32px; margin-top: 12px;"></div>
      </div>
    </div>

    <template v-else>
      <!-- Active Job -->
      <div v-if="activeJob" class="active-job mb-24">
        <div class="active-job__header">
          <div class="active-job__title">
            <StatusBadge status="PROCESSING" />
            <span class="active-job__name">{{ activeJob.parser }}</span>
            <span class="op-item__format">{{ activeJob.format }}</span>
          </div>
          <button class="btn btn--danger btn--sm" @click="stopParsing">
            <i class="pi pi-stop-circle"></i>
            Остановить
          </button>
        </div>
        <div class="active-job__progress">
          <ProgressBar :value="activeJob.progress" large />
          <div class="progress-info">
            <span class="progress-info__label">Прогресс парсинга</span>
            <span class="progress-info__value">{{ activeJob.progress }}%</span>
          </div>
        </div>
      </div>

      <!-- Stats -->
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

      <!-- Bottom grid -->
      <div class="grid-2">
        <!-- Popular Parsers -->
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
            </div>
          </div>
        </div>

        <!-- Recent Operations -->
        <div class="card">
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
              class="op-item"
            >
              <StatusBadge :status="op.status" />
              <span class="op-item__name">{{ op.parser }}</span>
              <span class="op-item__format">{{ op.format }}</span>
              <span class="op-item__date">{{ op.date }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
