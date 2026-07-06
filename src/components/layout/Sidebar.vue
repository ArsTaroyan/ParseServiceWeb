<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { resolveCurrentUserLogin } from '../../api/services'
import { getAccessTokenContext } from '../../auth/accessToken'

defineProps<{
  mobileOpen: boolean
}>()

const route = useRoute()
const accountLogin = ref('user')

const emit = defineEmits<{
  closeMobile: []
}>()

const navItems = [
  { path: '/dashboard', label: 'Панель управления', icon: 'pi-th-large' },
  { path: '/parsers', label: 'Парсеры', icon: 'pi-play-circle' },
  { path: '/history', label: 'История', icon: 'pi-history' },
  { path: '/api', label: 'API', icon: 'pi-code' },
]

function handleNavClick() {
  emit('closeMobile')
}

function isActive(path: string): boolean {
  return route.path === path
}

function getSafeStorageValue(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function setSafeStorageValue(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // ignore storage write errors
  }
}

async function loadCurrentLogin() {
  const tokenName = getAccessTokenContext().displayName
  if (tokenName) {
    accountLogin.value = tokenName
    setSafeStorageValue('parse_service_login', tokenName)
    return
  }

  const role = getSafeStorageValue('parse_service_role')?.trim().toLowerCase()
  const storedLogin = getSafeStorageValue('parse_service_login')?.trim()

  if (role === 'user' && storedLogin) {
    accountLogin.value = storedLogin
    return
  }

  try {
    accountLogin.value = await resolveCurrentUserLogin()
  } catch {
    accountLogin.value = storedLogin || 'user'
  }
}

onMounted(() => {
  void loadCurrentLogin()
})
</script>

<template>
  <aside
    class="fixed left-0 top-0 z-50 flex h-screen w-[260px] flex-col border-r border-[#22222e] bg-[#0d0d14] transition-transform duration-300 lg:translate-x-0"
    :class="mobileOpen ? 'translate-x-0' : '-translate-x-full'"
  >
    <div class="border-b border-[#22222e] px-5 py-[22px]">
      <router-link to="/dashboard" class="flex cursor-pointer items-center gap-[10px]" @click="handleNavClick">
        <span class="text-xl text-[#34d87a]">⬡</span>
        <span class="text-[17px] font-extrabold tracking-[-0.02em] text-[#eaeaf0]">DataForge</span>
      </router-link>
    </div>

    <nav class="flex-1 px-3 py-5">
      <span class="mb-[10px] block px-[10px] font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5f5f78]">
        Меню
      </span>

      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="mb-1 flex cursor-pointer items-center gap-3 rounded-md px-[14px] py-[10px] text-sm font-medium transition"
        :class="
          isActive(item.path)
            ? 'bg-[rgba(52,216,122,0.12)] text-[#6ee7a0]'
            : 'text-[#9a9ab0] hover:bg-[#18181f] hover:text-[#eaeaf0]'
        "
        @click="handleNavClick"
      >
        <i
          :class="[
            'pi',
            item.icon,
            'w-5 text-center text-base transition',
            isActive(item.path) ? 'text-[#34d87a]' : 'text-[#5f5f78]',
          ]"
        ></i>
        <span>{{ item.label }}</span>
      </router-link>
    </nav>

    <div class="border-t border-[#22222e] px-4 pb-5 pt-4">
      <div class="flex items-center gap-[10px]">
        <div class="flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(52,216,122,0.2)] bg-[rgba(52,216,122,0.12)] text-sm text-[#34d87a]">
          <i class="pi pi-user"></i>
        </div>
        <div class="flex min-w-0 flex-col">
          <span class="text-[13px] font-semibold">Пользователь</span>
          <span class="truncate font-mono text-[11px] text-[#6ee7a0]">{{ accountLogin }}</span>
        </div>
      </div>
    </div>
  </aside>
</template>
