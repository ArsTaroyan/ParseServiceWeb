<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import RunParserModal from '../components/modals/RunParserModal.vue'
import { useParsingText } from '../composables/useParsingText'
import { getParsersForCurrentUser, getUserHistory, runParserForCurrentUser, stopRun } from '../api/user'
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
const activeRunByParser = ref<Record<string, string>>({})
const modalParser = ref<Parser | null>(null)
const modalOpen = ref(false)
const { parsingText } = useParsingText()
let refreshTimer: ReturnType<typeof setInterval> | null = null

async function loadParsersData() {
  try {
    const [loadedParsers, history] = await Promise.all([
      getParsersForCurrentUser(),
      getUserHistory(),
    ])

    parsers.value = loadedParsers

    const nextStates: Record<string, ParserState> = {}
    const nextActiveMap: Record<string, string> = {}

    for (const parser of loadedParsers) {
      const activeRun = history.find(
        (entry) => entry.parserId === parser.id && entry.status === 'PROCESSING',
      )

      if (activeRun) {
        nextStates[parser.id] = {
          status: 'processing',
          progress: activeRun.progress ?? 50,
          format: activeRun.format,
        }
        nextActiveMap[parser.id] = activeRun.id
      } else {
        nextStates[parser.id] = { status: 'idle', progress: 0 }
      }
    }

    parserStates.value = nextStates
    activeRunByParser.value = nextActiveMap
    error.value = null
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить парсеры'
    parsers.value = []
    parserStates.value = {}
    activeRunByParser.value = {}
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

async function stopParsing(parserId: string) {
  const runId = activeRunByParser.value[parserId]
  if (!runId) return

  try {
    await stopRun(runId)
    await loadParsersData()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось остановить запуск'
  }
}
</script>

<template>
  <div class="parsers-page">
    <div class="page-header">
      <span class="page-header__label">// parsers</span>
      <h1 class="page-header__title">Парсеры</h1>
      <p class="page-header__desc">Доступные парсеры для запуска</p>
    </div>

    <div v-if="loading" class="parser-grid">
      <div v-for="i in 4" :key="i" class="parser-card">
        <div style="margin-bottom: 14px;">
          <div class="skeleton skeleton--title"></div>
          <div class="skeleton skeleton--text" style="width: 40%;"></div>
        </div>
        <div class="skeleton skeleton--text"></div>
        <div class="skeleton skeleton--text" style="width: 70%;"></div>
      </div>
    </div>

    <div v-else-if="error" class="card">
      <div class="card__body" style="display: grid; gap: 12px;">
        <div style="color: var(--status-failed);">{{ error }}</div>
        <div>
          <button class="btn btn--outline btn--sm" @click="loadParsersData">
            <i class="pi pi-refresh"></i>
            Повторить
          </button>
        </div>
      </div>
    </div>

    <div v-else class="parser-grid">
      <div
        v-for="parser in parsers"
        :key="parser.id"
        class="parser-card"
      >
        <div class="parser-card__header">
          <div class="parser-card__info">
            <div class="parser-card__name">{{ parser.name }}</div>
            <div class="parser-card__type">{{ parser.type }}</div>
          </div>
        </div>

        <p class="parser-card__desc">{{ parser.description || 'Описание недоступно' }}</p>

        <div class="parser-card__footer" style="min-height: 36px;">
          <template v-if="parserStates[parser.id]?.status === 'processing'">
            <div style="display: flex; align-items: center; gap: 10px; width: 100%;">
              <div
                style="width: 8px; height: 8px; border-radius: 50%; background: var(--status-processing); flex-shrink: 0;"
                class="pulsing-dot"
              ></div>

              <span class="font-mono parsing-text-fixed" style="font-size: 10px; color: var(--text-tertiary); text-transform: uppercase;">
                {{ parsingText }}
              </span>

              <div style="display: flex; gap: 8px; flex-shrink: 0; align-items: center; margin-left: auto;">
                <span class="op-item__format" style="font-size: 9px; padding: 6px 10px;">{{ parserStates[parser.id].format }}</span>
                <button
                  class="btn btn--danger btn--sm"
                  @click="stopParsing(parser.id)"
                  title="Остановить"
                >
                  <i class="pi pi-stop-circle"></i>
                  Остановить
                </button>
              </div>
            </div>
          </template>

          <template v-else>
            <span></span>
            <button class="btn btn--primary btn--sm" @click="openModal(parser)">
              <i class="pi pi-play"></i>
              Запустить
            </button>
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

<style scoped>
.pulsing-dot {
  animation: pulse-dot-anim 1.5s ease-in-out infinite;
}

.parsing-text-fixed {
  display: inline-block;
  width: 11ch;
}

@keyframes pulse-dot-anim {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
  50% { opacity: 0.5; box-shadow: 0 0 0 4px rgba(245, 158, 11, 0); }
}
</style>
