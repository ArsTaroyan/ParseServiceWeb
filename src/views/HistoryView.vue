<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Skeleton from 'primevue/skeleton'
import FormatBadge from '../components/common/FormatBadge.vue'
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

const statusSelectPt = {
  root: {
    class:
      'relative flex h-10 cursor-pointer items-center rounded-md border border-[#353548] bg-[rgba(20,20,30,0.9)] px-3 pr-9 text-[#eaeaf0] transition hover:border-[#42425a] focus-within:border-[#34d87a] focus-within:ring-2 focus-within:ring-[rgba(52,216,122,0.18)] [&.p-disabled]:cursor-not-allowed',
  },
  label: {
    class: 'truncate text-sm text-[#eaeaf0]',
  },
  dropdown: {
    class: 'absolute right-0 top-0 inline-flex h-full w-9 cursor-pointer items-center justify-center text-[#9a9ab0]',
  },
  overlay: {
    class: 'mt-1 overflow-hidden rounded-md border border-[#2a2a38] bg-[#141419] shadow-2xl',
  },
  list: {
    class: 'py-1',
  },
  option: {
    class: 'px-0 py-0',
  },
}

function getStatusLabel(value: string | null | undefined): string {
  if (!value) return 'Все статусы'
  const item = statusOptions.find((option) => option.value === value)
  return item?.label ?? 'Все статусы'
}

const canPrev = computed(() => currentPage.value > 1)
const canNext = computed(() => currentPage.value < totalPages.value)

const shownFrom = computed(() =>
  totalItems.value ? (currentPage.value - 1) * ITEMS_PER_PAGE + 1 : 0,
)

const shownTo = computed(() =>
  totalItems.value ? Math.min(currentPage.value * ITEMS_PER_PAGE, totalItems.value) : 0,
)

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

function handleStatusChange() {
  requestAnimationFrame(() => {
    const active = document.activeElement
    if (active instanceof HTMLElement) {
      active.blur()
    }
  })
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <span class="mb-2 inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-[#6ee7a0]">
        // history
      </span>
      <h1 class="text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#eaeaf0]">
        История
      </h1>
      <p class="mt-1 text-sm text-[#9a9ab0]">
        Все запуски парсеров и их результаты
      </p>
    </div>

    <div
      v-if="initialLoading"
      class="rounded-xl border border-[#22222e] bg-[#141419] p-5"
    >
      <div class="space-y-3">
        <div
          v-for="i in 4"
          :key="i"
          class="grid grid-cols-[60px_120px_80px_1fr] gap-4"
        >
          <Skeleton height="16px" />
          <Skeleton height="16px" />
          <Skeleton height="16px" />
          <Skeleton height="16px" />
        </div>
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
            @click="loadHistory(currentPage)"
          >
            <i class="pi pi-refresh"></i>
            Повторить
          </Button>
        </div>
      </div>
    </div>

    <section
      v-else
      class="overflow-hidden rounded-xl border border-[#22222e] bg-[#141419]"
    >
      <header class="flex flex-wrap items-center gap-4 border-b border-[#22222e] px-5 py-4">
        <h2 class="mr-auto text-base font-semibold text-[#eaeaf0]">
          Глобальная история
        </h2>

        <Select
          v-model="selectedStatus"
          unstyled
          :options="statusOptions"
          option-label="label"
          option-value="value"
          placeholder="Все статусы"
          :disabled="tableLoading"
          @change="handleStatusChange"
          class="w-full max-w-[220px]"
          :pt="statusSelectPt"
        >
          <template #value="{ value }">
            <span class="truncate text-sm text-[#eaeaf0]">
              {{ getStatusLabel(value) }}
            </span>
          </template>

          <template #option="{ option, selected }">
            <div
              class="flex cursor-pointer items-center justify-between px-3 py-2 text-sm transition"
              :class="
                selected
                  ? 'bg-[rgba(52,216,122,0.12)] text-[#6ee7a0]'
                  : 'text-[#9a9ab0] hover:bg-[#18181f] hover:text-[#eaeaf0]'
              "
            >
              <span>{{ option.label }}</span>
              <i
                class="pi pi-check text-xs"
                :class="selected ? 'opacity-100' : 'opacity-0'"
              ></i>
            </div>
          </template>

          <template #dropdownicon>
            <i class="pi pi-chevron-down text-xs"></i>
          </template>
        </Select>
      </header>

      <div
        v-if="error && history.length > 0"
        class="flex items-center justify-between gap-2 border-b border-[#22222e] px-4 py-2.5 text-sm text-[#f04438]"
      >
        <span>{{ error }}</span>
        <Button
          unstyled
          class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#9a9ab0] transition hover:bg-[#18181f] hover:text-[#eaeaf0] disabled:cursor-not-allowed"
          :disabled="tableLoading"
          @click="loadHistory(currentPage)"
        >
          <i class="pi pi-refresh"></i>
          Обновить
        </Button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[700px] border-collapse">
          <thead>
            <tr class="bg-[#18181f]">
              <th class="border-b border-[#22222e] px-4 py-3 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5f5f78]">
                ID
              </th>
              <th class="border-b border-[#22222e] px-4 py-3 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5f5f78]">
                Парсер
              </th>
              <th class="border-b border-[#22222e] px-4 py-3 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5f5f78]">
                Статус
              </th>
              <th class="border-b border-[#22222e] px-4 py-3 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5f5f78]">
                Формат
              </th>
              <th class="border-b border-[#22222e] px-4 py-3 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5f5f78]">
                Дата
              </th>
            </tr>
          </thead>

          <tbody>
            <template v-if="tableLoading">
              <tr v-for="i in ITEMS_PER_PAGE" :key="`history-loading-${i}`">
                <td class="border-b border-[#22222e] px-4 py-3">
                  <Skeleton width="36px" height="14px" />
                </td>
                <td class="border-b border-[#22222e] px-4 py-3">
                  <Skeleton width="120px" height="14px" />
                </td>
                <td class="border-b border-[#22222e] px-4 py-3">
                  <Skeleton width="90px" height="14px" />
                </td>
                <td class="border-b border-[#22222e] px-4 py-3">
                  <Skeleton width="56px" height="14px" />
                </td>
                <td class="border-b border-[#22222e] px-4 py-3">
                  <Skeleton width="82px" height="14px" />
                </td>
              </tr>
            </template>

            <tr v-else-if="history.length === 0">
              <td colspan="5" class="px-4 py-5 text-center text-sm text-[#5f5f78]">
                Нет записей по выбранному фильтру
              </td>
            </tr>

            <tr
              v-for="entry in history"
              v-else
              :key="entry.id"
              class="transition hover:bg-[#1a1a22]"
            >
              <td class="border-b border-[#22222e] px-4 py-3">
                <span class="font-mono text-xs text-[#5f5f78]">#{{ entry.id }}</span>
              </td>
              <td class="border-b border-[#22222e] px-4 py-3 text-sm text-[#eaeaf0]">
                {{ entry.parser }}
              </td>
              <td class="border-b border-[#22222e] px-4 py-3">
                <StatusBadge
                  :status="entry.status"
                  :text="entry.status === 'PROCESSING' ? parsingText : undefined"
                />
              </td>
              <td class="border-b border-[#22222e] px-4 py-3">
                <FormatBadge :format="entry.format" />
              </td>
              <td class="border-b border-[#22222e] px-4 py-3 text-[13px] text-[#9a9ab0]">
                {{ entry.date }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <footer
        class="flex flex-col items-start gap-[10px] border-t border-[#22222e] bg-[#141419] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4"
      >
        <div class="text-[13px] text-[#5f5f78]">
          Показано: {{ shownFrom }} - {{ shownTo }} из {{ totalItems }}
        </div>

        <div class="flex w-full items-center justify-between gap-[10px] sm:w-auto sm:justify-start sm:gap-4">
          <Button
            unstyled
            :disabled="tableLoading || !canPrev"
            class="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border text-[13px] transition-colors"
            :class="
              tableLoading || !canPrev
                ? 'cursor-not-allowed border-transparent text-[#9a9ab0] opacity-50'
                : 'border-[#2a2a38] text-[#9a9ab0] hover:border-[#353548] hover:bg-[#18181f] hover:text-[#eaeaf0]'
            "
            @click="goToPage(currentPage - 1)"
          >
            <i class="pi pi-chevron-left"></i>
          </Button>

          <span class="font-mono text-[13px] font-medium text-[#9a9ab0]">
            {{ currentPage }} / {{ totalPages }}
          </span>

          <Button
            unstyled
            :disabled="tableLoading || !canNext"
            class="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border text-[13px] transition-colors"
            :class="
              tableLoading || !canNext
                ? 'cursor-not-allowed border-transparent text-[#9a9ab0] opacity-50'
                : 'border-[#2a2a38] text-[#9a9ab0] hover:border-[#353548] hover:bg-[#18181f] hover:text-[#eaeaf0]'
            "
            @click="goToPage(currentPage + 1)"
          >
            <i class="pi pi-chevron-right"></i>
          </Button>
        </div>
      </footer>
    </section>
  </div>
</template>