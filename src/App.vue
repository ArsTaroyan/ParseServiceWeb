<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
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
  <div class="min-h-screen bg-[#0a0a0f] text-[#eaeaf0] [font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif]">
    <div
      v-if="mobileMenuOpen"
      class="fixed inset-0 z-40 cursor-pointer bg-black/60 backdrop-blur-sm lg:hidden"
      @click="closeMobileMenu"
    />

    <Sidebar :mobile-open="mobileMenuOpen" @close-mobile="closeMobileMenu" />

    <main class="min-h-screen lg:ml-[260px]">
      <div class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#22222e] bg-[#0d0d14] px-4 lg:hidden">
        <div class="flex items-center gap-2">
          <span class="text-lg text-[#34d87a]">⬡</span>
          <span class="text-base font-extrabold tracking-tight">DataForge</span>
        </div>

        <Button
          unstyled
          class="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-[#eaeaf0] transition hover:bg-[#18181f]"
          @click="toggleMobileMenu"
          aria-label="Меню"
        >
          <i class="pi pi-bars text-sm"></i>
        </Button>
      </div>

      <div class="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-6 lg:px-12 lg:py-10">
        <router-view />
      </div>
    </main>
  </div>
</template>
