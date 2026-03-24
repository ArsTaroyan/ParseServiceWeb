<script setup lang="ts">
import { ref } from 'vue'
import Sidebar from './components/layout/Sidebar.vue'

const mobileMenuOpen = ref(false)

function toggleMobileMenu() {
  mobileMenuOpen.value = !mobileMenuOpen.value
}

function closeMobileMenu() {
  mobileMenuOpen.value = false
}
</script>

<template>
  <div class="app-layout">
    <!-- Overlay backdrop -->
    <div
      class="sidebar-overlay"
      :class="{ 'sidebar-overlay--visible': mobileMenuOpen }"
      @click="closeMobileMenu"
    ></div>

    <!-- Sidebar -->
    <Sidebar
      :class="{ 'sidebar--open': mobileMenuOpen }"
      @close-mobile="closeMobileMenu"
    />

    <main class="app-main">
      <!-- Mobile header (shown ≤900px) -->
      <div class="mobile-header">
        <div class="mobile-header__brand">
          <span class="mobile-header__icon">⬡</span>
          <span class="mobile-header__text">DataForge</span>
        </div>
        <button class="mobile-header__burger" @click="toggleMobileMenu" aria-label="Меню">
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      <div class="app-content">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </main>
  </div>
</template>

<style scoped>
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
