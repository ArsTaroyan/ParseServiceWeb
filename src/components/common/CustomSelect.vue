<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

type SelectValue = string | number

interface SelectOption {
  label: string
  value: SelectValue
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  modelValue: SelectValue | null
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
}>(), {
  placeholder: 'Выберите',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: SelectValue]
}>()

const isOpen = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const selectedOption = computed(() => {
  return props.options.find(option => option.value === props.modelValue)
})

function openMenu() {
  if (props.disabled) return
  isOpen.value = true
}

function closeMenu() {
  isOpen.value = false
}

function toggleMenu() {
  if (props.disabled) return
  isOpen.value = !isOpen.value
}

function selectOption(option: SelectOption) {
  if (option.disabled) return
  emit('update:modelValue', option.value)
  closeMenu()
}

function handlePointerDown(event: PointerEvent) {
  const target = event.target as Node
  if (!rootRef.value?.contains(target)) {
    closeMenu()
  }
}

function handleEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMenu()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handlePointerDown)
  document.addEventListener('keydown', handleEscape)
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', handlePointerDown)
  document.removeEventListener('keydown', handleEscape)
})
</script>

<template>
  <div ref="rootRef" class="custom-select" :class="{ 'custom-select--open': isOpen, 'custom-select--disabled': disabled }">
    <button
      type="button"
      class="custom-select__trigger form-input"
      :disabled="disabled"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      @click="toggleMenu"
      @keydown.down.prevent="openMenu"
      @keydown.enter.prevent="toggleMenu"
      @keydown.space.prevent="toggleMenu"
    >
      <span class="custom-select__value" :class="{ 'custom-select__value--placeholder': !selectedOption }">
        {{ selectedOption?.label || placeholder }}
      </span>
      <i class="pi pi-chevron-down custom-select__icon"></i>
    </button>

    <transition name="custom-select-menu">
      <div v-if="isOpen" class="custom-select__menu" role="listbox">
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          class="custom-select__option"
          :class="{
            'custom-select__option--selected': option.value === modelValue,
            'custom-select__option--disabled': option.disabled
          }"
          :disabled="option.disabled"
          @click="selectOption(option)"
        >
          <span>{{ option.label }}</span>
          <i v-if="option.value === modelValue" class="pi pi-check custom-select__check"></i>
        </button>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.custom-select {
  position: relative;
  width: 100%;
}

.custom-select__trigger {
  width: 100%;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  user-select: none;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
}

.custom-select--open .custom-select__trigger {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-glow);
}

.custom-select__value {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.custom-select__value--placeholder {
  color: var(--form-placeholder);
}

.custom-select__icon {
  font-size: 12px;
  color: var(--text-tertiary);
  transition: transform 0.2s ease, color 0.2s ease;
  flex-shrink: 0;
}

.custom-select--open .custom-select__icon {
  transform: rotate(180deg);
  color: var(--text-primary);
}

.custom-select__menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 60;
  background: var(--bg-card);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-md);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45);
  padding: 6px;
  max-height: 220px;
  overflow-y: auto;
}

.custom-select__option {
  width: 100%;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  padding: 10px 12px;
  text-align: left;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.custom-select__option:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.custom-select__option--selected {
  background: var(--accent-glow);
  color: var(--text-accent);
}

.custom-select__option--disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.custom-select__check {
  font-size: 12px;
}

.custom-select--disabled .custom-select__trigger {
  opacity: 0.6;
  cursor: not-allowed;
}

.custom-select-menu-enter-active,
.custom-select-menu-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
  transform-origin: top center;
}

.custom-select-menu-enter-from,
.custom-select-menu-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}
</style>
