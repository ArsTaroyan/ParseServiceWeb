<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Button from 'primevue/button'
import Skeleton from 'primevue/skeleton'
import { generateApiTokenForCurrentUser, getApiInfoForCurrentUser } from '../api/services'
import type { ApiInfo } from '../types'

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
    error.value =
      err instanceof Error ? err.message : 'Не удалось загрузить данные API'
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
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'Не удалось сгенерировать токен'
  } finally {
    isGenerating.value = false
  }
}

function maskToken(token: string): string {
  if (!token) return ''
  return token.slice(0, 12) + '•'.repeat(20) + token.slice(-4)
}
</script>

<template>
  <div class="space-y-4 sm:space-y-6">
    <div>
      <span class="mb-2 inline-block font-mono text-[10px] uppercase tracking-[0.12em] text-[#6ee7a0] sm:text-[11px]">
        // api
      </span>

      <h1 class="text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[#eaeaf0] sm:text-[28px]">
        API
      </h1>

      <p class="mt-1 text-[13px] text-[#9a9ab0] sm:text-sm">
        Управление API токеном и статистика использования
      </p>
    </div>

    <div v-if="loading" class="rounded-lg border border-[#22222e] bg-[#141419] p-4 sm:rounded-xl sm:p-5">
      <Skeleton width="30%" height="1.2rem" class="mb-3" />
      <Skeleton width="100%" height="3rem" />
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
            @click="loadApiInfo"
          >
            <i class="pi pi-refresh"></i>
            Повторить
          </Button>
        </div>
      </div>
    </div>

    <div
      v-else-if="apiInfo && !apiInfo.token"
      class="rounded-lg border border-[#22222e] bg-[#141419] px-4 py-8 text-center sm:rounded-xl sm:px-5 sm:py-10"
    >
      <i class="pi pi-key mb-4 text-4xl text-[#5f5f78] opacity-60 sm:text-5xl"></i>

      <h3 class="mb-2 text-base font-bold text-[#eaeaf0] sm:text-lg">
        API токен не сгенерирован
      </h3>

      <p class="mx-auto mb-5 max-w-[400px] text-[13px] text-[#9a9ab0] sm:text-[15px]">
        Для использования API нужно сгенерировать токен доступа.
      </p>

      <Button
        unstyled
        class="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#34d87a] px-4 py-[9px] text-[13px] font-semibold text-[#0a0a0f] transition hover:bg-[#2ab865] disabled:cursor-not-allowed disabled:opacity-70 sm:px-5 sm:py-[10px] sm:text-sm"
        @click="generateToken"
        :disabled="isGenerating"
      >
        <i :class="['pi', isGenerating ? 'pi-spin pi-spinner' : 'pi-plus-circle']"></i>
        {{ isGenerating ? 'Генерация...' : 'Сгенерировать API токен' }}
      </Button>
    </div>

    <template v-else-if="apiInfo && apiInfo.token">
      <section class="rounded-lg border border-[#22222e] bg-[#141419] sm:rounded-xl">
        <header class="flex items-center justify-between gap-3 border-b border-[#22222e] px-4 py-3 sm:px-5 sm:py-4">
          <div>
            <div class="text-[13px] font-bold tracking-[-0.01em] text-[#eaeaf0] sm:text-sm">
              API токен
            </div>
            <div class="mt-0.5 text-[11px] text-[#5f5f78] sm:text-xs">
              Используйте этот токен для запросов к API
            </div>
          </div>
        </header>

        <div class="p-4 sm:p-5">
          <div class="flex flex-col gap-3 rounded-md border border-[#2a2a38] bg-[#18181f] p-3">
            <div class="min-w-0 rounded-md">
              <span class="block whitespace-normal break-all font-mono text-[12px] leading-6 text-[#eaeaf0] sm:text-sm">
                {{ tokenVisible ? apiInfo.token : maskToken(apiInfo.token) }}
              </span>
            </div>

            <div class="flex items-center justify-end gap-2">
              <Button
                unstyled
                class="inline-flex cursor-pointer items-center justify-center rounded-md px-2.5 py-1.5 text-xs text-[#9a9ab0] transition hover:bg-[#141419] hover:text-[#eaeaf0]"
                :title="tokenVisible ? 'Скрыть' : 'Показать'"
                @click="toggleToken"
              >
                <i :class="['pi', tokenVisible ? 'pi-eye-slash' : 'pi-eye']"></i>
              </Button>

              <Button
                unstyled
                :class="[
                  'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold text-[#eaeaf0] transition',
                  copyFeedback
                    ? 'border-[#34d87a66]'
                    : 'border-[#2a2a38] hover:border-[#34d87a66] hover:bg-[rgba(52,216,122,0.08)] hover:shadow-[0_0_0_1px_rgba(52,216,122,0.2)]',
                ]"
                @click="copyToken"
              >
                <i :class="['pi', copyFeedback ? 'pi-check' : 'pi-copy']"></i>
                {{ copyFeedback ? 'Скопировано' : 'Скопировать' }}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section class="rounded-lg border border-[#22222e] bg-[#141419] sm:rounded-xl">
        <header class="border-b border-[#22222e] px-4 py-3 sm:px-5 sm:py-4">
          <div class="text-[13px] font-bold tracking-[-0.01em] text-[#eaeaf0] sm:text-sm">
            Использование API
          </div>
          <div class="mt-0.5 text-[11px] text-[#5f5f78] sm:text-xs">
            Статистика запросов
          </div>
        </header>

        <div class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
          <div class="rounded-lg border border-[#22222e] bg-[#141419] p-3 sm:rounded-xl sm:p-4">
            <div class="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-md bg-[rgba(59,130,246,0.1)] text-[#3b82f6] sm:h-10 sm:w-10">
              <i class="pi pi-chart-bar"></i>
            </div>

            <div class="mb-1 text-[24px] font-extrabold leading-none tracking-[-0.02em] text-[#eaeaf0] sm:text-[28px]">
              {{ apiInfo.totalRequests }}
            </div>

            <div class="text-[12px] text-[#9a9ab0] sm:text-[13px]">
              Всего запросов
            </div>
          </div>

          <div class="rounded-lg border border-[#22222e] bg-[#141419] p-3 sm:rounded-xl sm:p-4">
            <div class="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-md bg-[rgba(52,216,122,0.1)] text-[#34d87a] sm:h-10 sm:w-10">
              <i class="pi pi-bolt"></i>
            </div>

            <div class="mb-1 text-[24px] font-extrabold leading-none tracking-[-0.02em] text-[#eaeaf0] sm:text-[28px]">
              {{ apiInfo.todayRequests }}
            </div>

            <div class="text-[12px] text-[#9a9ab0] sm:text-[13px]">
              Сегодня
            </div>
          </div>
        </div>
      </section>
    </template>

    <div
      v-else
      class="rounded-lg border border-[#22222e] bg-[#141419] p-4 text-[13px] text-[#9a9ab0] sm:rounded-xl sm:p-5 sm:text-sm"
    >
      Данные API пока недоступны
    </div>
  </div>
</template>