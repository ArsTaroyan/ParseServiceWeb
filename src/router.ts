import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/dashboard',
      name: 'Dashboard',
      component: () => import('./views/DashboardView.vue'),
    },
    {
      path: '/parsers',
      name: 'Parsers',
      component: () => import('./views/ParsersView.vue'),
    },
    {
      path: '/history',
      name: 'History',
      component: () => import('./views/HistoryView.vue'),
    },
    {
      path: '/downloads',
      name: 'Downloads',
      component: () => import('./views/DownloadsView.vue'),
    },
    {
      path: '/api',
      name: 'API',
      component: () => import('./views/ApiView.vue'),
    },
  ],
})

export default router
