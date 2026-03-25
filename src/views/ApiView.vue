<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiInfoMock } from '../mock/data'
import StatusBadge from '../components/common/StatusBadge.vue'
import type { ApiInfo } from '../types'

const loading = ref(true)
const apiInfo = ref<ApiInfo | null>(null)
const tokenVisible = ref(false)
const copyFeedback = ref(false)
const isGenerating = ref(false)

onMounted(() => {
  setTimeout(() => {
    apiInfo.value = { ...apiInfoMock }
    loading.value = false
  }, 400)
})

function toggleToken() {
  tokenVisible.value = !tokenVisible.value
}

function copyToken() {
  const token = apiInfo.value?.token
  if (!token) return

  navigator.clipboard.writeText(token).then(() => {
    copyFeedback.value = true
    setTimeout(() => {
      copyFeedback.value = false
    }, 2000)
  })
}


function generateToken() {
  if (!apiInfo.value) return
  isGenerating.value = true
  
  setTimeout(() => {
    const chars = 'abcdef0123456789'
    let newToken = 'sk_live_'
    for (let i = 0; i < 32; i++) {
      newToken += chars[Math.floor(Math.random() * chars.length)]
    }
    if (apiInfo.value) {
      apiInfo.value.token = newToken
    }
    isGenerating.value = false
  }, 1000)
}

function maskToken(token: string): string {
  if (!token) return ''
  return token.slice(0, 12) + '•'.repeat(20) + token.slice(-4)
}
</script>

<template>
  <div class="api-page">
    <div class="page-header">
      <span class="page-header__label">// api</span>
      <h1 class="page-header__title">API</h1>
      <p class="page-header__desc">Управление API токеном и статистика использования</p>
    </div>

    <!-- Loading -->
    <div v-if="loading">
      <div class="card mb-24">
        <div class="card__body">
          <div class="skeleton skeleton--title" style="width: 30%;"></div>
          <div class="skeleton" style="height: 48px; width: 100%; margin-top: 12px;"></div>
        </div>
      </div>
    </div>

    <!-- Empty State / Generate Token -->
    <div v-if="apiInfo && !apiInfo.token" class="card empty-state" style="margin-bottom: 24px;">
      <i class="pi pi-key empty-state__icon"></i>
      <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 8px;">API Токен не сгенерирован</h3>
      <p class="empty-state__text" style="max-width: 400px; margin-bottom: 20px;">
        Для использования API вам необходимо сгенерировать токен доступа. Обратите внимание, что токен генерируется только один раз.
      </p>
      <button 
        class="btn btn--primary" 
        @click="generateToken"
        :disabled="isGenerating"
      >
        <i :class="['pi', isGenerating ? 'pi-spin pi-spinner' : 'pi-plus-circle']"></i>
        {{ isGenerating ? 'Генерация...' : 'Сгенерировать API токен' }}
      </button>
    </div>

    <!-- Token Section -->
    <template v-else-if="apiInfo && apiInfo.token">
      <div class="card mb-24">
        <div class="card__header">
          <div>
            <div class="card__title">API Токен</div>
            <div class="card__subtitle">Используйте этот токен для запросов к API</div>
          </div>
          <span
            class="copy-feedback"
            :class="{ 'copy-feedback--visible': copyFeedback }"
          >
            <i class="pi pi-check"></i> Скопировано
          </span>
        </div>
        <div class="card__body">
          <div class="token-display">
            <span class="token-display__value">
              {{ tokenVisible ? apiInfo.token : maskToken(apiInfo.token) }}
            </span>
            <div class="token-display__actions">
              <button class="btn btn--ghost btn--xs" @click="toggleToken" :title="tokenVisible ? 'Скрыть' : 'Показать'">
                <i :class="['pi', tokenVisible ? 'pi-eye-slash' : 'pi-eye']"></i>
              </button>
              <button class="btn btn--outline btn--xs" @click="copyToken">
                <i class="pi pi-copy"></i>
                Copy
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Usage Stats -->
      <div class="card mb-24">
        <div class="card__header">
          <div>
            <div class="card__title">Использование API</div>
            <div class="card__subtitle">Статистика запросов</div>
          </div>
        </div>
        <div class="card__body">
          <div class="stats-grid" style="grid-template-columns: repeat(2, 1fr);">
            <div class="stat-card">
              <div class="stat-card__icon stat-card__icon--blue">
                <i class="pi pi-chart-bar"></i>
              </div>
              <div class="stat-card__value">{{ apiInfo.totalRequests }}</div>
              <div class="stat-card__label">Всего запросов</div>
            </div>
            <div class="stat-card">
              <div class="stat-card__icon stat-card__icon--green">
                <i class="pi pi-bolt"></i>
              </div>
              <div class="stat-card__value">{{ apiInfo.todayRequests }}</div>
              <div class="stat-card__label">Сегодня</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Request History -->
      <div class="card" v-if="apiInfo.requestHistory && apiInfo.requestHistory.length > 0">
        <div class="card__header">
          <div>
            <div class="card__title">История запросов</div>
            <div class="card__subtitle">Журнал обращений к вашему API токену</div>
          </div>
        </div>
        <div style="padding: 0; overflow-x: auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Endpoint</th>
                <th>Метод</th>
                <th>Статус</th>
                <th>Дата</th>
                <th>Время</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="req in apiInfo.requestHistory" :key="req.id">
                <td data-label="Endpoint">
                  <span class="font-mono text-primary" style="font-size: 13px;">{{ req.endpoint }}</span>
                </td>
                <td data-label="Метод">
                  <span class="op-item__format">{{ req.method }}</span>
                </td>
                <td data-label="Статус">
                  <StatusBadge 
                    :status="req.status === 200 ? 'SUCCESS' : 'FAILED'" 
                    :text="String(req.status)"
                  />
                </td>
                <td data-label="Дата">
                  <span style="font-size: 13px; color: var(--text-secondary);">{{ req.date }}</span>
                </td>
                <td data-label="Время">
                  <span class="font-mono" style="font-size: 13px; color: var(--text-secondary);">{{ req.time }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>
