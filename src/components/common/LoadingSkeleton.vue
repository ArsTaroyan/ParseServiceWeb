<script setup lang="ts">
defineProps<{
  rows?: number
}>()
</script>

<template>
  <div class="loading-skeleton">
    <div v-for="i in (rows || 3)" :key="i" class="skeleton-row">
      <div class="skeleton skeleton--title" :style="{ width: (60 + Math.random() * 30) + '%' }"></div>
      <div class="skeleton skeleton--text" :style="{ width: (70 + Math.random() * 25) + '%' }"></div>
      <div class="skeleton skeleton--text" :style="{ width: (50 + Math.random() * 40) + '%' }"></div>
    </div>
  </div>
</template>

<style scoped>
.loading-skeleton {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 20px 0;
}

.skeleton-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
