<script setup lang="ts">
defineProps<{
  icon?: string
  text?: string
  sub?: string
}>()
</script>

<template>
  <div class="empty-state">
    <i :class="['pi', icon || 'pi-inbox', 'empty-state__icon']"></i>
    <p class="empty-state__text">{{ text || 'У вас пока нет данных' }}</p>
    <p v-if="sub" class="empty-state__sub">{{ sub }}</p>
  </div>
</template>
