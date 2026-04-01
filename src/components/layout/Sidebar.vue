<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { resolveCurrentUserLogin } from '../../api/services'
import { getAccessTokenContext } from '../../auth/accessToken'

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

async function loadCurrentLogin() {
  const tokenName = getAccessTokenContext().displayName
  if (tokenName) {
    accountLogin.value = tokenName
    localStorage.setItem('parse_service_login', tokenName)
    return
  }

  const role = localStorage.getItem('parse_service_role')?.trim().toLowerCase()
  const storedLogin = localStorage.getItem('parse_service_login')?.trim()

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
  <aside class="sidebar" id="sidebar">
    <div class="sidebar__brand">
      <router-link to="/dashboard" class="sidebar__logo" @click="handleNavClick">
        <span class="sidebar__logo-icon">⬡</span>
        <span class="sidebar__logo-text">DataForge</span>
      </router-link>
    </div>

    <nav class="sidebar__nav">
      <span class="sidebar__nav-label">Меню</span>
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="sidebar__link"
        :class="{ 'sidebar__link--active': route.path === item.path }"
        @click="handleNavClick"
      >
        <i :class="['pi', item.icon, 'sidebar__link-icon']"></i>
        <span>{{ item.label }}</span>
      </router-link>
    </nav>

    <div class="sidebar__footer">
      <div class="sidebar__user">
        <div class="sidebar__avatar">
          <i class="pi pi-user"></i>
        </div>
        <div class="sidebar__user-info">
          <span class="sidebar__user-name">Пользователь</span>
          <span class="sidebar__user-plan">{{ accountLogin }}</span>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  width: var(--sidebar-width);
  height: 100vh;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  z-index: 50;
  overflow-y: auto;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.sidebar__brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 20px;
  border-bottom: 1px solid var(--border);
}

.sidebar__logo {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}

.sidebar__logo-icon {
  font-size: 20px;
  color: var(--accent);
}

.sidebar__logo-text {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.sidebar__version {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text-tertiary);
  background: var(--bg-tertiary);
  padding: 2px 8px;
  border-radius: var(--radius-sm);
}

.sidebar__nav {
  flex: 1;
  padding: 20px 12px;
}

.sidebar__nav-label {
  display: block;
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--text-tertiary);
  padding: 0 10px;
  margin-bottom: 10px;
}

.sidebar__link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  transition: all 0.2s;
  margin-bottom: 4px;
  text-decoration: none;
}

.sidebar__link:hover {
  color: var(--text-primary);
  background: var(--bg-tertiary);
}

.sidebar__link--active {
  color: var(--text-accent);
  background: var(--accent-glow);
}

.sidebar__link--active .sidebar__link-icon {
  color: var(--accent);
}

.sidebar__link-icon {
  font-size: 16px;
  width: 20px;
  text-align: center;
  color: var(--text-tertiary);
  transition: color 0.2s;
}

.sidebar__link:hover .sidebar__link-icon {
  color: var(--text-primary);
}

.sidebar__footer {
  padding: 16px 16px 20px;
  border-top: 1px solid var(--border);
}

.sidebar__user {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sidebar__avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--accent-glow);
  border: 1px solid var(--border-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  font-size: 14px;
}

.sidebar__user-info {
  display: flex;
  flex-direction: column;
}

.sidebar__user-name {
  font-size: 13px;
  font-weight: 600;
}

.sidebar__user-plan {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-accent);
}

/* Mobile: sidebar slides off-screen by default */
@media (max-width: 900px) {
  .sidebar {
    transform: translateX(-100%);
    box-shadow: none;
  }

  .sidebar.sidebar--open {
    transform: translateX(0);
    box-shadow: 16px 0 48px rgba(0, 0, 0, 0.5);
  }
}
</style>
