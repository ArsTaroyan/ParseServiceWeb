import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import router from './router'
import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import 'primeicons/primeicons.css'

const url = new URL(window.location.href)
const incomingRole = url.searchParams.get('ps_role')?.trim().toLowerCase()
const incomingLogin = url.searchParams.get('ps_login')?.trim()
const incomingUserId = url.searchParams.get('ps_user')?.trim()

if (incomingRole) {
  localStorage.setItem('parse_service_role', incomingRole)
}
if (incomingLogin) {
  localStorage.setItem('parse_service_login', incomingLogin)
}
if (incomingRole === 'user' && incomingUserId) {
  localStorage.setItem('parse_service_user_id', incomingUserId)
}
if (incomingRole === 'admin') {
  localStorage.removeItem('parse_service_user_id')
}

if (url.searchParams.has('ps_role') || url.searchParams.has('ps_login') || url.searchParams.has('ps_user')) {
  url.searchParams.delete('ps_role')
  url.searchParams.delete('ps_login')
  url.searchParams.delete('ps_user')
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
}

const currentRole = localStorage.getItem('parse_service_role')?.trim().toLowerCase()
if (currentRole === 'admin') {
  const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:'
  const host = window.location.hostname || '127.0.0.1'
  window.location.replace(`${protocol}//${host}:5173/`)
}

const app = createApp(App)

app.use(router)
app.use(PrimeVue, {
  theme: {
    preset: Aura,
  },
})

app.mount('#app')
