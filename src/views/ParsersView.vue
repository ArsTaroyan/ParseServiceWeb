<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Button from 'primevue/button'
import Skeleton from 'primevue/skeleton'
import FormatBadge from '../components/common/FormatBadge.vue'
import RunParserModal from '../components/modals/RunParserModal.vue'
import { useParsingText } from '../composables/useParsingText'
import {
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

const loading = ref(true)
const error = ref<string | null>(null)
const parsers = ref<Parser[]>([])
const parserStates = ref<Record<string, ParserState>>({})
const modalParser = ref<Parser | null>(null)
const modalOpen = ref(false)
const { parsingText } = useParsingText()
let refreshTimer: ReturnType<typeof setInterval> | null = null

function canDownloadParser(parser: Parser): boolean {
  return parser.isActive !== false
}

function parserActionLabel(parser: Parser): string {
  if (!canDownloadParser(parser)) return 'Недоступен'
  return 'Скачать'
}

function parserActionIcon(parser: Parser): string {
  return canDownloadParser(parser) ? 'pi-play' : 'pi-lock'
}

async function loadParsersData() {
  try {
    const [loadedParsers, processingHistory] = await Promise.all([
      getParsersForCurrentUser(),
      getProcessingHistory(),
    ])

    parsers.value = loadedParsers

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
      } else {
        nextStates[parser.id] = { status: 'idle', progress: 0 }
      }
    }

    parserStates.value = nextStates
    error.value = null
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить парсеры'
    parsers.value = []
    parserStates.value = {}
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadParsersData()
  refreshTimer = setInterval(() => {
    void loadParsersData()
  }, 3000)
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})

function openModal(parser: Parser) {
  if (!canDownloadParser(parser)) return
  modalParser.value = parser
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
  modalParser.value = null
}

async function startParsing(format: ExportFormat) {
  if (!modalParser.value) return

  const parserId = modalParser.value.id
  closeModal()

  try {
    await runParserForCurrentUser(parserId, format)
    await loadParsersData()
  } catch (err) {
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
        :class="!canDownloadParser(parser) ? 'opacity-80' : 'hover:border-[#2a2a38]'"
      >
        <div class="mb-2">
          <h2 class="text-base font-semibold text-[#eaeaf0]">{{ parser.name }}</h2>
          <span class="mt-1 inline-flex rounded-md border border-[#2a2a38] bg-[#18181f] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9a9ab0]">
            {{ parser.category || parser.type }}
          </span>
        </div>

        <p class="mb-4 min-h-[42px] text-sm text-[#9a9ab0]">{{ parser.description || 'Описание недоступно' }}</p>

        <div class="mt-auto min-h-9">
          <template v-if="parserStates[parser.id]?.status === 'processing'">
            <div class="flex items-center gap-2">
              <span class="h-2 w-2 animate-pulse rounded-full bg-[#f59e0b]"></span>
              <span class="inline-block w-[11ch] font-mono text-[10px] uppercase tracking-[0.06em] text-[#5f5f78]">
                {{ parsingText }}
              </span>

              <div class="ml-auto flex items-center gap-2">
                <FormatBadge :format="parserStates[parser.id].format" />
              </div>
            </div>
          </template>

          <template v-else>
            <div class="flex items-center justify-between gap-2">
              <span
                v-if="parser.isActive === false"
                class="font-mono text-[11px] uppercase tracking-[0.06em] text-[#f59e0b]"
              >
                Неактивен
              </span>
              <span v-else></span>

              <Button
                unstyled
                class="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#34d87a] px-[14px] py-[7px] text-[13px] font-semibold text-[#0a0a0f] transition hover:bg-[#2ab865]"
                :class="!canDownloadParser(parser) ? 'cursor-not-allowed opacity-50' : ''"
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
