<script setup lang="ts">
import { onMounted, ref } from 'vue'
import StatusBadge from '../components/common/StatusBadge.vue'
import { generateApiTokenForCurrentUser, getApiInfoForCurrentUser } from '../api/user'
import type { ApiInfo, ParserStatus } from '../types'

const loading = ref(true)
const apiInfo = ref<ApiInfo | null>(null)
const tokenVisible = ref(false)
const copyFeedback = ref(false)
const isGenerating = ref(false)
const error = ref<string | null>(null)

async function loadApiInfo() {
  loading.value = true
  error.value = null

  try {
    apiInfo.value = await getApiInfoForCurrentUser()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось загрузить данные API'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadApiInfo()
})

function toggleToken() {
  tokenVisible.value = !tokenVisible.value
}

async function copyToken() {
  const token = apiInfo.value?.token
  if (!token) return

  try {
    await navigator.clipboard.writeText(token)
    copyFeedback.value = true
    setTimeout(() => {
      copyFeedback.value = false
    }, 2000)
  } catch {
    error.value = 'Не удалось скопировать токен'
  }
}

async function generateToken() {
  if (!apiInfo.value || isGenerating.value) return

  isGenerating.value = true
  error.value = null

  try {
    const token = await generateApiTokenForCurrentUser()
    apiInfo.value.token = token
    tokenVisible.value = true
    await loadApiInfo()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Не удалось сгенерировать токен'
  } finally {
    isGenerating.value = false
  }
}

function maskToken(token: string): string {
  if (!token) return ''
  return token.slice(0, 12) + '•'.repeat(20) + token.slice(-4)
}

function requestStatus(status: number): ParserStatus {
  if (status >= 200 && status < 300) return 'SUCCESS'
  if (status < 200) return 'PROCESSING'
  return 'FAILED'
}
</script>

<template>
  <div class="api-page">
    <div class="page-header">
      <span class="page-header__label">// api</span>
      <h1 class="page-header__title">API</h1>
      <p class="page-header__desc">Управление API токеном и статистика использования</p>
    </div>

    <div v-if="loading">
      <div class="card mb-24">
        <div class="card__body">
          <div class="skeleton skeleton--title" style="width: 30%;"></div>
          <div class="skeleton" style="height: 48px; width: 100%; margin-top: 12px;"></div>
        </div>
      </div>
    </div>

    <div v-else-if="error" class="card">
      <div class="card__body" style="display: grid; gap: 12px;">
        <div style="color: var(--status-failed);">{{ error }}</div>
        <div>
          <button class="btn btn--outline btn--sm" @click="loadApiInfo">
            <i class="pi pi-refresh"></i>
            Повторить
          </button>
        </div>
      </div>
    </div>

    <div v-else-if="apiInfo && !apiInfo.token" class="card empty-state" style="margin-bottom: 24px;">
      <i class="pi pi-key empty-state__icon"></i>
      <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 8px;">API токен не сгенерирован</h3>
      <p class="empty-state__text" style="max-width: 400px; margin-bottom: 20px;">
        Для использования API нужно сгенерировать токен доступа.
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

    <template v-else-if="apiInfo && apiInfo.token">
      <div class="card mb-24">
        <div class="card__header">
          <div>
            <div class="card__title">API токен</div>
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
                Скопировать
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card mb-24">
        <div class="card__header">
          <div>
            <div class="card__title">Endpoint скачивания парсера</div>
            <div class="card__subtitle">Что отправлять и что получать</div>
          </div>
        </div>
        <div class="card__body" style="display: grid; gap: 14px;">
          <div>
            <div class="font-mono text-primary" style="font-size: 13px; margin-bottom: 6px;">
              POST /api/v1/parsers/download
            </div>
            <pre class="token-display__value" style="white-space: pre-wrap; margin: 0;">Headers:
Authorization: Bearer &lt;your_token&gt;
Content-Type: application/json

Body:
{
  "parserId": 1,
  "format": "xlsx"
}</pre>
          </div>
          <div>
            <div class="font-mono text-primary" style="font-size: 13px; margin-bottom: 6px;">
              Response
            </div>
            <pre class="token-display__value" style="white-space: pre-wrap; margin: 0;">200 OK
Content-Type: application/octet-stream (или формат файла)
Body: binary/blob файл для скачивания</pre>
          </div>
        </div>
      </div>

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

      <div class="card" v-if="apiInfo.requestHistory.length > 0">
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
                    :status="requestStatus(req.status)"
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

    <div v-else class="card">
      <div class="card__body">Данные API пока недоступны</div>
    </div>
  </div>
</template>
