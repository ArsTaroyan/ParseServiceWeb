import { computed, onMounted, onUnmounted, ref } from 'vue'

export function useParsingText(baseText = 'Парсинг') {
  const dotsCount = ref(1)
  let dotsTimer: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    dotsTimer = setInterval(() => {
      dotsCount.value = dotsCount.value === 3 ? 1 : dotsCount.value + 1
    }, 450)
  })

  onUnmounted(() => {
    if (dotsTimer) {
      clearInterval(dotsTimer)
    }
  })

  const parsingText = computed(() => `${baseText}${'.'.repeat(dotsCount.value)}`)

  return {
    parsingText,
  }
}
