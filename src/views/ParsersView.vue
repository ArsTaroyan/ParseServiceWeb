<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import StatusBadge from '../components/common/StatusBadge.vue'
import ProgressBar from '../components/common/ProgressBar.vue'
import RunParserModal from '../components/modals/RunParserModal.vue'
import { parsersMock } from '../mock/data'
import type { Parser, ExportFormat } from '../types'

interface ParserState {
  status: 'idle' | 'processing'
  progress: number
  format?: ExportFormat
}

const loading = ref(true)
const parsers = ref(parsersMock)
const parserStates = ref<Record<number, ParserState>>({})
const modalParser = ref<Parser | null>(null)
const modalOpen = ref(false)

const intervals: Record<number, ReturnType<typeof setInterval>> = {}

onMounted(() => {
  // Initialize parser states
  parsers.value.forEach((p) => {
    parserStates.value[p.id] = { status: 'idle', progress: 0 }
  })
  // Pre-set one as processing (Wildberries)
  parserStates.value[1] = { status: 'processing', progress: 65, format: 'CSV' }
  startProgress(1)

  setTimeout(() => {
    loading.value = false
  }, 400)
})

onUnmounted(() => {
  Object.values(intervals).forEach(clearInterval)
})

function openModal(parser: Parser) {
  modalParser.value = parser
  modalOpen.value = true
}

function closeModal() {
  modalOpen.value = false
  modalParser.value = null
}

function startParsing(format: ExportFormat) {
  if (!modalParser.value) return
  const id = modalParser.value.id
  parserStates.value[id] = { status: 'processing', progress: 0, format }
  closeModal()
  startProgress(id)
}

function startProgress(id: number) {
  if (intervals[id]) clearInterval(intervals[id])
  intervals[id] = setInterval(() => {
    const state = parserStates.value[id]
    if (state && state.status === 'processing') {
      state.progress = Math.min(state.progress + Math.random() * 3, 100)
      if (state.progress >= 100) {
        state.status = 'idle'
        state.progress = 100
        clearInterval(intervals[id])
      }
    }
  }, 600)
}

function stopParsing(id: number) {
  if (intervals[id]) clearInterval(intervals[id])
  parserStates.value[id] = { status: 'idle', progress: 0 }
}
</script>

<template>
  <div class="parsers-page">
    <div class="page-header">
      <span class="page-header__label">// parsers</span>
      <h1 class="page-header__title">Парсеры</h1>
      <p class="page-header__desc">Доступные парсеры для запуска</p>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="parser-grid">
      <div v-for="i in 4" :key="i" class="parser-card">
        <div style="display:flex; gap: 14px; margin-bottom: 14px;">
          <div class="skeleton" style="width: 44px; height: 44px; border-radius: 8px;"></div>
          <div style="flex:1;">
            <div class="skeleton skeleton--title"></div>
            <div class="skeleton skeleton--text" style="width: 40%;"></div>
          </div>
        </div>
        <div class="skeleton skeleton--text"></div>
        <div class="skeleton skeleton--text" style="width: 70%;"></div>
      </div>
    </div>

    <div v-else class="parser-grid">
      <div
        v-for="parser in parsers"
        :key="parser.id"
        class="parser-card"
      >
        <div class="parser-card__header">
          <div class="parser-card__icon">
            <i :class="['pi', parser.icon || 'pi-cog']"></i>
          </div>
          <div class="parser-card__info">
            <div class="parser-card__name">{{ parser.name }}</div>
            <div class="parser-card__type">{{ parser.type }}</div>
          </div>
        </div>

        <p class="parser-card__desc">{{ parser.description || 'Описание недоступно' }}</p>

        <div class="parser-card__footer" style="min-height: 36px;">
          <!-- Processing state -->
          <template v-if="parserStates[parser.id]?.status === 'processing'">
            <div style="display: flex; align-items: center; gap: 10px; width: 100%;">
              <div 
                style="width: 8px; height: 8px; border-radius: 50%; background: var(--status-processing); flex-shrink: 0;"
                class="pulsing-dot"
              ></div>
              
              <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span class="font-mono" style="font-size: 10px; color: var(--text-tertiary); text-transform: uppercase;">Парсинг...</span>
                  <span class="font-mono text-accent" style="font-size: 11px; font-weight: 600;">
                    {{ Math.round(parserStates[parser.id].progress) }}%
                  </span>
                </div>
                <ProgressBar :value="parserStates[parser.id].progress" />
              </div>

              <div style="display: flex; gap: 6px; flex-shrink: 0; align-items: center; margin-left: 4px;">
                <span class="op-item__format" style="font-size: 9px; padding: 2px 4px;">{{ parserStates[parser.id].format }}</span>
                <button 
                  class="btn btn--danger btn--xs" 
                  style="width: 28px; height: 28px; padding: 0; display: flex; align-items: center; justify-content: center;"
                  @click="stopParsing(parser.id)"
                  title="Остановить"
                >
                  <i class="pi pi-stop"></i>
                </button>
              </div>
            </div>
          </template>

          <!-- Idle state -->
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

@keyframes pulse-dot-anim {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.4); }
  50% { opacity: 0.5; box-shadow: 0 0 0 4px rgba(245, 158, 11, 0); }
}
</style>
