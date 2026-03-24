<script setup lang="ts">
defineProps<{
  value: number
  large?: boolean
}>()
</script>

<template>
  <div class="progress-bar" :class="{ 'progress-bar--lg': large }">
    <div class="progress-bar__fill" :style="{ width: value + '%' }"></div>
  </div>
</template>
