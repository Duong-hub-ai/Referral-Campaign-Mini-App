<script setup lang="ts">
// The retry button only renders when a parent listens for @retry.
// Emits are intentionally not declared so the listener stays in $attrs.
defineOptions({ inheritAttrs: false })
defineProps<{ message: string }>()

const attrs = useAttrs()
const hasRetry = computed(() => typeof attrs.onRetry === 'function')
</script>

<template>
  <div class="flex items-start justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
    <div class="flex items-start gap-2">
      <svg class="mt-0.5 h-4 w-4 shrink-0 text-red-500" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-1-5a1 1 0 102 0V9a1 1 0 10-2 0v4zm1-9a1.25 1.25 0 100 2.5A1.25 1.25 0 0010 4z" clip-rule="evenodd" />
      </svg>
      <p class="text-sm text-red-700">{{ message }}</p>
    </div>
    <button
      v-if="hasRetry"
      type="button"
      class="shrink-0 text-sm font-medium text-red-700 underline hover:text-red-900"
      @click="$emit('retry')"
    >
      Retry
    </button>
  </div>
</template>
