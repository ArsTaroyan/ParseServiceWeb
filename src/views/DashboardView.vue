<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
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
})

function goToHistory() {
  void router.push('/history')
}

const maxRuns = computed(() => {
  if (!popular.value.length) return 1
  return Math.max(...popular.value.map((p) => p.runs), 1)
})

const statCards = [
  {
    label: 'Всего запусков',
    icon: 'pi-bolt',
    key: 'totalRuns' as const,
    iconTone: 'text-[#3b82f6] bg-[rgba(59,130,246,0.1)]',
  },
  {
    label: 'Успешные',
    icon: 'pi-check-circle',
    key: 'success' as const,
    iconTone: 'text-[#34d87a] bg-[rgba(52,216,122,0.1)]',
  },
  {
    label: 'Ошибки',
    icon: 'pi-exclamation-triangle',
    key: 'failed' as const,
    iconTone: 'text-[#f04438] bg-[rgba(240,68,56,0.1)]',
  },
  {
    label: 'В очереди',
    icon: 'pi-clock',
    key: 'pending' as const,
    iconTone: 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)]',
  },
  {
    label: 'В процессе',
    icon: 'pi-spin pi-spinner',
    key: 'processing' as const,
    iconTone: 'text-[#3b82f6] bg-[rgba(59,130,246,0.1)]',
  },
  {
    label: 'Скачано файлов',
    icon: 'pi-download',
    key: 'filesDownloaded' as const,
    iconTone: 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)]',
  },
]
</script>

<template>
  <div class="space-y-4 sm:space-y-6">
    <div>
      <span class="mb-2 inline-block font-mono text-[10px] uppercase tracking-[0.12em] text-[#6ee7a0] sm:text-[11px]">
        // dashboard
      </span>

      <h1 class="text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[#eaeaf0] sm:text-[28px]">
        Панель управления
      </h1>

      <p class="mt-1 text-[13px] text-[#9a9ab0] sm:text-sm">
        Обзор активности и статистика парсинга
      </p>
    </div>

    <div v-if="loading" class="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-6">
      <div
        v-for="i in statCards.length"
        :key="i"
        class="rounded-lg border border-[#22222e] bg-[#141419] p-3 sm:rounded-xl sm:p-4"
      >
        <Skeleton height="1.1rem" width="42%" class="mb-3" />
        <Skeleton height="1.8rem" width="64%" />
      </div>
    </div>

    <div
      v-else-if="error"
      class="rounded-lg border border-[#22222e] bg-[#141419] p-4 sm:rounded-xl sm:p-5"
    >
      <div class="grid gap-3">
        <p class="text-[13px] text-[#f04438] sm:text-sm">{{ error }}</p>

        <div>
          <Button
            unstyled
            class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#2a2a38] px-3 py-2 text-[12px] font-semibold text-[#eaeaf0] transition hover:bg-[#18181f] sm:px-[14px] sm:py-[7px] sm:text-[13px]"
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
        class="rounded-lg border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.08)] px-3 py-3 sm:rounded-xl sm:px-5 sm:py-4"
      >
        <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-[13px] font-semibold text-[#eaeaf0] sm:text-sm">
              {{ activeJob.parser }}
            </span>
            <StatusBadge status="PROCESSING" :text="parsingText" />
            <FormatBadge :format="activeJob.format" />
          </div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-6">
        <div
          v-for="s in statCards"
          :key="s.key"
          class="rounded-lg border border-[#22222e] bg-[#141419] px-2 py-3 sm:rounded-xl sm:px-3 sm:py-4"
        >
          <div
            class="mb-2 inline-flex h-[30px] w-[30px] items-center justify-center rounded-md text-[13px] sm:h-[34px] sm:w-[34px] sm:text-[15px]"
            :class="s.iconTone"
          >
            <i class="pi" :class="s.icon"></i>
          </div>

          <div class="mb-1 text-[18px] font-extrabold leading-none tracking-[-0.02em] text-[#eaeaf0] sm:text-[22px]">
            {{ stats[s.key] }}
          </div>

          <div class="text-[11px] leading-tight text-[#9a9ab0] sm:text-xs">
            {{ s.label }}
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
        <section class="rounded-lg border border-[#22222e] bg-[#141419] sm:rounded-xl">
          <header class="border-b border-[#22222e] px-4 py-3 sm:px-5 sm:py-4">
            <h2 class="text-[13px] font-bold tracking-[-0.01em] text-[#eaeaf0] sm:text-sm">
              Популярные парсеры
            </h2>
            <p class="mt-0.5 text-[11px] text-[#5f5f78] sm:text-xs">
              По количеству запусков
            </p>
          </header>

          <div class="space-y-3 p-4 sm:p-5">
            <div
              v-for="p in popular"
              :key="p.name"
              class="grid grid-cols-[minmax(0,90px)_1fr_auto] gap-2 sm:grid-cols-[minmax(0,140px)_1fr_auto_auto] sm:items-center sm:gap-3"
            >
              <span class="truncate text-[12px] font-medium text-[#eaeaf0] sm:text-sm">
                {{ p.name }}
              </span>

              <div class="h-2 overflow-hidden rounded-full bg-[#18181f]">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-[#34d87a] to-[#2ab865]"
                  :style="{ width: `${(p.runs / maxRuns) * 100}%` }"
                ></div>
              </div>

              <span class="font-mono text-[11px] font-semibold text-[#9a9ab0] sm:text-xs">
                {{ p.runs }}
              </span>

              <span class="hidden min-w-[132px] text-right font-mono text-[11px] text-[#5f5f78] sm:block">
                Усп: {{ p.success ?? 0 }} | Ош: {{ p.failed ?? 0 }}
              </span>
            </div>
          </div>
        </section>

        <section class="rounded-lg border border-[#22222e] bg-[#141419] sm:rounded-xl">
          <header class="flex items-center justify-between gap-3 border-b border-[#22222e] px-4 py-3 sm:px-5 sm:py-4">
            <div>
              <h2 class="text-[13px] font-bold tracking-[-0.01em] text-[#eaeaf0] sm:text-sm">
                Последние операции
              </h2>
              <p class="mt-0.5 text-[11px] text-[#5f5f78] sm:text-xs">
                Недавние запуски парсеров
              </p>
            </div>

            <Button
              unstyled
              class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold text-[#9a9ab0] transition hover:bg-[#18181f] hover:text-[#eaeaf0] sm:px-2.5 sm:text-xs"
              @click="goToHistory"
            >
              Все
              <i class="pi pi-arrow-right text-[10px]"></i>
            </Button>
          </header>

          <div class="space-y-2 p-4 sm:space-y-3 sm:p-5">
            <div
              v-for="op in recentOps"
              :key="op.id"
              class="sm:border-0 sm:bg-transparent sm:p-0"
            >
              <div class="flex flex-col gap-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-3">
                <div class="flex min-w-0 flex-col gap-2 sm:grid sm:grid-cols-[minmax(0,88px)_auto] sm:items-center sm:gap-2">
                  <span class="break-words text-[12px] font-medium leading-5 text-[#eaeaf0] sm:truncate sm:text-sm">
                    {{ op.parser }}
                  </span>

                  <div class="flex items-center">
                    <StatusBadge
                      :status="op.status"
                      :text="op.status === 'PROCESSING' ? parsingText : undefined"
                    />
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2 sm:justify-start">
                  <FormatBadge :format="op.format" />
                  <span class="font-mono text-[10px] text-[#5f5f78] sm:hidden">
                    {{ op.date }}
                  </span>
                </div>

                <span class="hidden font-mono text-[11px] text-[#5f5f78] sm:block">
                  {{ op.date }}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>