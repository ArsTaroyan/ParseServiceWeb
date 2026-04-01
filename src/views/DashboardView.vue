<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Button from 'primevue/button'
import Skeleton from 'primevue/skeleton'
import FormatBadge from '../components/common/FormatBadge.vue'
import StatusBadge from '../components/common/StatusBadge.vue'
import { useParsingText } from '../composables/useParsingText'
import { getDashboardData } from '../api/services'
import type { ActiveJob, DashboardStats, HistoryEntry, PopularParser } from '../types'

const router = useRouter()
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
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить дашборд'
    activeJob.value = null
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

function goToHistory() {
  void router.push('/history')
}

const maxRuns = computed(() => {
  if (!popular.value.length) return 1
  return Math.max(...popular.value.map((p) => p.runs), 1)
})

const statCards = [
  { label: 'Всего запусков', icon: 'pi-bolt', key: 'totalRuns' as const, iconTone: 'text-[#3b82f6] bg-[rgba(59,130,246,0.1)]' },
  { label: 'Успешные', icon: 'pi-check-circle', key: 'success' as const, iconTone: 'text-[#34d87a] bg-[rgba(52,216,122,0.1)]' },
  { label: 'Ошибки', icon: 'pi-exclamation-triangle', key: 'failed' as const, iconTone: 'text-[#f04438] bg-[rgba(240,68,56,0.1)]' },
  { label: 'В очереди', icon: 'pi-clock', key: 'pending' as const, iconTone: 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)]' },
  { label: 'В процессе', icon: 'pi-spin pi-spinner', key: 'processing' as const, iconTone: 'text-[#3b82f6] bg-[rgba(59,130,246,0.1)]' },
  { label: 'Скачано файлов', icon: 'pi-download', key: 'filesDownloaded' as const, iconTone: 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)]' },
]
</script>

<template>
  <div class="space-y-6">
    <div>
      <span class="mb-2 inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-[#6ee7a0]">// dashboard</span>
      <h1 class="text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#eaeaf0]">Панель управления</h1>
      <p class="mt-1 text-sm text-[#9a9ab0]">Обзор активности и статистика парсинга</p>
    </div>

    <div v-if="loading" class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <div
        v-for="i in statCards.length"
        :key="i"
        class="rounded-xl border border-[#22222e] bg-[#141419] p-4"
      >
        <Skeleton height="1.1rem" width="42%" class="mb-3" />
        <Skeleton height="1.8rem" width="64%" />
      </div>
    </div>

    <div
      v-else-if="error"
      class="rounded-xl border border-[#22222e] bg-[#141419] p-5"
    >
      <div class="grid gap-3">
        <p class="text-sm text-[#f04438]">{{ error }}</p>
        <div>
          <Button
            unstyled
            class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#2a2a38] px-[14px] py-[7px] text-[13px] font-semibold text-[#eaeaf0] transition hover:bg-[#18181f]"
            @click="loadDashboard"
          >
            <i class="pi pi-refresh"></i>
            Повторить
          </Button>
        </div>
      </div>
    </div>

    <template v-else>
      <div
        v-if="activeJob"
        class="rounded-xl border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.08)] px-5 py-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-sm font-semibold text-[#eaeaf0]">{{ activeJob.parser }}</span>
            <StatusBadge status="PROCESSING" :text="parsingText" />
            <FormatBadge :format="activeJob.format" />
          </div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <div
          v-for="s in statCards"
          :key="s.key"
          class="rounded-xl border border-[#22222e] bg-[#141419] px-3 py-4"
        >
          <div class="mb-2 inline-flex h-[34px] w-[34px] items-center justify-center rounded-md text-[15px]" :class="s.iconTone">
            <i class="pi" :class="s.icon"></i>
          </div>
          <div class="mb-1 text-[22px] font-extrabold leading-none tracking-[-0.02em] text-[#eaeaf0]">{{ stats[s.key] }}</div>
          <div class="text-xs leading-tight text-[#9a9ab0]">{{ s.label }}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section class="rounded-xl border border-[#22222e] bg-[#141419]">
          <header class="border-b border-[#22222e] px-5 py-4">
            <h2 class="text-sm font-bold tracking-[-0.01em] text-[#eaeaf0]">Популярные парсеры</h2>
            <p class="mt-0.5 text-xs text-[#5f5f78]">По количеству запусков</p>
          </header>

          <div class="space-y-3 p-5">
            <div
              v-for="p in popular"
              :key="p.name"
              class="grid grid-cols-[minmax(0,140px)_1fr_auto_auto] items-center gap-3"
            >
              <span class="truncate text-sm font-medium text-[#eaeaf0]">{{ p.name }}</span>

              <div class="h-2 overflow-hidden rounded-full bg-[#18181f]">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-[#34d87a] to-[#2ab865]"
                  :style="{ width: `${(p.runs / maxRuns) * 100}%` }"
                ></div>
              </div>

              <span class="font-mono text-xs font-semibold text-[#9a9ab0]">{{ p.runs }}</span>
              <span class="min-w-[132px] text-right font-mono text-[11px] text-[#5f5f78]">
                Усп: {{ p.success ?? 0 }} | Ош: {{ p.failed ?? 0 }}
              </span>
            </div>
          </div>
        </section>

        <section class="rounded-xl border border-[#22222e] bg-[#141419]">
          <header class="flex items-center justify-between gap-3 border-b border-[#22222e] px-5 py-4">
            <div>
              <h2 class="text-sm font-bold tracking-[-0.01em] text-[#eaeaf0]">Последние операции</h2>
              <p class="mt-0.5 text-xs text-[#5f5f78]">Недавние запуски парсеров</p>
            </div>

            <Button
              unstyled
              class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#9a9ab0] transition hover:bg-[#18181f] hover:text-[#eaeaf0]"
              @click="goToHistory"
            >
              Все
              <i class="pi pi-arrow-right text-[10px]"></i>
            </Button>
          </header>

          <div class="space-y-3 p-5">
            <div
              v-for="op in recentOps"
              :key="op.id"
              class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3"
            >
              <div class="grid grid-cols-[minmax(0,80px)_auto] items-center gap-2">
                <span class="truncate text-sm font-medium text-[#eaeaf0]">{{ op.parser }}</span>
                <StatusBadge
                  :status="op.status"
                  :text="op.status === 'PROCESSING' ? parsingText : undefined"
                />
              </div>

              <FormatBadge :format="op.format" />

              <span class="font-mono text-[11px] text-[#5f5f78]">{{ op.date }}</span>
            </div>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
