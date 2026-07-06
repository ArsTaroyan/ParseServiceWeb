<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Button from 'primevue/button'
import Skeleton from 'primevue/skeleton'
import FormatBadge from '../components/common/FormatBadge.vue'
import RunParserModal from '../components/modals/RunParserModal.vue'
import {
  getParserAccessIdsForCurrentUser,
  getParsersForCurrentUser,
  getProcessingHistory,
  runParserForCurrentUser,
} from '../api/services'
import type { ExportFormat, Parser } from '../types'

interface ParserState {
  status: 'idle' | 'processing'
  progress: number
  format?: ExportFormat
}

interface ActiveDownloadLock {
  parserId: string
  parserName: string
  format?: ExportFormat
  startedAt: number
}

const ACTIVE_DOWNLOAD_LOCK_KEY = 'active_parser_download_lock'

const loading = ref(true)
const error = ref<string | null>(null)
const parsers = ref<Parser[]>([])
const parserAccessById = ref<Record<string, boolean>>({})
const parserStates = ref<Record<string, ParserState>>({})
const modalParser = ref<Parser | null>(null)
const modalOpen = ref(false)
const activeDownloadLock = ref<ActiveDownloadLock | null>(null)

const isAnyDownloadInProgress = computed(() => activeDownloadLock.value !== null)

function buildParserAccessMap(
  availableParsers: Parser[],
  parserAccessIds: string[],
): Record<string, boolean> {
  const allowedIds = new Set(parserAccessIds.map((value) => String(value)))
  const accessMap: Record<string, boolean> = {}

  for (const parser of availableParsers) {
    accessMap[parser.id] = allowedIds.has(String(parser.id))
  }

  return accessMap
}

function hasParserAccess(parser: Parser): boolean {
  return parserAccessById.value[parser.id] === true
}

function canDownloadParser(parser: Parser): boolean {
  if (isAnyDownloadInProgress.value) return false
  return parser.isActive !== false && hasParserAccess(parser)
}

function isParserProcessing(parserId: string): boolean {
  return parserStates.value[parserId]?.status === 'processing'
}

function parserActionLabel(parser: Parser): string {
  if (isAnyDownloadInProgress.value) {
    return isParserProcessing(parser.id) ? 'Идёт скачивание...' : 'Подождите'
  }

  if (!hasParserAccess(parser)) return 'Закрыт доступ'
  if (parser.isActive === false) return 'Недоступен'
  return 'Скачать'
}

function parserActionIcon(parser: Parser): string {
  if (isAnyDownloadInProgress.value) {
    return isParserProcessing(parser.id) ? 'pi-spin pi-spinner' : 'pi-clock'
  }

  return parser.isActive !== false && hasParserAccess(parser) ? 'pi-play' : 'pi-lock'
}

function parserRestrictionLabel(parser: Parser): string | null {
  if (isAnyDownloadInProgress.value) {
    return isParserProcessing(parser.id)
      ? 'Выполняется'
      : `Ожидайте завершения: ${activeDownloadLock.value?.parserName ?? 'загрузки'}`
  }

  if (parser.isActive === false) return 'Неактивен'
  if (!hasParserAccess(parser)) return 'Закрыт доступ'
  return null
}

function saveActiveDownloadLock(lock: ActiveDownloadLock | null) {
  activeDownloadLock.value = lock

  if (typeof window === 'undefined') return

  if (!lock) {
    try {
      window.localStorage.removeItem(ACTIVE_DOWNLOAD_LOCK_KEY)
    } catch {
      // ignore storage write errors
    }
    return
  }

  try {
    window.localStorage.setItem(ACTIVE_DOWNLOAD_LOCK_KEY, JSON.stringify(lock))
  } catch {
    // ignore storage write errors
  }
}

function restoreActiveDownloadLock() {
  if (typeof window === 'undefined') return

  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(ACTIVE_DOWNLOAD_LOCK_KEY)
  } catch {
    raw = null
  }
  if (!raw) return

  try {
    const parsed = JSON.parse(raw) as ActiveDownloadLock

    if (!parsed?.parserId || !parsed?.parserName || !parsed?.startedAt) {
      try {
        window.localStorage.removeItem(ACTIVE_DOWNLOAD_LOCK_KEY)
      } catch {
        // ignore storage write errors
      }
      return
    }

    activeDownloadLock.value = parsed
  } catch {
    try {
      window.localStorage.removeItem(ACTIVE_DOWNLOAD_LOCK_KEY)
    } catch {
      // ignore storage write errors
    }
  }
}

function markParserAsProcessing(parserId: string, format?: ExportFormat) {
  parserStates.value = {
    ...parserStates.value,
    [parserId]: {
      status: 'processing',
      progress: 0,
      format,
    },
  }

  const parser = parsers.value.find((item) => item.id === parserId)
  saveActiveDownloadLock({
    parserId,
    parserName: parser?.name ?? 'Парсер',
    format,
    startedAt: Date.now(),
  })
}

function clearProcessingStateIfNoActiveRun(processingHistory: Array<{
  parserId: string
  status: string
  progress?: number
  format?: ExportFormat
}>) {
  const hasActiveRun = processingHistory.some((entry) => entry.status === 'PROCESSING')

  if (!hasActiveRun) {
    saveActiveDownloadLock(null)
  }
}

async function refreshParserAccessState() {
  const parserAccessIds = await getParserAccessIdsForCurrentUser()
  parserAccessById.value = buildParserAccessMap(parsers.value, parserAccessIds)
}

async function loadParsersData() {
  try {
    const [loadedParsers, parserAccessIds, processingHistory] = await Promise.all([
      getParsersForCurrentUser(),
      getParserAccessIdsForCurrentUser(),
      getProcessingHistory(),
    ])

    parsers.value = loadedParsers
    parserAccessById.value = buildParserAccessMap(loadedParsers, parserAccessIds)

    const nextStates: Record<string, ParserState> = {}
    for (const parser of loadedParsers) {
      const activeRun = processingHistory.find(
        (entry) => entry.parserId === parser.id && entry.status === 'PROCESSING',
      )

      if (activeRun) {
        nextStates[parser.id] = {
          status: 'processing',
          progress: activeRun.progress ?? 50,
          format: activeRun.format,
        }

        saveActiveDownloadLock({
          parserId: parser.id,
          parserName: parser.name,
          format: activeRun.format,
          startedAt: Date.now(),
        })
      } else {
        nextStates[parser.id] = { status: 'idle', progress: 0 }
      }
    }

    parserStates.value = nextStates
    clearProcessingStateIfNoActiveRun(processingHistory)
    error.value = null
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить парсеры'
    parsers.value = []
    parserAccessById.value = {}
    parserStates.value = {}
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  restoreActiveDownloadLock()
  void loadParsersData()
})

async function openModal(parser: Parser) {
  if (isAnyDownloadInProgress.value) {
    error.value = `Сейчас уже идёт скачивание "${activeDownloadLock.value?.parserName ?? ''}". Дождитесь завершения.`
    return
  }

  try {
    await refreshParserAccessState()
    if (!canDownloadParser(parser)) {
      closeModal()
      return
    }

    error.value = null
    modalParser.value = parser
    modalOpen.value = true
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось проверить доступ к парсеру'
  }
}

function closeModal() {
  modalOpen.value = false
  modalParser.value = null
}

async function startParsing(format: ExportFormat) {
  if (!modalParser.value) return
  if (isAnyDownloadInProgress.value) return

  const parserId = modalParser.value.id

  try {
    await refreshParserAccessState()
    const parser = parsers.value.find((item) => item.id === parserId) ?? modalParser.value

    if (!canDownloadParser(parser)) {
      closeModal()
      return
    }

    error.value = null
    closeModal()

    markParserAsProcessing(parserId, format)

    await runParserForCurrentUser(parserId, format)
    await loadParsersData()
  } catch (err) {
    saveActiveDownloadLock(null)
    parserStates.value = {
      ...parserStates.value,
      [parserId]: { status: 'idle', progress: 0 },
    }

    error.value = err instanceof Error ? err.message : 'Не удалось запустить парсер'
  }
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <span class="mb-2 inline-block font-mono text-[11px] uppercase tracking-[0.12em] text-[#6ee7a0]">// parsers</span>
      <h1 class="text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#eaeaf0]">Парсеры</h1>
      <p class="mt-1 text-sm text-[#9a9ab0]">Доступные парсеры для запуска</p>

      <div
        v-if="isAnyDownloadInProgress"
        class="mt-4 rounded-xl border border-[#3a2f16] bg-[#1a1710] p-4"
      >
        <div class="flex items-center gap-3">
          <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-[#f59e0b]"></span>
          <div class="text-sm text-[#f3d08b]">
            Идёт скачивание
            <span class="font-semibold text-[#fde7b0]">
              "{{ activeDownloadLock?.parserName }}"
            </span>
            . Пожалуйста, не перезагружайте страницу.
          </div>
        </div>
      </div>
    </div>

    <div v-if="loading" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="i in 4"
        :key="i"
        class="space-y-3 rounded-xl border border-[#22222e] bg-[#141419] p-5"
      >
        <Skeleton width="42%" height="1.1rem" />
        <Skeleton width="100%" height="0.9rem" />
        <Skeleton width="70%" height="0.9rem" />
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
            @click="loadParsersData"
          >
            <i class="pi pi-refresh"></i>
            Повторить
          </Button>
        </div>
      </div>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="parser in parsers"
        :key="parser.id"
        class="flex flex-col rounded-xl border border-[#22222e] bg-[#141419] p-5 transition"
        :class="!canDownloadParser(parser) && !isParserProcessing(parser.id) ? 'opacity-80' : 'hover:border-[#2a2a38]'"
      >
        <div class="mb-2">
          <h2 class="text-base font-semibold text-[#eaeaf0]">{{ parser.name }}</h2>
          <span class="mt-1 inline-flex font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9a9ab0]">
            {{ parser.category || parser.type }}
          </span>
        </div>

        <p class="mb-4 min-h-[42px] text-sm text-[#9a9ab0]">
          {{ parser.description || 'Описание недоступно' }}
        </p>

        <div class="mt-auto min-h-9">
          <template v-if="parserStates[parser.id]?.status === 'processing'">
            <div class="flex items-center gap-2">
              <span class="h-2 w-2 animate-pulse rounded-full bg-[#f59e0b]"></span>
              <span class="inline-block w-[18ch] font-mono text-[10px] uppercase tracking-[0.06em] text-[#f59e0b]">
                Идёт скачивание...
              </span>

              <div class="ml-auto flex items-center gap-2">
                <FormatBadge :format="parserStates[parser.id].format" />
              </div>
            </div>
          </template>

          <template v-else>
            <div class="flex items-center justify-between gap-2">
              <span
                v-if="parserRestrictionLabel(parser)"
                class="font-mono text-[9px] uppercase tracking-[0.06em] text-[#f59e0b]"
              >
                {{ parserRestrictionLabel(parser) }}
              </span>
              <span v-else></span>

              <Button
                unstyled
                class="inline-flex items-center gap-2 rounded-md bg-[#34d87a] px-[14px] py-[7px] text-[12px] font-semibold text-[#0a0a0f] transition hover:bg-[#2ab865]"
                :class="!canDownloadParser(parser) ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'"
                :disabled="!canDownloadParser(parser)"
                @click="openModal(parser)"
              >
                <i class="pi" :class="parserActionIcon(parser)"></i>
                {{ parserActionLabel(parser) }}
              </Button>
            </div>
          </template>
        </div>
      </div>
    </div>

    <RunParserModal
      :parser="modalParser"
      :open="modalOpen"
      @close="closeModal"
      @start="startParsing"
    />
  </div>
</template>
